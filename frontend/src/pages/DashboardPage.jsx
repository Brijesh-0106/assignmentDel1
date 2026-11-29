import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import TicketModal from '../components/TicketModal';

export default function DashboardPage({ user, onOpenTicket }) {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ total: 0, byStatus: {} });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    priority: '',
    page: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalTicket, setModalTicket] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ticketRes, statsRes] = await Promise.all([
        api.getTickets(filters),
        api.getStats(),
      ]);
      setTickets(ticketRes.tickets);
      setPagination(ticketRes.pagination);
      setStats(statsRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleCreate = async (payload) => {
    await api.createTicket(payload);
    fetchDashboard();
  };

  const handleEdit = async (payload) => {
    await api.updateTicket(modalTicket._id, payload);
    setModalTicket(null);
    fetchDashboard();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this ticket?')) return;
    try {
      await api.deleteTicket(id);
      fetchDashboard();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="container">
      <div style={{ marginBottom: '18px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>
          {user.role === 'admin' ? 'All Support Tickets' : 'My Support Tickets'}
        </h1>
        <p style={{ fontSize: '13px', color: '#555' }}>
          {user.role === 'admin'
            ? 'Review, prioritize, and resolve incoming user requests.'
            : 'Raise new issues, track progress, and reply to support.'}
        </p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card accent">
          <div className="stat-label">Total Tickets</div>
          <div className="stat-value">{stats.total || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open</div>
          <div className="stat-value">{stats.byStatus?.open || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.byStatus?.in_progress || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Resolved</div>
          <div className="stat-value">{stats.byStatus?.resolved || 0}</div>
        </div>
      </div>

      {/* Filters & Create */}
      <div className="toolbar">
        <div className="filters">
          <input
            className="input"
            placeholder="Search tickets..."
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
            }
          />

          <select
            className="select"
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
            }
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            className="select"
            value={filters.priority}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, priority: e.target.value, page: 1 }))
            }
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreate(true)}
        >
          + New Ticket
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* Ticket List */}
      {loading ? (
        <div className="card-subtle">Loading tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="card-subtle" style={{ textAlign: 'center', padding: '36px' }}>
          <p style={{ color: '#555', marginBottom: '10px' }}>No tickets match your filters.</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowCreate(true)}
          >
            Create your first ticket
          </button>
        </div>
      ) : (
        <div className="ticket-list">
          {tickets.map((ticket) => {
            const canEditOrDelete =
              user.role === 'admin' || ticket.status === 'open';

            return (
              <div key={ticket._id} className="ticket-row">
                <div className="ticket-main">
                  <div
                    className="ticket-title"
                    onClick={() => onOpenTicket(ticket._id)}
                  >
                    {ticket.title}
                  </div>
                  <div className="ticket-desc">{ticket.description}</div>
                  <div className="ticket-meta">
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                    <span>Category: {ticket.category.replace('_', ' ')}</span>
                    {user.role === 'admin' && ticket.createdBy && (
                      <span>By: {ticket.createdBy.name}</span>
                    )}
                    <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="ticket-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onOpenTicket(ticket._id)}
                  >
                    View
                  </button>
                  {canEditOrDelete && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setModalTicket(ticket)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(ticket._id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-sm"
            disabled={pagination.page <= 1}
            onClick={() =>
              setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
            }
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() =>
              setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
            }
          >
            Next
          </button>
        </div>
      )}

      {showCreate && (
        <TicketModal
          onClose={() => setShowCreate(false)}
          onSave={handleCreate}
        />
      )}

      {modalTicket && (
        <TicketModal
          initialTicket={modalTicket}
          onClose={() => setModalTicket(null)}
          onSave={handleEdit}
        />
      )}
    </div>
  );
}
