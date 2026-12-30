const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { assertValidTransition } = require('../utils/statusTransitions');
const { findMatchingRecyclers } = require('../services/matchingService');
const { createNotification } = require('../services/notificationService');

const decisionSchema = z.object({
  decision: z.enum(['ACCEPT', 'REJECT']),
  remarks: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const statusUpdateSchema = z.object({
  status: z.enum(['COLLECTED', 'PROCESSING']),
  remarks: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const updateRecyclerProfileSchema = z.object({
  organization_name: z.string().trim().min(2).max(180),
  license_number: z.string().trim().max(100).optional().or(z.literal('')).nullable(),
  contact_person: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  contact_phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  service_address: z.string().trim().min(4).max(255),
  city: z.string().trim().min(2).max(100),
  pincode: z.string().trim().min(4).max(20),
  service_area: z.string().trim().max(255).optional().or(z.literal('')).nullable(),
  service_radius_km: z.coerce.number().int().min(1).max(500).default(25),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  description: z.string().trim().max(1000).optional().or(z.literal('')).nullable(),
  category_ids: z.array(z.coerce.number().int().positive()).min(1, 'Select at least one category'),
});

const listApprovedRecyclers = asyncHandler(async (req, res) => {
  const { city = '', pincode = '', categoryIds = '', search = '' } = req.query;
  const parsedCategoryIds = categoryIds
    ? String(categoryIds)
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n) && n > 0)
    : [];

  const recyclers = await findMatchingRecyclers({
    city: String(city),
    pincode: String(pincode),
    categoryIds: parsedCategoryIds,
    search: String(search),
  });

  res.json({
    success: true,
    recyclers,
  });
});

const getRecyclerById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const [rows] = await pool.query(
    `SELECT rp.*, u.is_active
     FROM recycler_profiles rp
     INNER JOIN users u ON u.id = rp.user_id
     WHERE rp.id = ? AND rp.approval_status = 'APPROVED' AND u.is_active = TRUE`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Approved recycler not found.', 404);
  }

  const [cats] = await pool.query(
    `SELECT c.id, c.name, c.slug, c.hazard_level
     FROM recycler_categories rc
     INNER JOIN categories c ON c.id = rc.category_id
     WHERE rc.recycler_id = ? AND c.is_active = TRUE`,
    [id]
  );

  res.json({
    success: true,
    recycler: {
      ...rows[0],
      accepted_categories: cats,
    },
  });
});

const getRecyclerDashboard = asyncHandler(async (req, res) => {
  const profile = req.recyclerProfile;
  if (!profile) {
    throw new AppError('Recycler profile not found.', 404);
  }

  const [statsRows] = await pool.query(
    `SELECT
       COUNT(*) AS total_assigned,
       SUM(CASE WHEN status = 'ASSIGNED' THEN 1 ELSE 0 END) AS pending_approvals,
       SUM(CASE WHEN status = 'SCHEDULED' THEN 1 ELSE 0 END) AS scheduled_pickups,
       SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_collections
     FROM ewaste_requests
     WHERE assigned_recycler_id = ?`,
    [profile.id]
  );

  const [materialRows] = await pool.query(
    `SELECT
       COALESCE(SUM(received_weight_kg), 0) AS total_received_kg,
       COALESCE(SUM(reusable_weight_kg), 0) AS total_reusable_kg,
       COALESCE(SUM(recycled_weight_kg), 0) AS total_recycled_kg,
       COALESCE(SUM(safe_disposal_weight_kg), 0) AS total_safe_disposal_kg
     FROM recycling_records
     WHERE recycler_id = ?`,
    [profile.id]
  );

  const [recentRequests] = await pool.query(
    `SELECT r.id, r.request_code, r.city, r.pincode, r.preferred_pickup_date,
            r.total_estimated_weight_kg, r.status, r.created_at,
            u.full_name AS user_name, u.phone AS user_phone,
            ps.proposed_date AS scheduled_date, ps.proposed_time_slot AS scheduled_slot
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN pickup_schedules ps ON ps.request_id = r.id
     WHERE r.assigned_recycler_id = ?
     ORDER BY r.created_at DESC
     LIMIT 6`,
    [profile.id]
  );

  res.json({
    success: true,
    approvalStatus: profile.approval_status,
    approvalRemarks: profile.approval_remarks,
    stats: {
      totalAssigned: Number(statsRows[0]?.total_assigned || 0),
      pendingApprovals: Number(statsRows[0]?.pending_approvals || 0),
      scheduledPickups: Number(statsRows[0]?.scheduled_pickups || 0),
      completedCollections: Number(statsRows[0]?.completed_collections || 0),
      totalMaterialCollectedKg: Number(materialRows[0]?.total_received_kg || 0),
      totalReusableKg: Number(materialRows[0]?.total_reusable_kg || 0),
      totalRecycledKg: Number(materialRows[0]?.total_recycled_kg || 0),
      totalSafeDisposalKg: Number(materialRows[0]?.total_safe_disposal_kg || 0),
    },
    recentRequests,
  });
});

const getRecyclerRequests = asyncHandler(async (req, res) => {
  const profile = req.recyclerProfile;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';

  const whereClauses = ['r.assigned_recycler_id = ?'];
  const params = [profile.id];

  if (status && status !== 'ALL') {
    whereClauses.push('r.status = ?');
    params.push(status);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push('(r.request_code LIKE ? OR r.city LIKE ? OR r.pincode LIKE ? OR u.full_name LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = whereClauses.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT
       r.*,
       u.full_name AS user_name,
       u.email AS user_email,
       u.phone AS user_phone,
       ps.id AS schedule_id,
       ps.proposed_date AS scheduled_date,
       ps.proposed_time_slot AS scheduled_time_slot,
       ps.schedule_status,
       ps.collector_name,
       ps.collector_phone,
       ps.vehicle_number,
       rr.id AS recycling_record_id,
       rr.received_weight_kg,
       rr.reusable_weight_kg,
       rr.recycled_weight_kg,
       rr.safe_disposal_weight_kg
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN pickup_schedules ps ON ps.request_id = r.id
     LEFT JOIN recycling_records rr ON rr.request_id = r.id
     WHERE ${whereSql}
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
       WHERE ri.request_id IN (?)
       ORDER BY ri.id ASC`,
      [reqIds]
    );
    const itemsMap = new Map();
    for (const item of items) {
      if (!itemsMap.has(item.request_id)) itemsMap.set(item.request_id, []);
      itemsMap.get(item.request_id).push(item);
    }
    for (const r of rows) {
      r.items = itemsMap.get(r.id) || [];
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

const decideAssignedRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, remarks } = req.body;
  const profile = req.recyclerProfile;
  const targetStatus = decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';

  const updated = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }

    const request = rows[0];
    if (request.assigned_recycler_id !== profile.id) {
      throw new AppError('This request is not assigned to your organization.', 403);
    }

    assertValidTransition(request.status, targetStatus);

    await conn.query('UPDATE ewaste_requests SET status = ? WHERE id = ?', [targetStatus, id]);

    const defaultRemarks =
      targetStatus === 'ACCEPTED'
        ? `Accepted by ${profile.organization_name}.`
        : `Rejected by ${profile.organization_name}.`;

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [id, request.status, targetStatus, req.user.id, remarks || defaultRemarks]
    );

    await createNotification(
      {
        userId: request.user_id,
        title: targetStatus === 'ACCEPTED' ? 'Request Accepted by Recycler' : 'Request Declined by Recycler',
        message:
          targetStatus === 'ACCEPTED'
            ? `${profile.organization_name} accepted your request ${request.request_code}. A pickup slot will be proposed shortly.`
            : `${profile.organization_name} declined request ${request.request_code}. ${remarks || 'An admin can reassign another recycler.'}`,
        type: targetStatus === 'ACCEPTED' ? 'SUCCESS' : 'WARNING',
        relatedRequestId: request.id,
      },
      conn
    );

    const [updatedRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: `Request ${updated.request_code} ${targetStatus.toLowerCase()}.`,
    request: updated,
  });
});

const updateAssignedRequestStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;
  const profile = req.recyclerProfile;

  const updated = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }

    const request = rows[0];
    if (request.assigned_recycler_id !== profile.id) {
      throw new AppError('This request is not assigned to your organization.', 403);
    }

    assertValidTransition(request.status, status);

    await conn.query('UPDATE ewaste_requests SET status = ? WHERE id = ?', [status, id]);

    if (status === 'COLLECTED') {
      await conn.query(
        `UPDATE pickup_schedules
         SET schedule_status = 'COLLECTED', collected_at = COALESCE(collected_at, NOW())
         WHERE request_id = ?`,
        [id]
      );
    }

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [
        id,
        request.status,
        status,
        req.user.id,
        remarks || `Status updated to ${status} by ${profile.organization_name}.`,
      ]
    );

    await createNotification(
      {
        userId: request.user_id,
        title: `Request ${status}`,
        message: `Your request ${request.request_code} is now marked as ${status}.`,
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
    message: `Request status updated to ${status}.`,
    request: updated,
  });
});

const updateRecyclerProfile = asyncHandler(async (req, res) => {
  const profile = req.recyclerProfile;
  if (!profile) {
    throw new AppError('Recycler profile not found.', 404);
  }

  const data = req.body;
  const uniqueCategoryIds = [...new Set(data.category_ids)];

  const updatedProfile = await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE recycler_profiles
       SET organization_name = ?, license_number = ?, contact_person = ?, contact_phone = ?,
           service_address = ?, city = ?, pincode = ?, service_area = ?, service_radius_km = ?,
           latitude = ?, longitude = ?, description = ?
       WHERE id = ?`,
      [
        data.organization_name,
        data.license_number || null,
        data.contact_person || null,
        data.contact_phone || null,
        data.service_address,
        data.city,
        data.pincode,
        data.service_area || null,
        data.service_radius_km,
        data.latitude ?? null,
        data.longitude ?? null,
        data.description || null,
        profile.id,
      ]
    );

    await conn.query('DELETE FROM recycler_categories WHERE recycler_id = ?', [profile.id]);
    const values = uniqueCategoryIds.map((catId) => [profile.id, catId]);
    await conn.query('INSERT INTO recycler_categories (recycler_id, category_id) VALUES ?', [values]);

    const [rows] = await conn.query('SELECT * FROM recycler_profiles WHERE id = ?', [profile.id]);
    const [cats] = await conn.query(
      `SELECT c.id, c.name, c.slug
       FROM recycler_categories rc
       INNER JOIN categories c ON c.id = rc.category_id
       WHERE rc.recycler_id = ?`,
      [profile.id]
    );
    return { ...rows[0], accepted_categories: cats };
  });

  res.json({
    success: true,
    message: 'Organization profile updated successfully.',
    recyclerProfile: updatedProfile,
  });
});

const getRecyclerAnalytics = asyncHandler(async (req, res) => {
  const profile = req.recyclerProfile;
  if (!profile) {
    throw new AppError('Recycler profile not found.', 404);
  }

  const [summaryRows] = await pool.query(
    `SELECT
       COALESCE(SUM(received_weight_kg), 0) AS total_received_kg,
       COALESCE(SUM(reusable_weight_kg), 0) AS total_reusable_kg,
       COALESCE(SUM(recycled_weight_kg), 0) AS total_recycled_kg,
       COALESCE(SUM(safe_disposal_weight_kg), 0) AS total_safe_disposal_kg,
       COUNT(*) AS total_batches
     FROM recycling_records
     WHERE recycler_id = ?`,
    [profile.id]
  );

  const [monthlyTrends] = await pool.query(
    `SELECT
       DATE_FORMAT(processed_at, '%Y-%m') AS month_key,
       DATE_FORMAT(processed_at, '%b %Y') AS month_label,
       ROUND(COALESCE(SUM(received_weight_kg), 0), 2) AS received_kg,
       ROUND(COALESCE(SUM(recycled_weight_kg), 0), 2) AS recycled_kg,
       ROUND(COALESCE(SUM(reusable_weight_kg), 0), 2) AS reusable_kg,
       ROUND(COALESCE(SUM(safe_disposal_weight_kg), 0), 2) AS safe_disposal_kg
     FROM recycling_records
     WHERE recycler_id = ?
     GROUP BY month_key, month_label
     ORDER BY month_key ASC`,
    [profile.id]
  );

  const [categoryStats] = await pool.query(
    `SELECT
       c.name AS category_name,
       COALESCE(SUM(ri.quantity), 0) AS total_items,
       ROUND(COALESCE(SUM(ri.estimated_weight_kg), 0), 2) AS estimated_weight_kg
     FROM ewaste_requests r
     INNER JOIN request_items ri ON ri.request_id = r.id
     INNER JOIN categories c ON c.id = ri.category_id
     WHERE r.assigned_recycler_id = ? AND r.status != 'CANCELLED'
     GROUP BY c.id, c.name
     ORDER BY estimated_weight_kg DESC`,
    [profile.id]
  );

  res.json({
    success: true,
    summary: summaryRows[0] || {},
    monthlyTrends,
    categoryStats,
  });
});

module.exports = {
  decisionSchema,
  statusUpdateSchema,
  updateRecyclerProfileSchema,
  listApprovedRecyclers,
  getRecyclerById,
  getRecyclerDashboard,
  getRecyclerRequests,
  decideAssignedRequest,
  updateAssignedRequestStatus,
  updateRecyclerProfile,
  getRecyclerAnalytics,
};
