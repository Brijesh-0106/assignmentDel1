# DeskLine — Support Ticket Management System

A clean, full-stack Mini Helpdesk System built with **Node.js, Express.js, MongoDB (Mongoose), and React**.

## Features

- **JWT Authentication & Role-Based Access Control (`user`, `admin`)**
  - Users can register, log in, create tickets, view/edit/delete their own open tickets, track status, and comment.
  - Admins can view all tickets, filter by status/priority, search, update status & priority, and reply to any ticket.
- **Event-Driven Workflow (`EventEmitter`)**
  - Emits `ticket.created`, `ticket.updated`, `ticket.status_changed`, `ticket.comment_added`, and `ticket.resolved`.
  - Automatically writes audit entries to `ActivityLog` and creates in-app `Notification` records.
- **Dashboard & Bonus Features**
  - Ticket statistics summary, search, status/priority filtering, and pagination.
  - Minimalist Black, White, and Dodger Blue (`#1e90ff`) UI with a subtle grid-line background.
  - Automated API integration tests (`node --test` + `supertest` + `mongodb-memory-server`).
  - Docker & `docker-compose` support, plus Postman collection and Database Design docs.

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── constants/ticketConstants.js
│   │   ├── controllers/
│   │   ├── events/ticketEvents.js
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/seed.js
│   │   └── app.js
│   ├── tests/api.test.js
│   └── server.js
├── frontend/
│   └── src/
│       ├── api/client.js
│       ├── components/
│       └── pages/
├── docs/
│   ├── DATABASE_DESIGN.md
│   └── postman_collection.json
└── docker-compose.yml
```

## Local Setup

### Option 1: Run with Docker (Recommended)

```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000/api`

To seed demo accounts:
```bash
docker compose exec backend npm run seed
```

### Option 2: Run Manually

1. **Start MongoDB** locally on `mongodb://127.0.0.1:27017/support_tickets` (or set `MONGODB_URI` in `backend/.env`).
2. **Backend:**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # already created for local dev
   npm run seed           # creates demo admin & user
   npm run dev
   ```
3. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

### Demo Accounts (from `npm run seed`)
- **Admin:** `admin@helpdesk.local` / `password123`
- **User:** `user@helpdesk.local` / `password123`

## Running Automated Tests

The backend test suite uses an in-memory MongoDB instance, so it runs without an external database:

```bash
cd backend
npm test
```

## API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Log in & receive JWT |
| `GET` | `/api/auth/me` | Auth | Current user profile |
| `GET` | `/api/tickets` | Auth | List tickets (scoped by role, supports `status`, `priority`, `search`, `page`, `limit`) |
| `GET` | `/api/tickets/stats` | Auth | Ticket counts by status and priority |
| `POST` | `/api/tickets` | Auth | Create a new ticket |
| `GET` | `/api/tickets/:id` | Owner / Admin | Ticket details, comments, and activity log |
| `PATCH` | `/api/tickets/:id` | Owner (open) / Admin | Update ticket details or status/priority |
| `DELETE` | `/api/tickets/:id` | Owner (open) / Admin | Delete ticket |
| `POST` | `/api/tickets/:id/comments` | Owner / Admin | Add a comment |
| `GET` | `/api/notifications` | Auth | List recent notifications |
| `PATCH` | `/api/notifications/:id/read` | Auth | Mark one notification read |
| `PATCH` | `/api/notifications/read-all` | Auth | Mark all notifications read |

See [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) and [docs/postman_collection.json](docs/postman_collection.json) for schema details and Postman requests.
