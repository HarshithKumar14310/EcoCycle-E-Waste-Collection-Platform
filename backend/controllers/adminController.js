const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { assertValidTransition } = require('../utils/statusTransitions');
const { createNotification } = require('../services/notificationService');

const recyclerApprovalSchema = z.object({
  approval_status: z.enum(['APPROVED', 'REJECTED']),
  approval_remarks: z.string().trim().max(255).optional().or(z.literal('')).nullable(),
});

const adminAssignSchema = z.object({
  recycler_id: z.coerce.number().int().positive('Approved recycler ID is required'),
  remarks: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const toggleUserStatusSchema = z.object({
  is_active: z.boolean(),
});

const getAdminDashboard = asyncHandler(async (req, res) => {
  const [userStats] = await pool.query(
    `SELECT
       SUM(CASE WHEN role = 'USER' THEN 1 ELSE 0 END) AS total_users,
       SUM(CASE WHEN role = 'RECYCLER' THEN 1 ELSE 0 END) AS total_recyclers
     FROM users`
  );

  const [recyclerStats] = await pool.query(
    `SELECT
       COUNT(*) AS total_profiles,
       SUM(CASE WHEN approval_status = 'PENDING' THEN 1 ELSE 0 END) AS pending_approvals,
       SUM(CASE WHEN approval_status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_recyclers
     FROM recycler_profiles`
  );

  const [requestStats] = await pool.query(
    `SELECT
       COUNT(*) AS total_requests,
       SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_collections,
       SUM(CASE WHEN status IN ('SUBMITTED', 'REJECTED') THEN 1 ELSE 0 END) AS unassigned_requests
     FROM ewaste_requests`
  );

  const [weightStats] = await pool.query(
    `SELECT
       COALESCE(SUM(received_weight_kg), 0) AS total_collected_kg,
       COALESCE(SUM(recycled_weight_kg), 0) AS total_recycled_kg,
       COALESCE(SUM(reusable_weight_kg), 0) AS total_reusable_kg,
       COALESCE(SUM(safe_disposal_weight_kg), 0) AS total_safe_disposal_kg
     FROM recycling_records`
  );

  const [pendingRecyclers] = await pool.query(
    `SELECT rp.*, u.full_name, u.email
     FROM recycler_profiles rp
     INNER JOIN users u ON u.id = rp.user_id
     WHERE rp.approval_status = 'PENDING'
     ORDER BY rp.created_at DESC
     LIMIT 5`
  );

  const [recentRequests] = await pool.query(
    `SELECT r.id, r.request_code, r.city, r.pincode, r.total_estimated_weight_kg, r.status, r.created_at,
            u.full_name AS user_name,
            rp.organization_name AS recycler_name
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     ORDER BY r.created_at DESC
     LIMIT 6`
  );

  res.json({
    success: true,
    stats: {
      totalUsers: Number(userStats[0]?.total_users || 0),
      totalRecyclers: Number(recyclerStats[0]?.total_profiles || 0),
      approvedRecyclers: Number(recyclerStats[0]?.approved_recyclers || 0),
      pendingRecyclerApprovals: Number(recyclerStats[0]?.pending_approvals || 0),
      totalRequests: Number(requestStats[0]?.total_requests || 0),
      completedCollections: Number(requestStats[0]?.completed_collections || 0),
      unassignedRequests: Number(requestStats[0]?.unassigned_requests || 0),
      totalCollectedKg: Number(weightStats[0]?.total_collected_kg || 0),
      totalRecycledKg: Number(weightStats[0]?.total_recycled_kg || 0),
      totalReusableKg: Number(weightStats[0]?.total_reusable_kg || 0),
      totalSafeDisposalKg: Number(weightStats[0]?.total_safe_disposal_kg || 0),
    },
    pendingRecyclers,
    recentRequests,
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  const search = req.query.search ? String(req.query.search).trim() : '';
  const role = req.query.role ? String(req.query.role).trim().toUpperCase() : '';

  const whereClauses = [];
  const params = [];

  if (role && role !== 'ALL') {
    whereClauses.push('u.role = ?');
    params.push(role);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.city LIKE ? OR u.pincode LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, params);
  const total = Number(countRows[0]?.total || 0);

  const [users] = await pool.query(
    `SELECT
       u.id, u.full_name, u.email, u.phone, u.address, u.city, u.pincode,
       u.role, u.is_active, u.reward_points, u.created_at,
       (SELECT COUNT(*) FROM ewaste_requests r WHERE r.user_id = u.id) AS request_count
     FROM users u
     ${whereSql}
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [users] = await pool.query(
    `SELECT id, full_name, email, phone, address, city, pincode, role, is_active, reward_points, created_at
     FROM users WHERE id = ?`,
    [id]
  );
  if (users.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const [requests] = await pool.query(
    `SELECT id, request_code, city, total_estimated_weight_kg, status, created_at
     FROM ewaste_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`,
    [id]
  );

  res.json({
    success: true,
    user: users[0],
    requests,
  });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  if (Number(id) === req.user.id && !is_active) {
    throw new AppError('You cannot deactivate your own administrator account.', 400);
  }

  const [existing] = await pool.query('SELECT id, full_name, is_active FROM users WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('User not found.', 404);
  }

  await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [is_active, id]);

  res.json({
    success: true,
    message: `User account ${is_active ? 'activated' : 'deactivated'} successfully.`,
  });
});

const listAllRecyclers = asyncHandler(async (req, res) => {
  const approvalStatus = req.query.status ? String(req.query.status).trim().toUpperCase() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';

  const whereClauses = [];
  const params = [];

  if (approvalStatus && approvalStatus !== 'ALL') {
    whereClauses.push('rp.approval_status = ?');
    params.push(approvalStatus);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push(
      '(rp.organization_name LIKE ? OR rp.city LIKE ? OR rp.pincode LIKE ? OR rp.service_area LIKE ? OR u.email LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT
       rp.*,
       u.full_name AS owner_name,
       u.email AS owner_email,
       u.is_active AS user_is_active,
       GROUP_CONCAT(DISTINCT c.id ORDER BY c.id) AS category_ids,
       GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR '||') AS category_names,
       (SELECT COUNT(*) FROM ewaste_requests r WHERE r.assigned_recycler_id = rp.id) AS total_assigned_requests,
       (SELECT COALESCE(SUM(rr.received_weight_kg), 0) FROM recycling_records rr WHERE rr.recycler_id = rp.id) AS total_collected_kg
     FROM recycler_profiles rp
     INNER JOIN users u ON u.id = rp.user_id
     LEFT JOIN recycler_categories rc ON rc.recycler_id = rp.id
     LEFT JOIN categories c ON c.id = rc.category_id
     ${whereSql}
     GROUP BY rp.id
     ORDER BY FIELD(rp.approval_status, 'PENDING', 'APPROVED', 'REJECTED'), rp.created_at DESC`,
    params
  );

  const recyclers = rows.map((row) => {
    const ids = row.category_ids ? String(row.category_ids).split(',').map(Number) : [];
    const names = row.category_names ? String(row.category_names).split('||') : [];
    return {
      ...row,
      accepted_categories: ids.map((id, idx) => ({ id, name: names[idx] || '' })),
    };
  });

  res.json({
    success: true,
    recyclers,
  });
});

const decideRecyclerApproval = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { approval_status, approval_remarks } = req.body;

  const updated = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM recycler_profiles WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      throw new AppError('Recycler profile not found.', 404);
    }

    const profile = rows[0];
    await conn.query(
      `UPDATE recycler_profiles
       SET approval_status = ?, approval_remarks = ?, approved_by = ?, approved_at = NOW()
       WHERE id = ?`,
      [approval_status, approval_remarks || null, req.user.id, id]
    );

    await createNotification(
      {
        userId: profile.user_id,
        title:
          approval_status === 'APPROVED'
            ? 'Recycler Application Approved!'
            : 'Recycler Application Rejected',
        message:
          approval_status === 'APPROVED'
            ? `Congratulations! ${profile.organization_name} is now an approved EcoCycle recycling partner.`
            : `Your application for ${profile.organization_name} was rejected. ${approval_remarks || ''}`,
        type: approval_status === 'APPROVED' ? 'SUCCESS' : 'ALERT',
      },
      conn
    );

    const [updatedRows] = await conn.query('SELECT * FROM recycler_profiles WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: `Recycler ${approval_status.toLowerCase()} successfully.`,
    recycler: updated,
  });
});

const listAllRequests = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';

  const whereClauses = [];
  const params = [];

  if (status && status !== 'ALL') {
    whereClauses.push('r.status = ?');
    params.push(status);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push(
      '(r.request_code LIKE ? OR r.city LIKE ? OR r.pincode LIKE ? OR u.full_name LIKE ? OR rp.organization_name LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT
       r.*,
       u.full_name AS user_name,
       u.email AS user_email,
       u.phone AS user_phone,
       rp.organization_name AS recycler_name,
       ps.proposed_date AS scheduled_date,
       ps.proposed_time_slot AS scheduled_time_slot
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     LEFT JOIN pickup_schedules ps ON ps.request_id = r.id
     ${whereSql}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  if (rows.length > 0) {
    const reqIds = rows.map((r) => r.id);
    const [items] = await pool.query(
      `SELECT ri.*, c.name AS category_name
       FROM request_items ri
       INNER JOIN categories c ON c.id = ri.category_id
       WHERE ri.request_id IN (?)`,
      [reqIds]
    );
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.request_id)) map.set(item.request_id, []);
      map.get(item.request_id).push(item);
    }
    for (const row of rows) {
      row.items = map.get(row.id) || [];
    }
  }

  res.json({
    success: true,
    requests: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

const assignRequestToRecycler = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { recycler_id, remarks } = req.body;

  const updated = await withTransaction(async (conn) => {
    const [reqRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [id]);
    if (reqRows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }
    const request = reqRows[0];

    assertValidTransition(request.status, 'ASSIGNED');

    const [recRows] = await conn.query(
      `SELECT rp.*, u.id AS recycler_user_id
       FROM recycler_profiles rp
       INNER JOIN users u ON u.id = rp.user_id
       WHERE rp.id = ? AND rp.approval_status = 'APPROVED' AND u.is_active = TRUE`,
      [recycler_id]
    );
    if (recRows.length === 0) {
      throw new AppError('Only approved and active recyclers can be assigned.', 400);
    }
    const recycler = recRows[0];

    const previousRecyclerId = request.assigned_recycler_id;

    await conn.query(
      'UPDATE ewaste_requests SET assigned_recycler_id = ?, status = "ASSIGNED" WHERE id = ?',
      [recycler.id, id]
    );

    // Clear any prior pickup schedule if reassigning to a different recycler
    if (previousRecyclerId && previousRecyclerId !== recycler.id) {
      await conn.query('DELETE FROM pickup_schedules WHERE request_id = ?', [id]);

      const [prevRecRows] = await conn.query(
        'SELECT user_id FROM recycler_profiles WHERE id = ?',
        [previousRecyclerId]
      );
      if (prevRecRows.length > 0) {
        await createNotification(
          {
            userId: prevRecRows[0].user_id,
            title: 'Request Reassigned by Admin',
            message: `Request ${request.request_code} has been reassigned to another recycling partner.`,
            type: 'WARNING',
            relatedRequestId: request.id,
          },
          conn
        );
      }
    }

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, 'ASSIGNED', ?, ?)`,
      [
        id,
        request.status,
        req.user.id,
        remarks || `Assigned by administrator to ${recycler.organization_name}.`,
      ]
    );

    await createNotification(
      {
        userId: recycler.recycler_user_id,
        title: 'New Request Assigned by Admin',
        message: `Admin assigned request ${request.request_code} (${request.total_estimated_weight_kg} kg in ${request.city}) to your organization.`,
        type: 'INFO',
        relatedRequestId: request.id,
      },
      conn
    );

    await createNotification(
      {
        userId: request.user_id,
        title: 'Recycler Assigned to Request',
        message: `${recycler.organization_name} has been assigned to handle your request ${request.request_code}.`,
        type: 'INFO',
        relatedRequestId: request.id,
      },
      conn
    );

    const [updatedRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: 'Recycler assigned to request successfully.',
    request: updated,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const [summaryRows] = await pool.query(
    `SELECT
       COALESCE(SUM(received_weight_kg), 0) AS total_collected_kg,
       COALESCE(SUM(recycled_weight_kg), 0) AS total_recycled_kg,
       COALESCE(SUM(reusable_weight_kg), 0) AS total_reusable_kg,
       COALESCE(SUM(safe_disposal_weight_kg), 0) AS total_safe_disposal_kg,
       COUNT(*) AS total_processed_batches
     FROM recycling_records`
  );

  const [monthlyTrends] = await pool.query(
    `SELECT
       DATE_FORMAT(rr.processed_at, '%Y-%m') AS month_key,
       DATE_FORMAT(rr.processed_at, '%b %Y') AS month_label,
       ROUND(COALESCE(SUM(rr.received_weight_kg), 0), 2) AS collected_kg,
       ROUND(COALESCE(SUM(rr.recycled_weight_kg), 0), 2) AS recycled_kg,
       ROUND(COALESCE(SUM(rr.reusable_weight_kg), 0), 2) AS reusable_kg,
       ROUND(COALESCE(SUM(rr.safe_disposal_weight_kg), 0), 2) AS safe_disposal_kg,
       COUNT(*) AS batch_count
     FROM recycling_records rr
     GROUP BY month_key, month_label
     ORDER BY month_key ASC`
  );

  const [categoryStats] = await pool.query(
    `SELECT
       c.id,
       c.name AS category_name,
       c.hazard_level,
       COALESCE(SUM(CASE WHEN r.status != 'CANCELLED' THEN ri.quantity ELSE 0 END), 0) AS total_items,
       ROUND(COALESCE(SUM(CASE WHEN r.status != 'CANCELLED' THEN ri.estimated_weight_kg ELSE 0 END), 0), 2) AS estimated_weight_kg,
       COUNT(DISTINCT CASE WHEN r.status != 'CANCELLED' THEN ri.request_id ELSE NULL END) AS request_count
     FROM categories c
     LEFT JOIN request_items ri ON ri.category_id = c.id
     LEFT JOIN ewaste_requests r ON r.id = ri.request_id
     GROUP BY c.id, c.name, c.hazard_level
     ORDER BY estimated_weight_kg DESC`
  );

  const [recyclerPerformance] = await pool.query(
    `SELECT
       rp.id,
       rp.organization_name,
       rp.city,
       COUNT(DISTINCT r.id) AS total_assigned,
       SUM(CASE WHEN r.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
       ROUND(COALESCE(SUM(rr.received_weight_kg), 0), 2) AS total_collected_kg,
       ROUND(COALESCE(SUM(rr.recycled_weight_kg), 0), 2) AS total_recycled_kg,
       ROUND(COALESCE(SUM(rr.reusable_weight_kg), 0), 2) AS total_reusable_kg
     FROM recycler_profiles rp
     LEFT JOIN ewaste_requests r ON r.assigned_recycler_id = rp.id
     LEFT JOIN recycling_records rr ON rr.request_id = r.id
     WHERE rp.approval_status = 'APPROVED'
     GROUP BY rp.id, rp.organization_name, rp.city
     ORDER BY total_collected_kg DESC`
  );

  const [statusBreakdown] = await pool.query(
    `SELECT status, COUNT(*) AS count
     FROM ewaste_requests
     GROUP BY status
     ORDER BY count DESC`
  );

  const summary = summaryRows[0] || {};
  const totalCollected = Number(summary.total_collected_kg || 0);
  const totalRecycled = Number(summary.total_recycled_kg || 0);
  const totalReusable = Number(summary.total_reusable_kg || 0);
  const totalSafeDisposal = Number(summary.total_safe_disposal_kg || 0);

  const recoveryRatePct =
    totalCollected > 0
      ? Number((((totalRecycled + totalReusable) / totalCollected) * 100).toFixed(1))
      : 0;

  res.json({
    success: true,
    summary: {
      totalCollectedKg: totalCollected,
      totalRecycledKg: totalRecycled,
      totalReusableKg: totalReusable,
      totalSafeDisposalKg: totalSafeDisposal,
      totalProcessedBatches: Number(summary.total_processed_batches || 0),
      recoveryRatePct,
    },
    monthlyTrends,
    categoryStats,
    recyclerPerformance,
    statusBreakdown,
  });
});

module.exports = {
  recyclerApprovalSchema,
  adminAssignSchema,
  toggleUserStatusSchema,
  getAdminDashboard,
  listUsers,
  getUserById,
  toggleUserStatus,
  listAllRecyclers,
  decideRecyclerApproval,
  listAllRequests,
  assignRequestToRecycler,
  getAnalytics,
};
