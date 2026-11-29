const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key';

const app = require('../src/app');
const User = require('../src/models/User');
const { ROLES } = require('../src/constants/ticketConstants');

let mongoServer;
let userToken;
let otherUserToken;
let adminToken;
let createdTicketId;

describe('Support Ticket Management API', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    // Create an admin directly in DB
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: ROLES.ADMIN,
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'password123' });
    adminToken = adminLogin.body.token;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('registers and logs in a standard user with JWT', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@test.com',
      password: 'password123',
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.equal(reg.body.user.role, 'user');
    userToken = reg.body.token;

    const reg2 = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@test.com',
      password: 'password123',
    });
    otherUserToken = reg2.body.token;
  });

  it('creates a ticket and triggers TICKET_CREATED event', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        title: 'Login button broken on Safari',
        description: 'Clicking sign in does nothing on Safari 17.',
        category: 'technical',
        priority: 'high',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.ticket.status, 'open');
    createdTicketId = res.body.ticket._id;

    // Allow async event listener to persist ActivityLog & Notification
    await new Promise((r) => setTimeout(r, 100));

    const detail = await request(app)
      .get(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(detail.status, 200);
    assert.ok(detail.body.activities.length >= 1);
  });

  it('blocks another user from viewing or editing someone else’s ticket', async () => {
    const res = await request(app)
      .get(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(res.status, 403);
  });

  it('blocks a standard user from changing ticket status', async () => {
    const res = await request(app)
      .patch(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'resolved' });
    assert.equal(res.status, 403);
  });

  it('allows admin to filter tickets, update status to resolved, and add comments', async () => {
    const list = await request(app)
      .get('/api/tickets?priority=high&status=open')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.tickets.length, 1);

    const commentRes = await request(app)
      .post(`/api/tickets/${createdTicketId}/comments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ message: 'Looking into this now.' });
    assert.equal(commentRes.status, 201);

    const updateRes = await request(app)
      .patch(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.ticket.status, 'resolved');

    await new Promise((r) => setTimeout(r, 100));

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.unreadCount >= 1);
  });
});
