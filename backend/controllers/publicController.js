const { pool } = require('../config/db');
const { asyncHandler } = require('../utils/errors');

const getPublicStats = asyncHandler(async (req, res) => {
  const [impactRows] = await pool.query(
    `SELECT
       COALESCE(SUM(received_weight_kg), 0) AS total_collected_kg,
       COALESCE(SUM(recycled_weight_kg), 0) AS total_recycled_kg,
       COALESCE(SUM(reusable_weight_kg), 0) AS total_reusable_kg,
       COALESCE(SUM(safe_disposal_weight_kg), 0) AS total_safe_disposal_kg,
       COUNT(*) AS completed_records
     FROM recycling_records`
  );

  const [recyclerRows] = await pool.query(
    `SELECT COUNT(*) AS approved_recyclers FROM recycler_profiles WHERE approval_status = 'APPROVED'`
  );

  const [userRows] = await pool.query(
    `SELECT COUNT(*) AS registered_users FROM users WHERE role = 'USER' AND is_active = TRUE`
  );

  const [requestRows] = await pool.query(
    `SELECT COUNT(*) AS total_requests,
            SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_requests
     FROM ewaste_requests`
  );

  const [categories] = await pool.query(
    `SELECT id, name, slug, description, hazard_level, points_per_kg
     FROM categories WHERE is_active = TRUE ORDER BY id ASC`
  );

  const [monthlyTrends] = await pool.query(
    `SELECT
       DATE_FORMAT(processed_at, '%Y-%m') AS month_key,
       DATE_FORMAT(processed_at, '%b %Y') AS month_label,
       ROUND(COALESCE(SUM(received_weight_kg), 0), 2) AS collected_kg,
       ROUND(COALESCE(SUM(recycled_weight_kg), 0), 2) AS recycled_kg,
       ROUND(COALESCE(SUM(reusable_weight_kg), 0), 2) AS reusable_kg,
       ROUND(COALESCE(SUM(safe_disposal_weight_kg), 0), 2) AS safe_disposal_kg
     FROM recycling_records
     GROUP BY month_key, month_label
     ORDER BY month_key ASC`
  );

  const [categoryStats] = await pool.query(
    `SELECT
       c.id,
       c.name AS category_name,
       ROUND(COALESCE(SUM(CASE WHEN r.status != 'CANCELLED' THEN ri.estimated_weight_kg ELSE 0 END), 0), 2) AS weight_kg,
       COALESCE(SUM(CASE WHEN r.status != 'CANCELLED' THEN ri.quantity ELSE 0 END), 0) AS item_count
     FROM categories c
     LEFT JOIN request_items ri ON ri.category_id = c.id
     LEFT JOIN ewaste_requests r ON r.id = ri.request_id
     WHERE c.is_active = TRUE
     GROUP BY c.id, c.name
     ORDER BY weight_kg DESC`
  );

  res.json({
    success: true,
    stats: {
      totalCollectedKg: Number(impactRows[0]?.total_collected_kg || 0),
      totalRecycledKg: Number(impactRows[0]?.total_recycled_kg || 0),
      totalReusableKg: Number(impactRows[0]?.total_reusable_kg || 0),
      totalSafeDisposalKg: Number(impactRows[0]?.total_safe_disposal_kg || 0),
      approvedRecyclers: Number(recyclerRows[0]?.approved_recyclers || 0),
      registeredUsers: Number(userRows[0]?.registered_users || 0),
      totalRequests: Number(requestRows[0]?.total_requests || 0),
      completedCollections: Number(requestRows[0]?.completed_requests || 0),
    },
    categories,
    monthlyTrends,
    categoryStats,
  });
});

module.exports = { getPublicStats };
