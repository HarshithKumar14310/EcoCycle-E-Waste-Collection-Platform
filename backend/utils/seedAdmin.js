const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { pool } = require('../config/db');

/**
 * Development-only admin account seeder.
 * Refuses to run when NODE_ENV === 'production' and never uses a hardcoded fallback password.
 */
async function seedAdmin() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run development admin seeder in production.');
    process.exit(1);
  }

  const name = process.env.ADMIN_SEED_NAME || 'EcoCycle Platform Admin';
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    console.error(
      'Missing ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD in backend/.env. Set them before running db:seed-admin.'
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ADMIN_SEED_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [existing] = await pool.query('SELECT id, role FROM users WHERE email = ?', [email]);

  if (existing.length > 0) {
    await pool.query(
      'UPDATE users SET full_name = ?, password_hash = ?, role = "ADMIN", is_active = TRUE WHERE id = ?',
      [name, passwordHash, existing[0].id]
    );
    console.log(`Updated development ADMIN account for ${email}`);
  } else {
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, phone, city, pincode, role, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 'ADMIN', TRUE)`,
      [name, email, passwordHash, '+91-9800000000', 'Bengaluru', '560001']
    );
    console.log(`Created development ADMIN account for ${email}`);
  }
}

seedAdmin()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Failed to seed development admin:', err.message);
    await pool.end();
    process.exit(1);
  });
