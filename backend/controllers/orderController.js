const crypto = require('crypto');
const { pool } = require('../config');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  ALLOWED_ORDER_STATUSES,
  parsePositiveInt,
  validateCreateOrder,
  validateOrderStatus,
} = require('../middleware/validate');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

const placeOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, notes } = validateCreateOrder(req.body);
  const connection = await pool.getConnection();

  let orderId;
  try {
    await connection.beginTransaction();

    const [carts] = await connection.execute(
      'SELECT id FROM carts WHERE user_id = ? LIMIT 1',
      [req.user.id]
    );
    if (carts.length === 0) {
      throw new AppError(400, 'Your cart is empty.');
    }
    const cartId = carts[0].id;

    // Lock product rows during checkout so concurrent orders cannot oversell stock
    const [cartItems] = await connection.execute(
      `SELECT ci.product_id, ci.quantity,
              p.name, p.price, p.stock_quantity, p.is_active
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = ?
       FOR UPDATE`,
      [cartId]
    );

    if (cartItems.length === 0) {
      throw new AppError(400, 'Your cart is empty. Add products before placing an order.');
    }

    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of cartItems) {
      if (!item.is_active) {
        throw new AppError(400, `Product "${item.name}" is no longer available.`);
      }
      if (item.quantity > item.stock_quantity) {
        throw new AppError(
          400,
          `Insufficient stock for "${item.name}". Available: ${item.stock_quantity}.`
        );
      }

      const unitPrice = Number(item.price);
      const subtotal = Number((unitPrice * item.quantity).toFixed(2));
      totalAmount = Number((totalAmount + subtotal).toFixed(2));

      orderItemsData.push({
        productId: item.product_id,
        productName: item.name,
        unitPrice,
        quantity: item.quantity,
        subtotal,
      });
    }

    const orderNumber = generateOrderNumber();

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (user_id, order_number, status, total_amount, shipping_address, notes)
       VALUES (?, ?, 'pending', ?, ?, ?)`,
      [req.user.id, orderNumber, totalAmount, shippingAddress, notes]
    );
    orderId = orderResult.insertId;

    for (const oi of orderItemsData) {
      await connection.execute(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, oi.productId, oi.productName, oi.unitPrice, oi.quantity, oi.subtotal]
      );

      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [oi.quantity, oi.productId]
      );
    }

    await connection.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  const [orders] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
  const [items] = await pool.execute('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    data: {
      ...orders[0],
      items,
    },
  });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT o.id, o.order_number, o.status, o.total_amount, o.shipping_address,
            o.notes, o.created_at, o.updated_at,
            COUNT(oi.id) AS itemCount,
            COALESCE(SUM(oi.quantity), 0) AS totalUnits
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = ?
     GROUP BY o.id
     ORDER BY o.created_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: rows,
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const orderId = parsePositiveInt(req.params.id, 'orderId');

  const [orders] = await pool.execute(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON o.user_id = u.id
     WHERE o.id = ?
     LIMIT 1`,
    [orderId]
  );

  if (orders.length === 0) {
    throw new AppError(404, 'Order not found.');
  }

  const order = orders[0];
  if (order.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'You do not have permission to view this order.');
  }

  const [items] = await pool.execute(
    `SELECT oi.*, p.image_url, p.slug AS product_slug
     FROM order_items oi
     LEFT JOIN products p ON oi.product_id = p.id
     WHERE oi.order_id = ?`,
    [orderId]
  );

  res.json({
    success: true,
    data: {
      ...order,
      items,
    },
  });
});

const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (status && String(status).trim()) {
    const normalizedStatus = String(status).trim().toLowerCase();
    if (!ALLOWED_ORDER_STATUSES.includes(normalizedStatus)) {
      throw new AppError(400, `Invalid status filter. Allowed: ${ALLOWED_ORDER_STATUSES.join(', ')}.`);
    }
    conditions.push('o.status = ?');
    params.push(normalizedStatus);
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(o.order_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)');
    params.push(term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM orders o
     INNER JOIN users u ON o.user_id = u.id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT o.id, o.order_number, o.status, o.total_amount, o.shipping_address,
            o.created_at, o.updated_at,
            u.id AS user_id, u.full_name AS customer_name, u.email AS customer_email,
            COUNT(oi.id) AS itemCount
     FROM orders o
     INNER JOIN users u ON o.user_id = u.id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     ${whereClause}
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const total = countRows[0].total;

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const orderId = parsePositiveInt(req.params.id, 'orderId');
  const nextStatus = validateOrderStatus(req.body);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      'SELECT id, status FROM orders WHERE id = ? FOR UPDATE',
      [orderId]
    );
    if (orders.length === 0) {
      throw new AppError(404, 'Order not found.');
    }

    const currentStatus = orders[0].status;
    if (currentStatus === 'cancelled' && nextStatus !== 'cancelled') {
      throw new AppError(400, 'Cancelled orders cannot be reopened.');
    }

    // Restore product stock when an active order is cancelled
    if (currentStatus !== 'cancelled' && nextStatus === 'cancelled') {
      const [orderItems] = await connection.execute(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL',
        [orderId]
      );
      for (const item of orderItems) {
        await connection.execute(
          'UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }

    await connection.execute('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  const [updated] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);

  res.json({
    success: true,
    message: 'Order status updated successfully.',
    data: updated[0],
  });
});

const getSalesSummary = asyncHandler(async (req, res) => {
  const [overallRows] = await pool.execute(
    `SELECT
       COUNT(*) AS totalOrders,
       COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS totalRevenue,
       COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_amount ELSE NULL END), 0) AS averageOrderValue,
       COALESCE(MIN(CASE WHEN status != 'cancelled' THEN total_amount ELSE NULL END), 0) AS minOrderValue,
       COALESCE(MAX(CASE WHEN status != 'cancelled' THEN total_amount ELSE NULL END), 0) AS maxOrderValue
     FROM orders`
  );

  const [statusRows] = await pool.execute(
    `SELECT status, COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS revenue
     FROM orders
     GROUP BY status`
  );

  const [topProducts] = await pool.execute(
    `SELECT oi.product_id, oi.product_name,
            SUM(oi.quantity) AS unitsSold,
            SUM(oi.subtotal) AS revenue
     FROM order_items oi
     INNER JOIN orders o ON oi.order_id = o.id
     WHERE o.status != 'cancelled'
     GROUP BY oi.product_id, oi.product_name
     ORDER BY unitsSold DESC
     LIMIT 5`
  );

  const [lowStockProducts] = await pool.execute(
    `SELECT id, name, stock_quantity, price
     FROM products
     WHERE is_active = 1 AND stock_quantity <= 5
     ORDER BY stock_quantity ASC
     LIMIT 10`
  );

  res.json({
    success: true,
    data: {
      overview: overallRows[0],
      ordersByStatus: statusRows,
      topProducts,
      lowStockProducts,
    },
  });
});

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  getSalesSummary,
};
