const VALID_PROJECT_STATUSES = ['planning', 'active', 'on-hold', 'completed'];
const VALID_TASK_STATUSES = ['todo', 'in-progress', 'in-review', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const VALID_USER_ROLES = ['admin', 'manager', 'member', 'viewer'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validEnum(value, allowed, fieldName) {
  if (value !== undefined && value !== null && !allowed.includes(value)) {
    return `${fieldName} must be one of: ${allowed.join(', ')}`;
  }
  return null;
}

function validRating(value, fieldName) {
  if (value !== undefined && value !== null) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return `${fieldName} must be an integer between 1 and 5`;
    }
  }
  return null;
}

function validEmail(value) {
  if (value !== undefined && value !== null && value !== '' && !EMAIL_RE.test(value)) {
    return 'Invalid email format';
  }
  return null;
}

function validNonNegative(value, fieldName) {
  if (value !== undefined && value !== null && Number(value) < 0) {
    return `${fieldName} must be >= 0`;
  }
  return null;
}

/** Returns first validation error message or null. */
function validateProjectFields({ status, budget, progress }) {
  return (
    validEnum(status, VALID_PROJECT_STATUSES, 'status') ||
    validNonNegative(budget, 'budget') ||
    validNonNegative(progress, 'progress') ||
    null
  );
}

function validateTaskFields({ status, priority, estimatedHours, loggedHours }) {
  return (
    validEnum(status, VALID_TASK_STATUSES, 'status') ||
    validEnum(priority, VALID_PRIORITIES, 'priority') ||
    validNonNegative(estimatedHours, 'estimatedHours') ||
    validNonNegative(loggedHours, 'loggedHours') ||
    null
  );
}

function validateEvaluationFields({ quality, timeliness, collaboration, communication, initiative }) {
  return (
    validRating(quality, 'quality') ||
    validRating(timeliness, 'timeliness') ||
    validRating(collaboration, 'collaboration') ||
    validRating(communication, 'communication') ||
    validRating(initiative, 'initiative') ||
    null
  );
}

function validateTeamMemberFields({ email, maxHoursPerWeek }) {
  return (
    validEmail(email) ||
    validNonNegative(maxHoursPerWeek, 'maxHoursPerWeek') ||
    null
  );
}

function validateUserFields({ email, role }) {
  return (
    validEmail(email) ||
    validEnum(role, VALID_USER_ROLES, 'role') ||
    null
  );
}

export {
  validateProjectFields,
  validateTaskFields,
  validateEvaluationFields,
  validateTeamMemberFields,
  validateUserFields,
  VALID_PROJECT_STATUSES,
  VALID_TASK_STATUSES,
  VALID_PRIORITIES,
  VALID_USER_ROLES,
};
