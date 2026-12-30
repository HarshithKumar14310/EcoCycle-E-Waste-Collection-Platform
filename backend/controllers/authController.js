const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');

const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address is required').max(180),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    address: z.string().trim().max(255).optional().or(z.literal('')),
    city: z.string().trim().max(100).optional().or(z.literal('')),
    pincode: z.string().trim().max(20).optional().or(z.literal('')),
    role: z.enum(['USER', 'RECYCLER']).default('USER'),
    // Recycler-specific fields
    organization_name: z.string().trim().max(180).optional(),
    license_number: z.string().trim().max(100).optional(),
    service_address: z.string().trim().max(255).optional(),
    service_area: z.string().trim().max(255).optional(),
    service_radius_km: z.coerce.number().int().min(1).max(500).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    description: z.string().trim().max(1000).optional(),
    category_ids: z.array(z.coerce.number().int().positive()).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'RECYCLER') {
      if (!data.organization_name || data.organization_name.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['organization_name'],
          message: 'Organization name is required for recycler registration',
        });
      }
      if (!data.service_address && !data.address) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['service_address'],
          message: 'Service address is required for recycler registration',
        });
      }
      if (!data.city || data.city.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['city'],
          message: 'City is required for recycler registration',
        });
      }
      if (!data.pincode || data.pincode.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pincode'],
          message: 'Pincode is required for recycler registration',
        });
      }
    }
  });

const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

const register = asyncHandler(async (req, res) => {
  const data = req.body;
  const normalizedEmail = data.email.toLowerCase();

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    throw new AppError('An account with this email address already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const created = await withTransaction(async (conn) => {
    const [userResult] = await conn.query(
      `INSERT INTO users (full_name, email, password_hash, phone, address, city, pincode, role, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        data.full_name,
        normalizedEmail,
        passwordHash,
        data.phone || null,
        data.address || data.service_address || null,
        data.city || null,
        data.pincode || null,
        data.role,
      ]
    );

    const userId = userResult.insertId;
    let recyclerProfile = null;

    if (data.role === 'RECYCLER') {
      const [rpResult] = await conn.query(
        `INSERT INTO recycler_profiles (
          user_id, organization_name, license_number, contact_person, contact_phone, contact_email,
          service_address, city, pincode, service_area, service_radius_km, latitude, longitude,
          description, approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
        [
          userId,
          data.organization_name,
          data.license_number || null,
          data.full_name,
          data.phone || null,
          normalizedEmail,
          data.service_address || data.address,
          data.city,
          data.pincode,
          data.service_area || data.city,
          data.service_radius_km || 25,
          data.latitude ?? null,
          data.longitude ?? null,
          data.description || null,
        ]
      );

      const recyclerId = rpResult.insertId;
      const categoryIds = Array.isArray(data.category_ids) && data.category_ids.length > 0
        ? [...new Set(data.category_ids)]
        : [];

      if (categoryIds.length > 0) {
        const values = categoryIds.map((catId) => [recyclerId, catId]);
        await conn.query('INSERT IGNORE INTO recycler_categories (recycler_id, category_id) VALUES ?', [values]);
      }

      const [profiles] = await conn.query('SELECT * FROM recycler_profiles WHERE id = ?', [recyclerId]);
      recyclerProfile = profiles[0];
    }

    const [users] = await conn.query(
      `SELECT id, full_name, email, phone, address, city, pincode, role, is_active, reward_points, created_at
       FROM users WHERE id = ?`,
      [userId]
    );

    return { user: users[0], recyclerProfile };
  });

  const token = signToken(created.user);

  res.status(201).json({
    success: true,
    message:
      created.user.role === 'RECYCLER'
        ? 'Recycler account registered. Your application is pending administrator approval.'
        : 'Account registered successfully.',
    token,
    user: created.user,
    recyclerProfile: created.recyclerProfile,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
  if (users.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = users[0];
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  let recyclerProfile = null;
  if (user.role === 'RECYCLER') {
    const [profiles] = await pool.query('SELECT * FROM recycler_profiles WHERE user_id = ?', [user.id]);
    recyclerProfile = profiles[0] || null;
  }

  const token = signToken(user);
  const { password_hash, ...safeUser } = user;

  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: safeUser,
    recyclerProfile,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const [unreadRows] = await pool.query(
    'SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = FALSE',
    [req.user.id]
  );

  let recyclerCategories = [];
  if (req.user.role === 'RECYCLER' && req.recyclerProfile) {
    const [cats] = await pool.query(
      `SELECT c.id, c.name, c.slug
       FROM recycler_categories rc
       INNER JOIN categories c ON c.id = rc.category_id
       WHERE rc.recycler_id = ?`,
      [req.recyclerProfile.id]
    );
    recyclerCategories = cats;
  }

  res.json({
    success: true,
    user: req.user,
    recyclerProfile: req.recyclerProfile
      ? { ...req.recyclerProfile, accepted_categories: recyclerCategories }
      : null,
    unreadNotifications: unreadRows[0]?.unread_count || 0,
  });
});

module.exports = {
  registerSchema,
  loginSchema,
  register,
  login,
  getMe,
};
