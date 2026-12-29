import React, { useState } from 'react';
import './FrontDeskPage.css';

const STATUSES = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];

export default function FrontDeskPage({
  rooms,
  reservations = [],
  onUpdateRoomStatus,
  onTransitionReservation,
}) {
  const [busyRef, setBusyRef] = useState('');
  const [actionError, setActionError] = useState('');

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = rooms.filter((r) => r.status === s).length;
    return acc;
  }, {});

  const arrivals = reservations.filter((r) => r.status === 'confirmed' || r.status === 'pending');
  const inHouse = reservations.filter((r) => r.status === 'checked in');

  const handleTransition = async (bookingReference, action) => {
    if (!onTransitionReservation) return;
    setActionError('');
    setBusyRef(`${bookingReference}:${action}`);
    try {
      await onTransitionReservation(bookingReference, action);
    } catch (err) {
      setActionError(err.message || 'Status transition failed.');
    } finally {
      setBusyRef('');
    }
  };

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Reception Operations</span>
        <h2>Front-Desk Room Status Board</h2>
      </div>

      <div className="fd-legend-bar">
        {STATUSES.map((status) => (
          <div className="fd-stat-pill" key={status}>
            <span className={`ag-status-badge status-${status.toLowerCase()}`}>
              ● {status}
            </span>
            <strong style={{ fontSize: '1.5rem', fontFamily: 'Cormorant Garamond, serif', color: 'var(--forest)' }}>
              {counts[status]}
            </strong>
          </div>
        ))}
      </div>

      {actionError && (
        <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '8px', background: '#fee2e2', color: '#991b1b', fontWeight: 600 }}>
          {actionError}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        <div style={{ background: '#fff', border: '1px solid rgba(20, 40, 32, 0.1)', borderRadius: '14px', padding: '1.25rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '0.85rem', color: 'var(--forest)' }}>
            Expected Arrivals ({arrivals.length})
          </h3>
          {arrivals.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>No pending arrivals.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {arrivals.map((res) => (
                <div
                  key={res.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid rgba(20, 40, 32, 0.08)' }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--forest)' }}>
                      {res.guestName} <span style={{ fontWeight: 500, fontSize: '0.8rem', color: 'var(--text-muted)' }}>({res.id})</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Room #{res.roomNumber} • {res.checkIn} → {res.checkOut}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={busyRef === `${res.id}:check_in`}
                      onClick={() => handleTransition(res.id, 'check_in')}
                    >
                      {busyRef === `${res.id}:check_in` ? 'Checking In...' : 'Check In'}
                    </button>
                    <button
                      type="button"
                      className="btn-outline"
                      disabled={busyRef === `${res.id}:cancel`}
                      onClick={() => handleTransition(res.id, 'cancel')}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: '#fff', border: '1px solid rgba(20, 40, 32, 0.1)', borderRadius: '14px', padding: '1.25rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '0.85rem', color: 'var(--forest)' }}>
            In-House Guests ({inHouse.length})
          </h3>
          {inHouse.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>No guests currently checked in.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {inHouse.map((res) => (
                <div
                  key={res.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', borderRadius: '10px', background: '#f8fafc', border: '1px solid rgba(20, 40, 32, 0.08)' }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--forest)' }}>
                      {res.guestName} <span style={{ fontWeight: 500, fontSize: '0.8rem', color: 'var(--text-muted)' }}>({res.id})</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Room #{res.roomNumber} • Out: {res.checkOut}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busyRef === `${res.id}:check_out`}
                    onClick={() => handleTransition(res.id, 'check_out')}
                  >
                    {busyRef === `${res.id}:check_out` ? 'Checking Out...' : 'Check Out'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="fd-board-grid">
        {rooms.map((room) => (
          <div className={`fd-room-tile tile-${room.status.toLowerCase()}`} key={room.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="fd-room-num">{room.number}</span>
              <span className={`ag-status-badge status-${room.status.toLowerCase()}`}>
                {room.status}
              </span>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--forest)' }}>
                {room.name}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Floor {room.floor} • {room.type} • ₹{room.tariff.toLocaleString('en-IN')}/nt
              </div>
            </div>

            {room.guestName && (
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1e40af' }}>
                Guest: {room.guestName}
              </div>
            )}

            <select
              className="fd-status-select"
              value={room.status}
              onChange={(e) => onUpdateRoomStatus(room.id, e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>Set as {s}</option>
              ))}
            </select>

            <button
              type="button"
              className="fd-status-select"
              style={{ marginTop: '0.35rem', cursor: 'pointer', fontWeight: 600 }}
              onClick={() =>
                onUpdateRoomStatus(
                  room.id,
                  room.status === 'Cleaning' ? 'Available' : 'Cleaning'
                )
              }
            >
              {room.status === 'Cleaning' ? '✓ Mark Clean (Available)' : '🧹 Toggle Housekeeping'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}