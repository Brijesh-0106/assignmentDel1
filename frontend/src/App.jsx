import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api/client';
import Navbar from './components/Navbar';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import TicketDetailPage from './pages/TicketDetailPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    api
      .getMe()
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setSelectedTicketId(null);
  };

  if (checkingAuth) {
    return (
      <div className="auth-wrapper">
        <div className="card-subtle">Loading DeskLine...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onAuth={(u) => setUser(u)} />;
  }

  return (
    <>
      <Navbar
        user={user}
        onLogout={handleLogout}
        onGoHome={() => setSelectedTicketId(null)}
        onOpenTicket={(id) => setSelectedTicketId(id)}
      />
      {selectedTicketId ? (
        <TicketDetailPage
          ticketId={selectedTicketId}
          user={user}
          onBack={() => setSelectedTicketId(null)}
        />
      ) : (
        <DashboardPage
          user={user}
          onOpenTicket={(id) => setSelectedTicketId(id)}
        />
      )}
    </>
  );
}
