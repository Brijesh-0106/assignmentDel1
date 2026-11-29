import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function TicketDetailPage({ ticketId, user, onBack }) {
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getTicket(ticketId);
      setTicket(data.ticket);
      setComments(data.comments);
      setActivities(data.activities);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleAdminUpdate = async (field, value) => {
    try {
      await api.updateTicket(ticketId, { [field]: value });
      loadDetail();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await api.addComment(ticketId, message.trim());
      setMessage('');
      loadDetail();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card-subtle">Loading ticket details...</div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="container">
        <div className="alert-error">{error || 'Ticket not found'}</div>
        <button type="button" className="btn" onClick={onBack}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="container">
      <button
        type="button"
        className="btn btn-sm"
        style={{ marginBottom: '16px' }}
        onClick={onBack}
      >
        ← Back to Tickets
      </button>

      <div className="detail-grid">
        {/* Left: Ticket Info & Comments */}
        <div>
          <div className="card" style={{ marginBottom: '18px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
                marginBottom: '12px',
              }}
            >
              <h1 style={{ fontSize: '20px', fontWeight: 700 }}>{ticket.title}</h1>
              <StatusBadge status={ticket.status} />
            </div>

            <div className="ticket-meta" style={{ marginBottom: '14px' }}>
              <PriorityBadge priority={ticket.priority} />
              <span>Category: {ticket.category.replace('_', ' ')}</span>
              <span>Submitted by: {ticket.createdBy?.name || 'Unknown'}</span>
              <span>{new Date(ticket.createdAt).toLocaleString()}</span>
            </div>

            <p style={{ whiteSpace: 'pre-wrap', fontSize: '14px', color: '#222' }}>
              {ticket.description}
            </p>

            {user.role === 'admin' && (
              <div
                style={{
                  marginTop: '18px',
                  paddingTop: '14px',
                  borderTop: '1px solid #e5e5e5',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <strong style={{ fontSize: '13px' }}>Admin Controls:</strong>
                <label style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Status
                  <select
                    className="select"
                    style={{ width: 'auto' }}
                    value={ticket.status}
                    onChange={(e) => handleAdminUpdate('status', e.target.value)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>

                <label style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Priority
                  <select
                    className="select"
                    style={{ width: 'auto' }}
                    value={ticket.priority}
                    onChange={(e) => handleAdminUpdate('priority', e.target.value)}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="card-subtle">
            <h2 style={{ fontSize: '16px', marginBottom: '12px' }}>
              Comments ({comments.length})
            </h2>

            {comments.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#666', marginBottom: '14px' }}>
                No comments yet. Start the conversation below.
              </p>
            ) : (
              comments.map((c) => (
                <div key={c._id} className="comment-item">
                  <div className="comment-header">
                    <span>
                      <strong>{c.author?.name || 'User'}</strong>{' '}
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: c.author?.role === 'admin' ? '#1e90ff' : '#555',
                          textTransform: 'uppercase',
                        }}
                      >
                        ({c.author?.role})
                      </span>
                    </span>
                    <span style={{ color: '#666' }}>
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                    {c.message}
                  </div>
                </div>
              ))
            )}

            <form onSubmit={handleAddComment} style={{ marginTop: '14px' }}>
              <div className="form-group">
                <label>Add a reply</label>
                <textarea
                  className="textarea"
                  placeholder="Write your message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Posting...' : 'Post Reply'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Event Activity Log */}
        <div className="card-subtle">
          <h2 style={{ fontSize: '15px', marginBottom: '10px' }}>Activity Log</h2>
          {activities.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#666' }}>No activity recorded.</p>
          ) : (
            activities.map((a) => (
              <div key={a._id} className="activity-item">
                <div>{a.summary}</div>
                <div className="activity-time">
                  {new Date(a.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
