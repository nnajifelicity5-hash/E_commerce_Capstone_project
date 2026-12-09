import { useState } from 'react';
import { InlineMessage } from '../components/StateMessage';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
      });
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card auth-card" style={{ maxWidth: '560px' }}>
      <h1 style={{ marginTop: 0, marginBottom: '0.25rem' }}>My Profile</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
        Account role: <strong style={{ textTransform: 'capitalize' }}>{user?.role}</strong> &middot; {user?.email}
      </p>

      <form className="form-stack" onSubmit={handleSubmit}>
        <InlineMessage type="error" message={error} />
        <div className="field">
          <label htmlFor="profile-name">Full Name</label>
          <input
            id="profile-name"
            type="text"
            className="input"
            required
            value={form.fullName}
            onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="profile-phone">Phone Number</label>
          <input
            id="profile-phone"
            type="tel"
            className="input"
            value={form.phone}
            onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
          />
        </div>

        <div className="field">
          <label htmlFor="profile-address">Default Shipping Address</label>
          <textarea
            id="profile-address"
            className="textarea"
            value={form.address}
            onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving Changes...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
