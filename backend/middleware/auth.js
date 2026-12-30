const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const [users] = await pool.query(
    `SELECT id, full_name, email, phone, address, city, pincode, role, is_active, reward_points, created_at
     FROM users WHERE id = ?`,
    [decoded.userId]
  );

  if (users.length === 0) {
    throw new AppError('User account no longer exists.', 401);
  }

  const user = users[0];
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  req.user = user;

  if (user.role === 'RECYCLER') {
    const [profiles] = await pool.query(
      `SELECT * FROM recycler_profiles WHERE user_id = ?`,
      [user.id]
    );
    req.recyclerProfile = profiles[0] || null;
  }

  next();
});

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};

const requireApprovedRecycler = (req, res, next) => {
  if (!req.user || req.user.role !== 'RECYCLER') {
    return next(new AppError('Recycler role required.', 403));
  }
  if (!req.recyclerProfile) {
    return next(new AppError('Recycler organization profile not found.', 404));
  }
  if (req.recyclerProfile.approval_status !== 'APPROVED') {
    return next(
      new AppError(
        `Recycler account is currently ${req.recyclerProfile.approval_status}. Only approved recyclers can manage requests.`,
        403
      )
    );
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  requireApprovedRecycler,
};
