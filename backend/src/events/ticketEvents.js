const EventEmitter = require('events');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ROLES, TICKET_EVENTS } = require('../constants/ticketConstants');

class TicketEventBus extends EventEmitter {}
const ticketEventBus = new TicketEventBus();

/**
 * Helper to record an ActivityLog entry safely.
 */
async function logActivity({ event, ticketId, actorId, summary, metadata = {} }) {
  try {
    await ActivityLog.create({
      event,
      ticket: ticketId,
      actor: actorId,
      summary,
      metadata,
    });
  } catch (err) {
    console.error(`[EventBus] Failed to log activity for ${event}:`, err.message);
  }
}

/**
 * Helper to create a Notification safely.
 */
async function createNotification({ recipientId, ticketId, event, message }) {
  try {
    await Notification.create({
      recipient: recipientId,
      ticket: ticketId,
      event,
      message,
    });
  } catch (err) {
    console.error(`[EventBus] Failed to create notification for ${event}:`, err.message);
  }
}

// 1. Ticket Created -> Log + notify all admins
ticketEventBus.on(TICKET_EVENTS.TICKET_CREATED, async ({ ticket, actor }) => {
  await logActivity({
    event: TICKET_EVENTS.TICKET_CREATED,
    ticketId: ticket._id,
    actorId: actor._id,
    summary: `${actor.name} created ticket "${ticket.title}"`,
    metadata: { priority: ticket.priority, category: ticket.category },
  });

  try {
    const admins = await User.find({ role: ROLES.ADMIN }).select('_id');
    await Promise.all(
      admins
        .filter((admin) => String(admin._id) !== String(actor._id))
        .map((admin) =>
          createNotification({
            recipientId: admin._id,
            ticketId: ticket._id,
            event: TICKET_EVENTS.TICKET_CREATED,
            message: `New ${ticket.priority} priority ticket "${ticket.title}" submitted by ${actor.name}`,
          })
        )
    );
  } catch (err) {
    console.error('[EventBus] Admin notification error:', err.message);
  }
});

// 2. Ticket Updated -> Log
ticketEventBus.on(TICKET_EVENTS.TICKET_UPDATED, async ({ ticket, actor, changes }) => {
  await logActivity({
    event: TICKET_EVENTS.TICKET_UPDATED,
    ticketId: ticket._id,
    actorId: actor._id,
    summary: `${actor.name} updated ticket details`,
    metadata: { changes },
  });
});

// 3. Status Changed -> Log + notify ticket owner if changed by someone else
ticketEventBus.on(
  TICKET_EVENTS.STATUS_CHANGED,
  async ({ ticket, actor, previousStatus, newStatus }) => {
    await logActivity({
      event: TICKET_EVENTS.STATUS_CHANGED,
      ticketId: ticket._id,
      actorId: actor._id,
      summary: `${actor.name} changed status from "${previousStatus}" to "${newStatus}"`,
      metadata: { previousStatus, newStatus },
    });

    if (String(ticket.createdBy) !== String(actor._id)) {
      await createNotification({
        recipientId: ticket.createdBy,
        ticketId: ticket._id,
        event: TICKET_EVENTS.STATUS_CHANGED,
        message: `Your ticket "${ticket.title}" status changed to ${newStatus.replace('_', ' ')}`,
      });
    }
  }
);

// 4. Comment Added -> Log + notify the other party
ticketEventBus.on(TICKET_EVENTS.COMMENT_ADDED, async ({ ticket, actor }) => {
  await logActivity({
    event: TICKET_EVENTS.COMMENT_ADDED,
    ticketId: ticket._id,
    actorId: actor._id,
    summary: `${actor.name} added a comment`,
  });

  if (String(ticket.createdBy) !== String(actor._id)) {
    await createNotification({
      recipientId: ticket.createdBy,
      ticketId: ticket._id,
      event: TICKET_EVENTS.COMMENT_ADDED,
      message: `${actor.name} replied to your ticket "${ticket.title}"`,
    });
  }
});

// 5. Ticket Resolved -> Log + notify ticket owner
ticketEventBus.on(TICKET_EVENTS.TICKET_RESOLVED, async ({ ticket, actor }) => {
  await logActivity({
    event: TICKET_EVENTS.TICKET_RESOLVED,
    ticketId: ticket._id,
    actorId: actor._id,
    summary: `${actor.name} marked the ticket as resolved`,
  });

  if (String(ticket.createdBy) !== String(actor._id)) {
    await createNotification({
      recipientId: ticket.createdBy,
      ticketId: ticket._id,
      event: TICKET_EVENTS.TICKET_RESOLVED,
      message: `Good news! Your ticket "${ticket.title}" has been resolved.`,
    });
  }
});

module.exports = ticketEventBus;
