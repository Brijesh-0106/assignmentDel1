const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
};

const TICKET_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

const TICKET_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
};

const TICKET_CATEGORY = {
  GENERAL: 'general',
  BILLING: 'billing',
  TECHNICAL: 'technical',
  ACCOUNT: 'account',
  FEATURE_REQUEST: 'feature_request',
};

const TICKET_EVENTS = {
  TICKET_CREATED: 'ticket.created',
  TICKET_UPDATED: 'ticket.updated',
  STATUS_CHANGED: 'ticket.status_changed',
  COMMENT_ADDED: 'ticket.comment_added',
  TICKET_RESOLVED: 'ticket.resolved',
};

module.exports = {
  ROLES,
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_CATEGORY,
  TICKET_EVENTS,
};
