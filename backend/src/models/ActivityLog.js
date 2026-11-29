const mongoose = require('mongoose');
const { TICKET_EVENTS } = require('../constants/ticketConstants');

const activityLogSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      enum: Object.values(TICKET_EVENTS),
      required: true,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
