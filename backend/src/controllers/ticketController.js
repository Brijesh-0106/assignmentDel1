const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ticketEventBus = require('../events/ticketEvents');
const { ROLES, TICKET_STATUS, TICKET_EVENTS } = require('../constants/ticketConstants');

/**
 * Helper to check if current user can access a ticket.
 */
const canAccessTicket = (ticket, user) => {
  if (user.role === ROLES.ADMIN) return true;
  const ownerId = ticket.createdBy._id ? ticket.createdBy._id : ticket.createdBy;
  return String(ownerId) === String(user._id);
};

/**
 * POST /api/tickets
 */
const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority,
      createdBy: req.user._id,
    });

    await ticket.populate('createdBy', 'name email role');

    ticketEventBus.emit(TICKET_EVENTS.TICKET_CREATED, {
      ticket,
      actor: req.user,
    });

    res.status(201).json({ ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tickets
 * Users see their own tickets; Admins see all tickets.
 * Supports status, priority, category, search, sort, page, limit.
 */
const getTickets = async (req, res, next) => {
  try {
    const {
      status,
      priority,
      category,
      search,
      sort = '-createdAt',
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    if (req.user.role !== ROLES.ADMIN) {
      filter.createdBy = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate('createdBy', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      Ticket.countDocuments(filter),
    ]);

    res.json({
      tickets,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tickets/stats
 * Dashboard summary counts (scoped to user or all for admin).
 */
const getTicketStats = async (req, res, next) => {
  try {
    const match = req.user.role === ROLES.ADMIN ? {} : { createdBy: req.user._id };

    const [byStatus, byPriority, total] = await Promise.all([
      Ticket.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: match },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments(match),
    ]);

    const formatCounts = (arr) =>
      arr.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {});

    res.json({
      total,
      byStatus: formatCounts(byStatus),
      byPriority: formatCounts(byPriority),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tickets/:id
 * Returns ticket details, comments, and activity log.
 */
const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate(
      'createdBy',
      'name email role'
    );
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }

    const [comments, activities] = await Promise.all([
      Comment.find({ ticket: ticket._id })
        .populate('author', 'name email role')
        .sort('createdAt'),
      ActivityLog.find({ ticket: ticket._id })
        .populate('actor', 'name role')
        .sort('-createdAt'),
    ]);

    res.json({ ticket, comments, activities });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tickets/:id
 * Users can edit title/description/category of their own open tickets.
 * Admins can update status, priority, and details on any ticket.
 */
const updateTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }

    const isAdmin = req.user.role === ROLES.ADMIN;

    // Non-admins can only edit their ticket while it is still open
    if (!isAdmin && ticket.status !== TICKET_STATUS.OPEN) {
      return res.status(400).json({
        message: 'Only open tickets can be edited by the submitter',
      });
    }

    // Non-admins cannot change ticket status
    if (!isAdmin && req.body.status !== undefined) {
      return res.status(403).json({
        message: 'Only administrators can change ticket status',
      });
    }

    const previousStatus = ticket.status;
    const changes = {};

    const allowedFields = isAdmin
      ? ['title', 'description', 'category', 'priority', 'status']
      : ['title', 'description', 'category', 'priority'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined && req.body[field] !== ticket[field]) {
        changes[field] = { from: ticket[field], to: req.body[field] };
        ticket[field] = req.body[field];
      }
    }

    if (
      changes.status &&
      ticket.status === TICKET_STATUS.RESOLVED &&
      !ticket.resolvedAt
    ) {
      ticket.resolvedAt = new Date();
    }

    await ticket.save();
    await ticket.populate('createdBy', 'name email role');

    // Emit appropriate events
    if (changes.status) {
      ticketEventBus.emit(TICKET_EVENTS.STATUS_CHANGED, {
        ticket,
        actor: req.user,
        previousStatus,
        newStatus: ticket.status,
      });

      if (ticket.status === TICKET_STATUS.RESOLVED) {
        ticketEventBus.emit(TICKET_EVENTS.TICKET_RESOLVED, {
          ticket,
          actor: req.user,
        });
      }
    }

    const nonStatusChanges = { ...changes };
    delete nonStatusChanges.status;
    if (Object.keys(nonStatusChanges).length > 0) {
      ticketEventBus.emit(TICKET_EVENTS.TICKET_UPDATED, {
        ticket,
        actor: req.user,
        changes: nonStatusChanges,
      });
    }

    res.json({ ticket });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tickets/:id
 * Users can delete their own open tickets; Admins can delete any ticket.
 */
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }

    if (req.user.role !== ROLES.ADMIN && ticket.status !== TICKET_STATUS.OPEN) {
      return res.status(400).json({
        message: 'You can only delete tickets that are still open',
      });
    }

    await Promise.all([
      Comment.deleteMany({ ticket: ticket._id }),
      ActivityLog.deleteMany({ ticket: ticket._id }),
      ticket.deleteOne(),
    ]);

    res.json({ message: 'Ticket deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tickets/:id/comments
 */
const addComment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({ message: 'Forbidden: access denied' });
    }

    const comment = await Comment.create({
      ticket: ticket._id,
      author: req.user._id,
      message: req.body.message,
    });

    await comment.populate('author', 'name email role');

    ticketEventBus.emit(TICKET_EVENTS.COMMENT_ADDED, {
      ticket,
      comment,
      actor: req.user,
    });

    res.status(201).json({ comment });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketStats,
  getTicketById,
  updateTicket,
  deleteTicket,
  addComment,
};
