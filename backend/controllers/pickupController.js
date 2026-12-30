const { z } = require('zod');
const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { assertValidTransition } = require('../utils/statusTransitions');
const { createNotification } = require('../services/notificationService');

const createPickupSchema = z.object({
  request_id: z.coerce.number().int().positive('Request ID is required'),
  proposed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Proposed date must be YYYY-MM-DD'),
  proposed_time_slot: z.string().trim().min(3, 'Time slot is required').max(60),
  collector_name: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  collector_phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  vehicle_number: z.string().trim().max(40).optional().or(z.literal('')).nullable(),
  notes: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const updatePickupSchema = z.object({
  proposed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  proposed_time_slot: z.string().trim().min(3).max(60).optional(),
  collector_name: z.string().trim().max(120).optional().or(z.literal('')).nullable(),
  collector_phone: z.string().trim().max(30).optional().or(z.literal('')).nullable(),
  vehicle_number: z.string().trim().max(40).optional().or(z.literal('')).nullable(),
  schedule_status: z
    .enum(['PROPOSED', 'CONFIRMED', 'RESCHEDULED', 'IN_TRANSIT', 'COLLECTED', 'CANCELLED'])
    .optional(),
  notes: z.string().trim().max(500).optional().or(z.literal('')).nullable(),
});

const createPickupSchedule = asyncHandler(async (req, res) => {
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
      throw new AppError('You are not assigned to this request.', 403);
    }

    assertValidTransition(request.status, 'SCHEDULED');

    const [existing] = await conn.query('SELECT id FROM pickup_schedules WHERE request_id = ?', [
      data.request_id,
    ]);

    if (existing.length > 0) {
      await conn.query(
        `UPDATE pickup_schedules
         SET proposed_date = ?, proposed_time_slot = ?, collector_name = ?, collector_phone = ?,
             vehicle_number = ?, schedule_status = 'PROPOSED', notes = ?
         WHERE request_id = ?`,
        [
          data.proposed_date,
          data.proposed_time_slot,
          data.collector_name || null,
          data.collector_phone || null,
          data.vehicle_number || null,
          data.notes || null,
          data.request_id,
        ]
      );
    } else {
      await conn.query(
        `INSERT INTO pickup_schedules (
          request_id, recycler_id, proposed_date, proposed_time_slot,
          collector_name, collector_phone, vehicle_number, schedule_status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PROPOSED', ?)`,
        [
          data.request_id,
          profile.id,
          data.proposed_date,
          data.proposed_time_slot,
          data.collector_name || null,
          data.collector_phone || null,
          data.vehicle_number || null,
          data.notes || null,
        ]
      );
    }

    await conn.query('UPDATE ewaste_requests SET status = "SCHEDULED" WHERE id = ?', [data.request_id]);

    await conn.query(
      `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, 'SCHEDULED', ?, ?)`,
      [
        data.request_id,
        request.status,
        req.user.id,
        `Pickup scheduled for ${data.proposed_date} (${data.proposed_time_slot}).`,
      ]
    );

    await createNotification(
      {
        userId: request.user_id,
        title: 'Pickup Schedule Proposed',
        message: `${profile.organization_name} proposed pickup for ${request.request_code} on ${data.proposed_date} (${data.proposed_time_slot}).`,
        type: 'INFO',
        relatedRequestId: request.id,
      },
      conn
    );

    const [schedules] = await conn.query('SELECT * FROM pickup_schedules WHERE request_id = ?', [
      data.request_id,
    ]);
    return schedules[0];
  });

  res.status(201).json({
    success: true,
    message: 'Pickup schedule saved and user notified.',
    schedule: result,
  });
});

const listPickupSchedules = asyncHandler(async (req, res) => {
  const whereClauses = [];
  const params = [];

  if (req.user.role === 'USER') {
    whereClauses.push('r.user_id = ?');
    params.push(req.user.id);
  } else if (req.user.role === 'RECYCLER') {
    if (!req.recyclerProfile) {
      throw new AppError('Recycler profile not found.', 404);
    }
    whereClauses.push('ps.recycler_id = ?');
    params.push(req.recyclerProfile.id);
  }

  const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT
       ps.*,
       r.request_code, r.pickup_address, r.city, r.pincode, r.status AS request_status,
       r.total_estimated_weight_kg,
       u.full_name AS user_name, u.phone AS user_phone,
       rp.organization_name AS recycler_name
     FROM pickup_schedules ps
     INNER JOIN ewaste_requests r ON r.id = ps.request_id
     INNER JOIN users u ON u.id = r.user_id
     INNER JOIN recycler_profiles rp ON rp.id = ps.recycler_id
     ${whereSql}
     ORDER BY ps.proposed_date ASC, ps.created_at DESC`,
    params
  );

  res.json({
    success: true,
    pickups: rows,
  });
});

const updatePickupSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = req.body;

  const updated = await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM pickup_schedules WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) {
      throw new AppError('Pickup schedule not found.', 404);
    }

    const schedule = rows[0];
    const [reqRows] = await conn.query('SELECT * FROM ewaste_requests WHERE id = ? FOR UPDATE', [
      schedule.request_id,
    ]);
    const request = reqRows[0];

    const isAssignedRecycler =
      req.user.role === 'RECYCLER' &&
      req.recyclerProfile &&
      req.recyclerProfile.approval_status === 'APPROVED' &&
      schedule.recycler_id === req.recyclerProfile.id;
    const isOwner = req.user.role === 'USER' && request.user_id === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isAssignedRecycler && !isOwner && !isAdmin) {
      throw new AppError('You do not have permission to update this pickup schedule.', 403);
    }

    // Users can only confirm a proposed/rescheduled slot
    if (isOwner) {
      if (data.schedule_status !== 'CONFIRMED') {
        throw new AppError('Users can only confirm a proposed pickup schedule.', 403);
      }
      await conn.query(
        `UPDATE pickup_schedules SET schedule_status = 'CONFIRMED', confirmed_at = NOW() WHERE id = ?`,
        [id]
      );

      await conn.query(
        `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
         VALUES (?, ?, ?, ?, ?)`,
        [
          request.id,
          request.status,
          request.status,
          req.user.id,
          'Pickup date and time slot confirmed by user.',
        ]
      );

      const [recRows] = await conn.query('SELECT user_id FROM recycler_profiles WHERE id = ?', [
        schedule.recycler_id,
      ]);
      if (recRows.length > 0) {
        await createNotification(
          {
            userId: recRows[0].user_id,
            title: 'Pickup Slot Confirmed',
            message: `User confirmed pickup for ${request.request_code} on ${schedule.proposed_date} (${schedule.proposed_time_slot}).`,
            type: 'SUCCESS',
            relatedRequestId: request.id,
          },
          conn
        );
      }
    } else {
      const nextScheduleStatus = data.schedule_status || schedule.schedule_status;
      const confirmedAtSql = nextScheduleStatus === 'CONFIRMED' ? 'COALESCE(confirmed_at, NOW())' : 'confirmed_at';
      const collectedAtSql = nextScheduleStatus === 'COLLECTED' ? 'COALESCE(collected_at, NOW())' : 'collected_at';

      await conn.query(
        `UPDATE pickup_schedules
         SET proposed_date = ?, proposed_time_slot = ?, collector_name = ?, collector_phone = ?,
             vehicle_number = ?, schedule_status = ?, notes = ?,
             confirmed_at = ${confirmedAtSql}, collected_at = ${collectedAtSql}
         WHERE id = ?`,
        [
          data.proposed_date || schedule.proposed_date,
          data.proposed_time_slot || schedule.proposed_time_slot,
          data.collector_name !== undefined ? data.collector_name || null : schedule.collector_name,
          data.collector_phone !== undefined ? data.collector_phone || null : schedule.collector_phone,
          data.vehicle_number !== undefined ? data.vehicle_number || null : schedule.vehicle_number,
          nextScheduleStatus,
          data.notes !== undefined ? data.notes || null : schedule.notes,
          id,
        ]
      );

      if (nextScheduleStatus === 'COLLECTED' && request.status !== 'COLLECTED') {
        assertValidTransition(request.status, 'COLLECTED');
        await conn.query('UPDATE ewaste_requests SET status = "COLLECTED" WHERE id = ?', [request.id]);
        await conn.query(
          `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
           VALUES (?, ?, 'COLLECTED', ?, ?)`,
          [
            request.id,
            request.status,
            req.user.id,
            data.notes || 'E-waste collected from pickup location.',
          ]
        );
        await createNotification(
          {
            userId: request.user_id,
            title: 'E-Waste Collected',
            message: `Your e-waste for ${request.request_code} has been collected and is headed for processing.`,
            type: 'SUCCESS',
            relatedRequestId: request.id,
          },
          conn
        );
      } else if (nextScheduleStatus === 'CONFIRMED' || nextScheduleStatus === 'RESCHEDULED' || nextScheduleStatus === 'IN_TRANSIT') {
        await conn.query(
          `INSERT INTO request_history (request_id, previous_status, new_status, updated_by, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [
            request.id,
            request.status,
            request.status,
            req.user.id,
            `Pickup schedule updated to ${nextScheduleStatus} (${data.proposed_date || schedule.proposed_date}, ${data.proposed_time_slot || schedule.proposed_time_slot}).`,
          ]
        );
        await createNotification(
          {
            userId: request.user_id,
            title: `Pickup Schedule ${nextScheduleStatus}`,
            message: `Pickup for ${request.request_code} is ${nextScheduleStatus.toLowerCase()} for ${data.proposed_date || schedule.proposed_date} (${data.proposed_time_slot || schedule.proposed_time_slot}).`,
            type: 'INFO',
            relatedRequestId: request.id,
          },
          conn
        );
      }
    }

    const [updatedRows] = await conn.query('SELECT * FROM pickup_schedules WHERE id = ?', [id]);
    return updatedRows[0];
  });

  res.json({
    success: true,
    message: 'Pickup schedule updated successfully.',
    schedule: updated,
  });
});

module.exports = {
  createPickupSchema,
  updatePickupSchema,
  createPickupSchedule,
  listPickupSchedules,
  updatePickupSchedule,
};
