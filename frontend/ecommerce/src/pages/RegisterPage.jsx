import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InlineMessage } from '../components/StateMessage';
import { useAuth } from '../context/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card auth-card" style={{ maxWidth: '520px' }}>
      <h1 style={{ marginTop: 0, marginBottom: '0.35rem' }}>Create Account</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        Register as a customer to start shopping.
      </p>

      <InlineMessage type="error" message={error} />

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="reg-name">Full Name</label>
          <input
            id="reg-name"
            name="fullName"
            type="text"
            className="input"
            required
            value={form.fullName}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="reg-email">Email Address</label>
          <input
            id="reg-email"
            name="email"
            type="email"
            className="input"
            required
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              name="password"
              type="password"
              className="input"
              required
              minLength={6}
              value={form.password}
              onChange={handleChange}
            />
          </div>

          <div className="field">
            <label htmlFor="reg-confirm">Confirm Password</label>
            <input
              id="reg-confirm"
              name="confirmPassword"
              type="password"
              className="input"
              required
              value={form.confirmPassword}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="reg-phone">Phone (Optional)</label>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            className="input"
            value={form.phone}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="reg-address">Default Shipping Address (Optional)</label>
          <input
            id="reg-address"
            name="address"
            type="text"
            className="input"
            value={form.address}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p className="muted" style={{ marginBottom: 0, marginTop: '1.25rem', fontSize: '0.9rem' }}>
        Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Log in</Link>
      </p>
    </div>
  );
}
