const { z } = require('zod');
const { pool } = require('../config/db');
const { asyncHandler, AppError } = require('../utils/errors');

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  address: z.string().trim().max(255).optional().or(z.literal('')).nullable(),
  city: z.string().trim().max(100).optional().or(z.literal('')).nullable(),
  pincode: z.string().trim().max(20).optional().or(z.literal('')).nullable(),
});

const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
    recyclerProfile: req.recyclerProfile || null,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, phone, address, city, pincode } = req.body;

  await pool.query(
    `UPDATE users SET full_name = ?, phone = ?, address = ?, city = ?, pincode = ? WHERE id = ?`,
    [full_name, phone || null, address || null, city || null, pincode || null, req.user.id]
  );

  const [users] = await pool.query(
    `SELECT id, full_name, email, phone, address, city, pincode, role, is_active, reward_points, created_at
     FROM users WHERE id = ?`,
    [req.user.id]
  );

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: users[0],
  });
});

const getUserDashboard = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const [statsRows] = await pool.query(
    `SELECT
       COUNT(*) AS total_requests,
       SUM(CASE WHEN status IN ('SUBMITTED', 'ASSIGNED', 'ACCEPTED', 'SCHEDULED', 'COLLECTED', 'PROCESSING') THEN 1 ELSE 0 END) AS pending_requests,
       SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_collections,
       COALESCE(SUM(CASE WHEN status != 'CANCELLED' THEN total_estimated_weight_kg ELSE 0 END), 0) AS total_estimated_weight_kg,
       COALESCE(SUM(points_awarded), 0) AS total_points_earned
     FROM ewaste_requests
     WHERE user_id = ?`,
    [userId]
  );

  const [recentRequests] = await pool.query(
    `SELECT
       r.id, r.request_code, r.city, r.pincode, r.preferred_pickup_date,
       r.total_estimated_weight_kg, r.status, r.points_awarded, r.created_at,
       rp.organization_name AS recycler_name,
       ps.proposed_date AS scheduled_date, ps.proposed_time_slot AS scheduled_slot,
       (SELECT GROUP_CONCAT(CONCAT(ri.item_name, ' (x', ri.quantity, ')') SEPARATOR ', ')
        FROM request_items ri WHERE ri.request_id = r.id) AS items_summary
     FROM ewaste_requests r
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     LEFT JOIN pickup_schedules ps ON ps.request_id = r.id
     WHERE r.user_id = ?
     ORDER BY r.created_at DESC
     LIMIT 5`,
    [userId]
  );

  const [verifiedWeights] = await pool.query(
    `SELECT
       COALESCE(SUM(rr.received_weight_kg), 0) AS verified_collected_kg,
       COALESCE(SUM(rr.recycled_weight_kg), 0) AS verified_recycled_kg,
       COALESCE(SUM(rr.reusable_weight_kg), 0) AS verified_reusable_kg
     FROM recycling_records rr
     INNER JOIN ewaste_requests r ON r.id = rr.request_id
     WHERE r.user_id = ?`,
    [userId]
  );

  res.json({
    success: true,
    stats: {
      totalRequests: Number(statsRows[0]?.total_requests || 0),
      pendingRequests: Number(statsRows[0]?.pending_requests || 0),
      completedCollections: Number(statsRows[0]?.completed_collections || 0),
      totalEstimatedWeightKg: Number(statsRows[0]?.total_estimated_weight_kg || 0),
      rewardPoints: Number(req.user.reward_points || 0),
      verifiedCollectedKg: Number(verifiedWeights[0]?.verified_collected_kg || 0),
      verifiedRecycledKg: Number(verifiedWeights[0]?.verified_recycled_kg || 0),
      verifiedReusableKg: Number(verifiedWeights[0]?.verified_reusable_kg || 0),
    },
    recentRequests,
  });
});

const getNotifications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, title, message, type, related_request_id, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 30`,
    [req.user.id]
  );

  res.json({
    success: true,
    notifications: rows,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [result] = await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  );
  if (result.affectedRows === 0) {
    throw new AppError('Notification not found.', 404);
  }
  res.json({ success: true, message: 'Notification marked as read.' });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE', [
    req.user.id,
  ]);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

module.exports = {
  updateProfileSchema,
  getProfile,
  updateProfile,
  getUserDashboard,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
