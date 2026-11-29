import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function Navbar({ user, onLogout, onGoHome, onOpenTicket }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore background notification errors
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, []);

  const handleMarkRead = async (n) => {
    if (!n.isRead) {
      await api.markNotificationRead(n._id);
      loadNotifications();
    }
    setOpen(false);
    if (n.ticket) {
      onOpenTicket(n.ticket);
    }
  };

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead();
    loadNotifications();
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand" onClick={onGoHome}>
          <span className="brand-dot" />
          <span>DeskLine</span>
        </div>

        <div className="nav-right">
          <button
            type="button"
            className="btn-nav"
            onClick={() => {
              setOpen((prev) => !prev);
              loadNotifications();
            }}
          >
            Alerts {unreadCount > 0 ? `(${unreadCount})` : ''}
          </button>

          {open && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleMarkAll}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '14px', fontSize: '13px', color: '#666' }}>
                  No notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`notif-item ${n.isRead ? '' : 'unread'}`}
                    onClick={() => handleMarkRead(n)}
                  >
                    <div>{n.message}</div>
                    <div className="activity-time">
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <span style={{ fontSize: '13px', color: '#dcdcdc' }}>{user.name}</span>
          <span className={`role-pill ${user.role === 'admin' ? 'admin' : ''}`}>
            {user.role}
          </span>
          <button type="button" className="btn-nav" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
