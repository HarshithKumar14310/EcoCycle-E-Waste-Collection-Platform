const { z } = require('zod');
const { pool } = require('../config/db');
const { asyncHandler, AppError } = require('../utils/errors');

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  description: z.string().trim().max(1000).optional().or(z.literal('')).nullable(),
  hazard_level: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  points_per_kg: z.coerce.number().int().min(1).max(200).default(10),
  is_active: z.boolean().optional().default(true),
});

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const sql = includeInactive
    ? `SELECT c.*, (SELECT COUNT(*) FROM request_items ri WHERE ri.category_id = c.id) AS item_count
       FROM categories c ORDER BY c.id ASC`
    : `SELECT * FROM categories WHERE is_active = TRUE ORDER BY id ASC`;

  const [rows] = await pool.query(sql);
  res.json({
    success: true,
    categories: rows,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, hazard_level, points_per_kg, is_active } = req.body;
  const slug = slugify(name);

  const [result] = await pool.query(
    `INSERT INTO categories (name, slug, description, hazard_level, points_per_kg, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, slug, description || null, hazard_level, points_per_kg, is_active]
  );

  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category: rows[0],
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, hazard_level, points_per_kg, is_active } = req.body;

  const [existing] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Category not found.', 404);
  }

  const slug = slugify(name);

  await pool.query(
    `UPDATE categories
     SET name = ?, slug = ?, description = ?, hazard_level = ?, points_per_kg = ?, is_active = ?
     WHERE id = ?`,
    [name, slug, description || null, hazard_level, points_per_kg, is_active, id]
  );

  const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category: rows[0],
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const [existing] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Category not found.', 404);
  }

  const [usage] = await pool.query('SELECT COUNT(*) AS cnt FROM request_items WHERE category_id = ?', [id]);
  if (usage[0].cnt > 0) {
    throw new AppError(
      'Cannot delete a category referenced by existing e-waste requests. You can deactivate it instead.',
      400
    );
  }

  await pool.query('DELETE FROM categories WHERE id = ?', [id]);

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  categorySchema,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
