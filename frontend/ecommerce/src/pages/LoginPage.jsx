import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { InlineMessage } from '../components/StateMessage';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (user.role === 'admin' && redirectTo === '/') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="card auth-card">
      <h1 style={{ marginTop: 0, marginBottom: '0.35rem' }}>Welcome Back</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        Sign in to manage your shopping cart and orders.
      </p>

      <InlineMessage type="error" message={error} />

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            className="input"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            className="input"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Signing In...' : 'Log In'}
        </button>
      </form>

      <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
        <p className="muted" style={{ fontSize: '0.84rem', marginTop: 0, marginBottom: '0.5rem' }}>
          Quick-fill seeded demo credentials:
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fillDemo('customer@shop.local', 'Customer123!')}
          >
            Demo Customer
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fillDemo('admin@shop.local', 'Admin123!')}
          >
            Demo Admin
          </button>
        </div>
      </div>

      <p className="muted" style={{ marginBottom: 0, marginTop: '1.25rem', fontSize: '0.9rem' }}>
        New to Oderra&apos;sCraft? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>Create an account</Link>
      </p>
    </div>
  );
}
