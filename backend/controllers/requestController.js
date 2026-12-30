const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { assertValidTransition } = require('../utils/statusTransitions');
const { createNotification } = require('../services/notificationService');

const requestItemSchema = z.object({
  category_id: z.coerce.number().int().positive('Category is required'),
  item_name: z.string().trim().min(2, 'Item name is required').max(150),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000),
  item_condition: z
    .enum(['WORKING', 'DAMAGED', 'NON_WORKING', 'BROKEN_PARTS'])
    .default('NON_WORKING'),
  estimated_weight_kg: z.coerce
    .number()
    .positive('Estimated weight must be greater than 0')
    .max(5000),
});

const createRequestSchema = z.object({
  pickup_address: z.string().trim().min(5, 'Pickup address is required').max(255),
  city: z.string().trim().min(2, 'City is required').max(100),
  pincode: z.string().trim().min(4, 'Valid pincode is required').max(20),
  preferred_pickup_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Preferred pickup date must be YYYY-MM-DD'),
  additional_notes: z.string().trim().max(1000).optional().or(z.literal('')).nullable(),
  assigned_recycler_id: z.coerce.number().int().positive().optional().nullable(),
  items: z.array(requestItemSchema).min(1, 'At least one e-waste item is required').max(25),
});

const assignRecyclerSchema = z.object({
  recycler_id: z.coerce.number().int().positive('Valid recycler ID is required'),
  remarks: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const cancelRequestSchema = z.object({
  remarks: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const createRequest = asyncHandler(async (req, res) => {
  const data = req.body;
  const userId = req.user.id;

  // Validate categories exist and are active
  const categoryIds = [...new Set(data.items.map((item) => item.category_id))];
  const [validCategories] = await pool.query(
    `SELECT id FROM categories WHERE id IN (?) AND is_active = TRUE`,
    [categoryIds]
  );
  if (validCategories.length !== categoryIds.length) {
    throw new AppError('One or more selected e-waste categories are invalid or inactive.', 400);
  }

  let approvedRecycler = null;
  if (data.assigned_recycler_id) {
    const [recyclers] = await pool.query(
      `SELECT rp.*, u.id AS recycler_user_id
       FROM recycler_profiles rp
       INNER JOIN users u ON u.id = rp.user_id
       WHERE rp.id = ? AND rp.approval_status = 'APPROVED' AND u.is_active = TRUE`,
      [data.assigned_recycler_id]
    );
    if (recyclers.length === 0) {
      throw new AppError('Selected recycler is not approved or not available.', 400);
    }
    approvedRecycler = recyclers[0];
  }

  const totalEstimatedWeight = Number(
    data.items.reduce((sum, item) => sum + Number(item.estimated_weight_kg), 0).toFixed(2)
  );

  const initialStatus = approvedRecycler ? 'ASSIGNED' : 'SUBMITTED';

  const createdRequest = await withTransaction(async (conn) => {
    const [countRows] = await conn.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM ewaste_requests');
    const seq = String(countRows[0].next_id).padStart(4, '0');
    const year = new Date().getFullYear();
    const requestCode = `ECO-${year}-${seq}`;

    const [reqResult] = await conn.query(
      `INSERT INTO ewaste_requests (
        request_code, user_id, assigned_recycler_id, pickup_address, city, pincode,
        preferred_pickup_date, additional_notes, total_estimated_weight_kg, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        requestCode,
        userId,
        approvedRecycler ? approvedRecycler.id : null,
        data.pickup_address,
        data.city,
        data.pincode,
        data.preferred_pickup_date,
        data.additional_notes || null,
        totalEstimatedWeight,
        initialStatus,
      ]
    );

    const requestId = reqResult.insertId;

    const itemValues = data.items.map((item) => [
      requestId,
      item.category_id,
      item.item_name,
      item.quantity,
      item.item_condition,
      Number(item.estimated_weight_kg).toFixed(2),
    ]);

    await conn.query(
      `INSERT INTO request_items (request_id, category_id, item_name, quantity, item_condition, estimated_weight_kg)
       VALUES ?`,
      [itemValues]
    );

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, NULL, 'SUBMITTED', ?, ?)`,
      [requestId, userId, `Collection request submitted (${data.items.length} item line(s), ${totalEstimatedWeight} kg).`]
    );

    if (approvedRecycler) {
      await conn.query(
        `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
         VALUES (?, 'SUBMITTED', 'ASSIGNED', ?, ?)`,
        [requestId, userId, `Matched and assigned to ${approvedRecycler.organization_name}.`]
      );

      await createNotification(
        {
          userId: approvedRecycler.recycler_user_id,
          title: 'New E-Waste Collection Assigned',
          message: `Request ${requestCode} in ${data.city} (${totalEstimatedWeight} kg) has been assigned to your organization.`,
          type: 'INFO',
          relatedRequestId: requestId,
        },
        conn
      );
    }

    const [rows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ?', [requestId]);
    return rows[0];
  });

  res.status(201).json({
    success: true,
    message: approvedRecycler
      ? `Request ${createdRequest.request_code} submitted and assigned to ${approvedRecycler.organization_name}.`
      : `Request ${createdRequest.request_code} submitted successfully.`,
    request: createdRequest,
  });
});

const getMyRequests = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  const status = req.query.status ? String(req.query.status).trim().toUpperCase() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';

  const whereClauses = ['r.user_id = ?'];
  const params = [userId];

  if (status && status !== 'ALL') {
    whereClauses.push('r.status = ?');
    params.push(status);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push(
      `(r.request_code LIKE ? OR r.city LIKE ? OR r.pincode LIKE ? OR EXISTS (
        SELECT 1 FROM request_items ri WHERE ri.request_id = r.id AND ri.item_name LIKE ?
      ))`
    );
    params.push(like, like, like, like);
  }

  const whereSql = whereClauses.join(' AND ');

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM ewaste_requests r WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT
       r.*,
       rp.organization_name AS recycler_name,
       rp.contact_phone AS recycler_phone,
       rp.city AS recycler_city,
       ps.id AS schedule_id,
       ps.proposed_date AS scheduled_date,
       ps.proposed_time_slot AS scheduled_time_slot,
       ps.schedule_status,
       rr.received_weight_kg,
       rr.reusable_weight_kg,
       rr.recycled_weight_kg,
       rr.safe_disposal_weight_kg
     FROM ewaste_requests r
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     LEFT JOIN pickup_schedules ps ON ps.request_id = r.id
     LEFT JOIN recycling_records rr ON rr.request_id = r.id
     WHERE ${whereSql}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Attach items for each returned request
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

const getRequestById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const [rows] = await pool.query(
    `SELECT
       r.*,
       u.full_name AS user_name,
       u.email AS user_email,
       u.phone AS user_phone,
       rp.id AS recycler_profile_id,
       rp.organization_name AS recycler_name,
       rp.license_number AS recycler_license,
       rp.contact_person AS recycler_contact_person,
       rp.contact_phone AS recycler_phone,
       rp.contact_email AS recycler_email,
       rp.service_address AS recycler_address,
       rp.city AS recycler_city,
       rp.pincode AS recycler_pincode
     FROM ewaste_requests r
     INNER JOIN users u ON u.id = r.user_id
     LEFT JOIN recycler_profiles rp ON rp.id = r.assigned_recycler_id
     WHERE r.id = ?`,
    [id]
  );

  if (rows.length === 0) {
    throw new AppError('Collection request not found.', 404);
  }

  const request = rows[0];

  // Authorization check
  const isOwner = req.user.role === 'USER' && request.user_id === req.user.id;
  const isAssignedRecycler =
    req.user.role === 'RECYCLER' &&
    req.recyclerProfile &&
    request.assigned_recycler_id === req.recyclerProfile.id;
  const isAdmin = req.user.role === 'ADMIN';

  if (!isOwner && !isAssignedRecycler && !isAdmin) {
    throw new AppError('You do not have permission to view this request.', 403);
  }

  const [items] = await pool.query(
    `SELECT ri.*, c.name AS category_name, c.hazard_level, c.points_per_kg
     FROM request_items ri
     INNER JOIN categories c ON c.id = ri.category_id
     WHERE ri.request_id = ?
     ORDER BY ri.id ASC`,
    [id]
  );

  const [schedules] = await pool.query('SELECT * FROM pickup_schedules WHERE request_id = ?', [id]);
  const [records] = await pool.query('SELECT * FROM recycling_records WHERE request_id = ?', [id]);
  const [history] = await pool.query(
    `SELECT rh.*, u.full_name AS updated_by_name, u.role AS updated_by_role
     FROM request_history rh
     INNER JOIN users u ON u.id = rh.updated_by
     WHERE rh.request_id = ?
     ORDER BY rh.created_at ASC, rh.id ASC`,
    [id]
  );

  res.json({
    success: true,
    request: {
      ...request,
      items,
      pickup_schedule: schedules[0] || null,
      recycling_record: records[0] || null,
      history,
    },
  });
});

const cancelRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const remarks = req.body?.remarks || 'Cancelled by user.';

  const updated = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }

    const request = rows[0];
    if (request.user_id !== req.user.id && req.user.role !== 'ADMIN') {
      throw new AppError('You are not authorized to cancel this request.', 403);
    }

    assertValidTransition(request.status, 'CANCELLED');

    await conn.query('UPDATE ewaste_requests SET status = "CANCELLED" WHERE id = ?', [id]);
    await conn.query(
      `UPDATE pickup_schedules SET schedule_status = 'CANCELLED' WHERE request_id = ?`,
      [id]
    );

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, 'CANCELLED', ?, ?)`,
      [id, request.status, req.user.id, remarks]
    );

    if (request.assigned_recycler_id) {
      const [recRows] = await conn.query(
        'SELECT user_id FROM recycler_profiles WHERE id = ?',
        [request.assigned_recycler_id]
      );
      if (recRows.length > 0) {
        await createNotification(
          {
            userId: recRows[0].user_id,
            title: 'Request Cancelled',
            message: `Collection request ${request.request_code} was cancelled. Remarks: ${remarks}`,
            type: 'WARNING',
            relatedRequestId: request.id,
          },
          conn
        );
      }
    }

    const [updatedRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: `Request ${updated.request_code} has been cancelled.`,
    request: updated,
  });
});

const assignRecyclerByUserOrAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { recycler_id, remarks } = req.body;

  const updated = await withTransaction(async (conn) => {
    const [reqRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [id]);
    if (reqRows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }

    const request = reqRows[0];
    if (req.user.role === 'USER' && request.user_id !== req.user.id) {
      throw new AppError('You are not authorized to modify this request.', 403);
    }

    assertValidTransition(request.status, 'ASSIGNED');

    const [recRows] = await conn.query(
      `SELECT rp.*, u.id AS recycler_user_id
       FROM recycler_profiles rp
       INNER JOIN users u ON u.id = rp.user_id
       WHERE rp.id = ? AND rp.approval_status = 'APPROVED' AND u.is_active = TRUE`,
      [recycler_id]
    );
    if (recRows.length === 0) {
      throw new AppError('Selected recycler is not approved or inactive.', 400);
    }
    const recycler = recRows[0];

    await conn.query(
      `UPDATE ewaste_requests SET assigned_recycler_id = ?, status = 'ASSIGNED' WHERE id = ?`,
      [recycler.id, id]
    );

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, 'ASSIGNED', ?, ?)`,
      [
        id,
        request.status,
        req.user.id,
        remarks || `Assigned to approved recycler ${recycler.organization_name}.`,
      ]
    );

    await createNotification(
      {
        userId: recycler.recycler_user_id,
        title: 'New E-Waste Assignment',
        message: `Request ${request.request_code} (${request.total_estimated_weight_kg} kg in ${request.city}) has been assigned to you.`,
        type: 'INFO',
        relatedRequestId: request.id,
      },
      conn
    );

    if (request.user_id !== req.user.id) {
      await createNotification(
        {
          userId: request.user_id,
          title: 'Recycler Assigned',
          message: `${recycler.organization_name} has been assigned to your request ${request.request_code}.`,
          type: 'INFO',
          relatedRequestId: request.id,
        },
        conn
      );
    }

    const [updatedRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: 'Recycler assigned successfully.',
    request: updated,
  });
});

module.exports = {
  createRequestSchema,
  assignRecyclerSchema,
  cancelRequestSchema,
  createRequest,
  getMyRequests,
  getRequestById,
  cancelRequest,
  assignRecyclerByUserOrAdmin,
};
