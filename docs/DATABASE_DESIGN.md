# Database Design

The application uses **MongoDB** with **Mongoose** schemas. Five collections model users, tickets, comments, audit activity logs, and in-app notifications.

## Collections & Relationships

```
User (1) ──────< (N) Ticket
  │                    │
  ├──< (N) Comment >───┤
  ├──< (N) ActivityLog ┤
  └──< (N) Notification┘
```

### 1. `users`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `name` | String | Required, 2–80 chars |
| `email` | String | Required, unique, lowercase |
| `password` | String | Bcrypt-hashed (`select: false`) |
| `role` | String | `'user'` or `'admin'` (default `'user'`) |
| `createdAt`, `updatedAt` | Date | Auto-managed timestamps |

### 2. `tickets`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `title` | String | Required, 3–150 chars |
| `description` | String | Required, 5–3000 chars |
| `category` | String | `general`, `billing`, `technical`, `account`, `feature_request` |
| `priority` | String | `low`, `medium`, `high`, `urgent` |
| `status` | String | `open`, `in_progress`, `resolved`, `closed` |
| `createdBy` | ObjectId | Ref → `User` |
| `resolvedAt` | Date | Set when status transitions to `resolved` |
| `createdAt`, `updatedAt` | Date | Auto-managed timestamps |

**Indexes:**
- `{ createdBy: 1, status: 1 }` — Fast lookup for a user's own tickets.
- `{ status: 1, priority: 1, createdAt: -1 }` — Fast admin filtering and sorting.

### 3. `comments`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `ticket` | ObjectId | Ref → `Ticket` (indexed) |
| `author` | ObjectId | Ref → `User` |
| `message` | String | Required, 1–2000 chars |
| `createdAt`, `updatedAt` | Date | Auto-managed timestamps |

### 4. `activitylogs`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `event` | String | `ticket.created`, `ticket.updated`, `ticket.status_changed`, `ticket.comment_added`, `ticket.resolved` |
| `ticket` | ObjectId | Ref → `Ticket` (indexed) |
| `actor` | ObjectId | Ref → `User` |
| `summary` | String | Human-readable description |
| `metadata` | Mixed | Optional before/after values |
| `createdAt` | Date | Timestamp of event |

### 5. `notifications`
| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `recipient` | ObjectId | Ref → `User` (indexed) |
| `ticket` | ObjectId | Ref → `Ticket` |
| `event` | String | Triggering event name |
| `message` | String | Notification text |
| `isRead` | Boolean | Default `false` |
| `createdAt` | Date | Timestamp |
