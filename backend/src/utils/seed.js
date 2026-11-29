require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { ROLES, TICKET_STATUS, TICKET_PRIORITY, TICKET_CATEGORY, TICKET_EVENTS } = require('../constants/ticketConstants');

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Ticket.deleteMany({}),
    Comment.deleteMany({}),
    ActivityLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Alex Admin',
    email: 'admin@gmail.com',
    password: 'password123',
    role: ROLES.ADMIN,
  });

  const user = await User.create({
    name: 'Sam User',
    email: 'user@helpdesk.local',
    password: 'password123',
    role: ROLES.USER,
  });

  const tickets = await Ticket.create([
    {
      title: 'Cannot download monthly invoice PDF',
      description: 'Clicking the download button on Billing > October returns a 500 error.',
      category: TICKET_CATEGORY.BILLING,
      priority: TICKET_PRIORITY.HIGH,
      status: TICKET_STATUS.OPEN,
      createdBy: user._id,
    },
    {
      title: 'Two-factor authentication code delayed',
      description: 'SMS verification codes are arriving after 5 minutes, causing login timeouts.',
      category: TICKET_CATEGORY.ACCOUNT,
      priority: TICKET_PRIORITY.URGENT,
      status: TICKET_STATUS.IN_PROGRESS,
      createdBy: user._id,
    },
    {
      title: 'Export tickets to CSV',
      description: 'Would be helpful to export filtered tickets to CSV for weekly reports.',
      category: TICKET_CATEGORY.FEATURE_REQUEST,
      priority: TICKET_PRIORITY.LOW,
      status: TICKET_STATUS.RESOLVED,
      createdBy: user._id,
      resolvedAt: new Date(),
    },
  ]);

  await Comment.create({
    ticket: tickets[1]._id,
    author: admin._id,
    message: 'We are investigating SMS gateway latency with our provider right now.',
  });

  await ActivityLog.create([
    {
      event: TICKET_EVENTS.TICKET_CREATED,
      ticket: tickets[0]._id,
      actor: user._id,
      summary: `${user.name} created ticket "${tickets[0].title}"`,
    },
    {
      event: TICKET_EVENTS.STATUS_CHANGED,
      ticket: tickets[1]._id,
      actor: admin._id,
      summary: `${admin.name} changed status from "open" to "in_progress"`,
    },
  ]);

  console.log('Database seeded successfully!');
  console.log('Admin -> admin@helpdesk.local / password123');
  console.log('User  -> user@helpdesk.local / password123');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
