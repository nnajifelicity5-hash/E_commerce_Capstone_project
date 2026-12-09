const { pool } = require('../config');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  parsePositiveInt,
  validateCartAdd,
  validateCartUpdate,
} = require('../middleware/validate');

async function ensureUserCart(userId) {
  const [carts] = await pool.execute('SELECT id FROM carts WHERE user_id = ? LIMIT 1', [userId]);
  if (carts.length > 0) {
    return carts[0].id;
  }
  const [result] = await pool.execute('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return result.insertId;
}

async function fetchCartResponse(cartId) {
  const [items] = await pool.execute(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.name, p.slug, p.price, p.stock_quantity, p.image_url, p.is_active,
            c.name AS category_name,
            ROUND(p.price * ci.quantity, 2) AS subtotal
     FROM cart_items ci
     INNER JOIN products p ON ci.product_id = p.id
     INNER JOIN categories c ON p.category_id = c.id
     WHERE ci.cart_id = ?
     ORDER BY ci.created_at DESC`,
    [cartId]
  );

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = Number(
    items.reduce((sum, item) => sum + Number(item.subtotal), 0).toFixed(2)
  );

  return {
    id: cartId,
    items,
    itemCount: items.length,
    totalQuantity,
    totalAmount,
  };
}

const getCart = asyncHandler(async (req, res) => {
  const cartId = await ensureUserCart(req.user.id);
  const cart = await fetchCartResponse(cartId);

  res.json({
    success: true,
    data: cart,
  });
});

const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = validateCartAdd(req.body);
  const cartId = await ensureUserCart(req.user.id);

  const [products] = await pool.execute(
    'SELECT id, name, stock_quantity, is_active FROM products WHERE id = ? LIMIT 1',
    [productId]
  );
  if (products.length === 0 || !products[0].is_active) {
    throw new AppError(404, 'Product is unavailable or does not exist.');
  }

  const product = products[0];

  const [existingItems] = await pool.execute(
    'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ? LIMIT 1',
    [cartId, productId]
  );

  const newQuantity = existingItems.length > 0 ? existingItems[0].quantity + quantity : quantity;
  if (newQuantity > product.stock_quantity) {
    throw new AppError(
      400,
      `Only ${product.stock_quantity} unit(s) of "${product.name}" available in stock.`
    );
  }

  if (existingItems.length > 0) {
    await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [
      newQuantity,
      existingItems[0].id,
    ]);
  } else {
    await pool.execute(
      'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)',
      [cartId, productId, quantity]
    );
  }

  const cart = await fetchCartResponse(cartId);

  res.status(201).json({
    success: true,
    message: 'Item added to cart.',
    data: cart,
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const itemId = parsePositiveInt(req.params.itemId, 'itemId');
  const { quantity } = validateCartUpdate(req.body);
  const cartId = await ensureUserCart(req.user.id);

  const [items] = await pool.execute(
    `SELECT ci.id, ci.product_id, p.name, p.stock_quantity, p.is_active
     FROM cart_items ci
     INNER JOIN products p ON ci.product_id = p.id
     WHERE ci.id = ? AND ci.cart_id = ?
     LIMIT 1`,
    [itemId, cartId]
  );

  if (items.length === 0) {
    throw new AppError(404, 'Cart item not found.');
  }

  const item = items[0];
  if (!item.is_active) {
    throw new AppError(400, `"${item.name}" is no longer available.`);
  }
  if (quantity > item.stock_quantity) {
    throw new AppError(
      400,
      `Only ${item.stock_quantity} unit(s) of "${item.name}" available in stock.`
    );
  }

  await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, itemId]);

  const cart = await fetchCartResponse(cartId);

  res.json({
    success: true,
    message: 'Cart item updated.',
    data: cart,
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const itemId = parsePositiveInt(req.params.itemId, 'itemId');
  const cartId = await ensureUserCart(req.user.id);

  const [result] = await pool.execute(
    'DELETE FROM cart_items WHERE id = ? AND cart_id = ?',
    [itemId, cartId]
  );

  if (result.affectedRows === 0) {
    throw new AppError(404, 'Cart item not found.');
  }

  const cart = await fetchCartResponse(cartId);

  res.json({
    success: true,
    message: 'Item removed from cart.',
    data: cart,
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cartId = await ensureUserCart(req.user.id);
  await pool.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

  const cart = await fetchCartResponse(cartId);

  res.json({
    success: true,
    message: 'Cart cleared.',
    data: cart,
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
