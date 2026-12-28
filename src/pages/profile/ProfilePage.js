import React from 'react';
import './ProfilePage.css';

export default function ProfilePage({ user, reservations = [], rooms = [], onNavigate, onLogout }) {
  if (!user) {
    return (
      <section className="ag-container">
        <div className="ag-section-title">
          <span className="ag-eyebrow">Account</span>
          <h2>Please Sign In</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Apna profile aur dashboard dekhne ke liye login karein.
          </p>
          <button className="btn-primary" onClick={() => onNavigate('auth')}>
            Go to Login
          </button>
        </div>
      </section>
    );
  }

  const userBookings = reservations.filter(
    (r) =>
      r.email?.toLowerCase() === user.email?.toLowerCase() ||
      r.guestName?.toLowerCase() === user.name?.toLowerCase()
  );

  const availableRoomsCount = rooms.filter((r) => r.status === 'Available').length;
  const initials = (user.name || 'AG')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Member Dashboard</span>
        <h2>Welcome, {user.name}</h2>
      </div>

      <div className="profile-grid">
        <div className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">{initials}</div>
            <div>
              <h3 style={{ margin: 0, color: 'var(--forest)', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.6rem' }}>
                {user.name}
              </h3>
              <span className="profile-role-badge">
                {user.role === 'admin' ? 'Resort Administrator' : 'Registered Guest'}
              </span>
            </div>
          </div>

          <div className="profile-details">
            <div>
              <span className="profile-label">Email</span>
              <strong>{user.email}</strong>
            </div>
            <div>
              <span className="profile-label">Phone</span>
              <strong>{user.phone || 'Not provided'}</strong>
            </div>
            <div>
              <span className="profile-label">Account Role</span>
              <strong style={{ textTransform: 'capitalize' }}>{user.role}</strong>
            </div>
          </div>

          <div className="profile-actions">
            {user.role === 'admin' && (
              <button className="btn-primary" onClick={() => onNavigate('admin')}>
                Open Admin Dashboard
              </button>
            )}
            <button className="btn-primary" onClick={() => onNavigate('booking')}>
              Book a Stay
            </button>
            <button className="btn-outline" onClick={() => onNavigate('folio')}>
              View Guest Folio
            </button>
            <button className="btn-logout" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>

        <div className="profile-card">
          <h3 style={{ marginTop: 0, color: 'var(--forest)', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.45rem' }}>
            Live Stay Overview
          </h3>
          <div className="profile-stats">
            <div className="profile-stat-box">
              <span>Your Bookings</span>
              <strong>{userBookings.length}</strong>
            </div>
            <div className="profile-stat-box">
              <span>Total Resort Bookings</span>
              <strong>{reservations.length}</strong>
            </div>
            <div className="profile-stat-box">
              <span>Available Suites</span>
              <strong>{availableRoomsCount}</strong>
            </div>
          </div>

          <div style={{ marginTop: '1.25rem' }}>
            <h4 style={{ marginBottom: '0.6rem', color: 'var(--forest)' }}>Recent Bookings</h4>
            {userBookings.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Abhi aapke email ({user.email}) par koi booking nahi hai.
              </p>
            ) : (
              <div className="profile-bookings-list">
                {userBookings.slice(0, 4).map((b) => (
                  <div key={b.id} className="profile-booking-item">
                    <div>
                      <strong>{b.id}</strong> — Room #{b.roomNumber} ({b.roomName})
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {b.checkIn} → {b.checkOut} ({b.nights} nights)
                      </div>
                    </div>
                    <span className="profile-role-badge" style={{ textTransform: 'capitalize' }}>
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
