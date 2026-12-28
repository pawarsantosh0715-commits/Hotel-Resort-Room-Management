import React from 'react';
import './FrontDeskPage.css';

const STATUSES = ['Available', 'Occupied', 'Cleaning', 'Maintenance'];

export default function FrontDeskPage({ rooms, onUpdateRoomStatus }) {
  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = rooms.filter((r) => r.status === s).length;
    return acc;
  }, {});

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