const { AppError } = require('./errors');

const REQUEST_STATUSES = [
  'SUBMITTED',
  'ASSIGNED',
  'ACCEPTED',
  'SCHEDULED',
  'COLLECTED',
  'PROCESSING',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

const ALLOWED_TRANSITIONS = {
  SUBMITTED: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['ACCEPTED', 'REJECTED', 'CANCELLED', 'ASSIGNED'],
  ACCEPTED: ['SCHEDULED', 'REJECTED', 'CANCELLED', 'ASSIGNED'],
  SCHEDULED: ['COLLECTED', 'SCHEDULED', 'CANCELLED', 'ASSIGNED'],
  COLLECTED: ['PROCESSING', 'COMPLETED'],
  PROCESSING: ['COMPLETED'],
  REJECTED: ['ASSIGNED'],
  COMPLETED: [],
  CANCELLED: [],
};

/**
 * Validates that a lifecycle transition is permitted.
 * Throws AppError(400) when invalid.
 */
function assertValidTransition(currentStatus, nextStatus) {
  if (!REQUEST_STATUSES.includes(nextStatus)) {
    throw new AppError(`Invalid target status: ${nextStatus}`, 400);
  }
  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed transitions: ${
        allowed.length ? allowed.join(', ') : 'none (terminal state)'
      }.`,
      400
    );
  }
}

module.exports = {
  REQUEST_STATUSES,
  ALLOWED_TRANSITIONS,
  assertValidTransition,
};
