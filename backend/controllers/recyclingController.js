const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { assertValidTransition } = require('../utils/statusTransitions');
const { createNotification } = require('../services/notificationService');

const createRecyclingRecordSchema = z
  .object({
    request_id: z.coerce.number().int().positive('Request ID is required'),
    received_weight_kg: z.coerce.number().positive('Received weight must be greater than 0').max(10000),
    reusable_weight_kg: z.coerce.number().min(0).max(10000).default(0),
    recycled_weight_kg: z.coerce.number().min(0).max(10000).default(0),
    safe_disposal_weight_kg: z.coerce.number().min(0).max(10000).default(0),
    processing_notes: z.string().trim().max(1500).optional().or(z.literal('')).nullable(),
  })
  .superRefine((data, ctx) => {
    const sum =
      Number(data.reusable_weight_kg) +
      Number(data.recycled_weight_kg) +
      Number(data.safe_disposal_weight_kg);
    if (sum > Number(data.received_weight_kg) + 0.01) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['received_weight_kg'],
        message:
          'Sum of reusable, recycled, and safe-disposal weights cannot exceed received weight.',
      });
    }
  });

const createRecyclingRecord = asyncHandler(async (req, res) => {
  const data = req.body;
  const profile = req.recyclerProfile;

  const result = await withTransaction(async (conn) => {
    const [reqRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [
      data.request_id,
    ]);
    if (reqRows.length === 0) {
      throw new AppError('Collection request not found.', 404);
    }

    const request = reqRows[0];
    if (request.assigned_recycler_id !== profile.id) {
      throw new AppError('This request is not assigned to your organization.', 403);
    }

    assertValidTransition(request.status, 'COMPLETED');

    const [existing] = await conn.query('SELECT id FROM recycling_records WHERE request_id = ?', [
      data.request_id,
    ]);
    if (existing.length > 0) {
      throw new AppError('Recycling record already exists for this request.', 409);
    }

    const [recResult] = await conn.query(
      `INSERT INTO recycling_records (
        request_id, recycler_id, received_weight_kg, reusable_weight_kg,
        recycled_weight_kg, safe_disposal_weight_kg, processing_notes, processed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        data.request_id,
        profile.id,
        Number(data.received_weight_kg).toFixed(2),
        Number(data.reusable_weight_kg).toFixed(2),
        Number(data.recycled_weight_kg).toFixed(2),
        Number(data.safe_disposal_weight_kg).toFixed(2),
        data.processing_notes || null,
      ]
    );

    // Calculate Green Reward Points once based on average category points_per_kg * received weight
    let pointsAwarded = request.points_awarded || 0;
    if (!request.points_awarded_at) {
      const [catWeightRows] = await conn.query(
        `SELECT COALESCE(AVG(c.points_per_kg), 15) AS avg_points_per_kg
         FROM request_items ri
         INNER JOIN categories c ON c.id = ri.category_id
         WHERE ri.request_id = ?`,
        [data.request_id]
      );
      const avgRate = Number(catWeightRows[0]?.avg_points_per_kg || 15);
      pointsAwarded = Math.max(10, Math.round(Number(data.received_weight_kg) * avgRate));

      await conn.query(
        `UPDATE ewaste_requests
         SET status = 'COMPLETED', points_awarded = ?, points_awarded_at = NOW()
         WHERE id = ?`,
        [pointsAwarded, data.request_id]
      );

      await conn.query('UPDATE users SET reward_points = reward_points + ? WHERE id = ?', [
        pointsAwarded,
        request.user_id,
      ]);
    } else {
      await conn.query(`UPDATE ewaste_requests SET status = 'COMPLETED' WHERE id = ?`, [
        data.request_id,
      ]);
    }

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, 'COMPLETED', ?, ?)`,
      [
        data.request_id,
        request.status,
        req.user.id,
        `Processed ${data.received_weight_kg} kg (Reusable: ${data.reusable_weight_kg} kg, Recycled: ${data.recycled_weight_kg} kg, Safe Disposal: ${data.safe_disposal_weight_kg} kg).`,
      ]
    );

    await createNotification(
      {
        userId: request.user_id,
        title: 'Recycling Completed & Points Earned!',
        message: `${profile.organization_name} completed processing ${request.request_code} (${data.received_weight_kg} kg). You earned ${pointsAwarded} Green Reward Points!`,
        type: 'SUCCESS',
        relatedRequestId: request.id,
      },
      conn
    );

    const [createdRows] = await conn.query('SELECT * FROM recycling_records WHERE id = ?', [
      recResult.insertId,
    ]);
    return { record: createdRows[0], pointsAwarded };
  });

  res.status(201).json({
    success: true,
    message: `Recycling record saved and request marked COMPLETED (+${result.pointsAwarded} reward points awarded).`,
    record: result.record,
    pointsAwarded: result.pointsAwarded,
  });
});

const listRecyclingRecords = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;
  const search = req.query.search ? String(req.query.search).trim() : '';

  const whereClauses = [];
  const params = [];

  if (req.user.role === 'USER') {
    whereClauses.push('r.user_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'RECYCLER') {
    if (!req.recyclerProfile) {
      throw new AppError('Recycler profile not found.', 404);
    }
    whereClauses.push('rr.recycler_id = ?');
    params.push(req.recyclerProfile.id);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push('(r.request_code LIKE ? OR rp.organization_name LIKE ? OR u.full_name LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM recycling_records rr
     INNER JOIN ewaste_requests r ON r.id = rr.request_id
     INNER JOIN recycler_profiles rp ON rp.id = rr.recycler_id
     INNER JOIN users u ON u.id = r.user_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT
       rr.*,
       r.request_code, r.city, r.pincode, r.total_estimated_weight_kg, r.points_awarded,
       u.full_name AS user_name,
       rp.organization_name AS recycler_name
     FROM recycling_records rr
     INNER JOIN ewaste_requests r ON r.id = rr.request_id
     INNER JOIN recycler_profiles rp ON rp.id = rr.recycler_id
     INNER JOIN users u ON u.id = r.user_id
     ${whereSql}
     ORDER BY rr.processed_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    success: true,
    records: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

module.exports = {
  createRecyclingRecordSchema,
  createRecyclingRecord,
  listRecyclingRecords,
};
