const { pool } = require('../config');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveInt, validateProduct } = require('../middleware/validate');
const { generateUniqueSlug } = require('../utils/slugify');

const SORT_MAP = {
  newest: 'p.created_at DESC',
  oldest: 'p.created_at ASC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name_asc: 'p.name ASC',
};

const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    categoryId,
    category,
    minPrice,
    maxPrice,
    inStock,
    includeInactive,
    sort = 'newest',
  } = req.query;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const offset = (page - 1) * limit;

  const conditions = [];
  const params = [];

  if (includeInactive !== 'true' || req.user?.role !== 'admin') {
    conditions.push('p.is_active = 1');
  }

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
    params.push(term, term);
  }

  if (categoryId !== undefined && categoryId !== '') {
    conditions.push('p.category_id = ?');
    params.push(parsePositiveInt(categoryId, 'categoryId'));
  } else if (category && String(category).trim()) {
    conditions.push('c.slug = ?');
    params.push(String(category).trim().toLowerCase());
  }

  if (minPrice !== undefined && minPrice !== '') {
    const min = Number(minPrice);
    if (!Number.isFinite(min) || min < 0) {
      throw new AppError(400, 'minPrice must be a non-negative number.');
    }
    conditions.push('p.price >= ?');
    params.push(min);
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const max = Number(maxPrice);
    if (!Number.isFinite(max) || max < 0) {
      throw new AppError(400, 'maxPrice must be a non-negative number.');
    }
    conditions.push('p.price <= ?');
    params.push(max);
  }

  if (inStock === 'true') {
    conditions.push('p.stock_quantity > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort] || SORT_MAP.newest;

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     ${whereClause}`,
    params
  );

  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
            p.name, p.slug, p.description, p.price, p.stock_quantity,
            p.image_url, p.is_active, p.created_at, p.updated_at
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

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

const getProductById = asyncHandler(async (req, res) => {
  const identifier = req.params.id;
  const isNumeric = /^\d+$/.test(identifier);

  const [rows] = await pool.execute(
    `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
            p.name, p.slug, p.description, p.price, p.stock_quantity,
            p.image_url, p.is_active, p.created_at, p.updated_at
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     WHERE ${isNumeric ? 'p.id = ?' : 'p.slug = ?'}
     LIMIT 1`,
    [isNumeric ? Number(identifier) : identifier]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'Product not found.');
  }

  res.json({
    success: true,
    data: rows[0],
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const data = validateProduct(req.body);

  const [categories] = await pool.execute('SELECT id FROM categories WHERE id = ? LIMIT 1', [
    data.categoryId,
  ]);
  if (categories.length === 0) {
    throw new AppError(400, 'Selected category does not exist.');
  }

  const slug = await generateUniqueSlug(pool, 'products', data.name);
  const imageUrl = req.file ? `/uploads/products/${req.file.filename}` : data.imageUrl || null;

  const [result] = await pool.execute(
    `INSERT INTO products
      (category_id, created_by, name, slug, description, price, stock_quantity, image_url, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.categoryId,
      req.user.id,
      data.name,
      slug,
      data.description ?? null,
      data.price,
      data.stockQuantity,
      imageUrl,
      data.isActive !== undefined ? data.isActive : 1,
    ]
  );

  const [rows] = await pool.execute(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     WHERE p.id = ?`,
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: rows[0],
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const productId = parsePositiveInt(req.params.id, 'productId');
  const data = validateProduct(req.body, { partial: true });

  const [existing] = await pool.execute('SELECT * FROM products WHERE id = ? LIMIT 1', [productId]);
  if (existing.length === 0) {
    throw new AppError(404, 'Product not found.');
  }

  if (data.categoryId !== undefined) {
    const [categories] = await pool.execute('SELECT id FROM categories WHERE id = ? LIMIT 1', [
      data.categoryId,
    ]);
    if (categories.length === 0) {
      throw new AppError(400, 'Selected category does not exist.');
    }
  }

  const fields = [];
  const values = [];

  if (data.name !== undefined) {
    const slug = await generateUniqueSlug(pool, 'products', data.name, productId);
    fields.push('name = ?', 'slug = ?');
    values.push(data.name, slug);
  }
  if (data.categoryId !== undefined) {
    fields.push('category_id = ?');
    values.push(data.categoryId);
  }
  if (data.description !== undefined) {
    fields.push('description = ?');
    values.push(data.description);
  }
  if (data.price !== undefined) {
    fields.push('price = ?');
    values.push(data.price);
  }
  if (data.stockQuantity !== undefined) {
    fields.push('stock_quantity = ?');
    values.push(data.stockQuantity);
  }
  if (req.file) {
    fields.push('image_url = ?');
    values.push(`/uploads/products/${req.file.filename}`);
  } else if (data.imageUrl !== undefined) {
    fields.push('image_url = ?');
    values.push(data.imageUrl);
  }
  if (data.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(data.isActive);
  }

  if (fields.length === 0) {
    throw new AppError(400, 'Provide at least one product field or image to update.');
  }

  values.push(productId);
  await pool.execute(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`, values);

  const [rows] = await pool.execute(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     WHERE p.id = ?`,
    [productId]
  );

  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: rows[0],
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const productId = parsePositiveInt(req.params.id, 'productId');

  const [existing] = await pool.execute('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
  if (existing.length === 0) {
    throw new AppError(404, 'Product not found.');
  }

  await pool.execute('DELETE FROM products WHERE id = ?', [productId]);

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
