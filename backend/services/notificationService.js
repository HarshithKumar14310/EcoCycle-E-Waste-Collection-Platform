const { pool } = require('../config/db');

async function createNotification(
  { userId, title, message, type = 'INFO', relatedRequestId = null },
  connection = null
) {
  const executor = connection || pool;
  await executor.query(
    `INSERT INTO notifications (user_id, title, message, type, related_request_id)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, title, message, type, relatedRequestId]
  );
}

module.exports = { createNotification };
