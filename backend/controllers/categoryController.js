const { pool } = require('../config');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveInt, validateCategory } = require('../middleware/validate');
const { generateUniqueSlug } = require('../utils/slugify');

const listCategories = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
            COUNT(p.id) AS productCount
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
     GROUP BY c.id
     ORDER BY c.name ASC`
  );

  res.json({
    success: true,
    data: rows,
  });
});

const getCategoryById = asyncHandler(async (req, res) => {
  const categoryId = parsePositiveInt(req.params.id, 'categoryId');

  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
            COUNT(p.id) AS productCount
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
     WHERE c.id = ?
     GROUP BY c.id`,
    [categoryId]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'Category not found.');
  }

  res.json({
    success: true,
    data: rows[0],
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description = null } = validateCategory(req.body);
  const slug = await generateUniqueSlug(pool, 'categories', name);

  const [result] = await pool.execute(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
    [name, slug, description]
  );

  const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [result.insertId]);

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: rows[0],
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const categoryId = parsePositiveInt(req.params.id, 'categoryId');
  const data = validateCategory(req.body, { partial: true });

  const [existing] = await pool.execute('SELECT id FROM categories WHERE id = ? LIMIT 1', [categoryId]);
  if (existing.length === 0) {
    throw new AppError(404, 'Category not found.');
  }

  const fields = [];
  const values = [];

  if (data.name !== undefined) {
    const slug = await generateUniqueSlug(pool, 'categories', data.name, categoryId);
    fields.push('name = ?', 'slug = ?');
    values.push(data.name, slug);
  }
  if (data.description !== undefined) {
    fields.push('description = ?');
    values.push(data.description);
  }

  values.push(categoryId);
  await pool.execute(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values);

  const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [categoryId]);

  res.json({
    success: true,
    message: 'Category updated successfully.',
    data: rows[0],
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const categoryId = parsePositiveInt(req.params.id, 'categoryId');

  const [existing] = await pool.execute('SELECT id FROM categories WHERE id = ? LIMIT 1', [categoryId]);
  if (existing.length === 0) {
    throw new AppError(404, 'Category not found.');
  }

  const [products] = await pool.execute(
    'SELECT COUNT(*) AS count FROM products WHERE category_id = ?',
    [categoryId]
  );
  if (products[0].count > 0) {
    throw new AppError(409, 'Cannot delete a category that still contains products.');
  }

  await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
