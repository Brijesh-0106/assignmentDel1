import { useState } from 'react';
import { api, setToken } from '../api/client';

export default function LoginPage({ onAuth }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isRegister
        ? await api.register({ name, email, password })
        : await api.login({ email, password });

      setToken(data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    setIsRegister(false);
    setError('');
    if (role === 'admin') {
      setEmail('admin@gmail.com');
      setPassword('password123');
    } else {
      setEmail('user@helpdesk.local');
      setPassword('password123');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <h1>
            <span className="brand-dot" />
            DeskLine Helpdesk
          </h1>
          <p>
            {isRegister
              ? 'Create a user account to submit and track tickets.'
              : 'Sign in to manage your support tickets.'}
          </p>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                className="input"
                type="text"
                required
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              className="input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              className="input"
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '4px' }}
            disabled={loading}
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '13px' }}>
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <a
            href="#toggle"
            onClick={(e) => {
              e.preventDefault();
              setIsRegister((prev) => !prev);
              setError('');
            }}
          >
            {isRegister ? 'Sign in' : 'Register'}
          </a>
        </div>

        <div className="demo-box">
          <p>Quick-fill seeded accounts (after running seed):</p>
          <div className="demo-actions">
            <button type="button" className="btn btn-sm" onClick={() => fillDemo('user')}>
              Demo User
            </button>
            <button type="button" className="btn btn-sm btn-dark" onClick={() => fillDemo('admin')}>
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
