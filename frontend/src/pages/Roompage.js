import React, { useState } from 'react';
import './Roompage.css';

const AMENITY_ICONS = {
  'Wi-Fi': '⌘',
  AC: '❄',
  Pool: '∞',
  'Private Pool': '∞',
  Breakfast: '◈',
};

export default function RoomsPage({ rooms, initialFilter, onViewDetails, onSelectRoom }) {
  const [category, setCategory] = useState(initialFilter?.type || 'All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const categories = ['All', 'Villa', 'Suite', 'Deluxe'];

  const filteredRooms = rooms.filter((room) => {
    const matchType = category === 'All' || room.type === category;
    const matchAvail = !onlyAvailable || room.status === 'Available';
    return matchType && matchAvail;
  });

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Accommodations</span>
        <h2>Suites, Villas &amp; Residences</h2>
      </div>

      <div className="rooms-toolbar">
        <div className="filter-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', fontWeight: 600, color: 'var(--forest)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          Show Available Only
        </label>
      </div>

      <div className="rooms-grid">
        {filteredRooms.map((room) => (
          <article className="room-card" key={room.id}>
            <div className="room-card-media">
              <img src={room.images[0]} alt={room.name} />
              <span className="room-type-tag">{room.type}</span>
              <span className={`ag-status-badge room-status-float status-${room.status.toLowerCase()}`}>
                ● {room.status}
              </span>
            </div>

            <div className="room-card-body">
              <h3 className="room-card-title">{room.name}</h3>

              <div className="room-meta-row">
                <span>Room #{room.number}</span>
                <span>• {room.bedType}</span>
                <span>• Max {room.maxOccupancy} Guests</span>
                <span>• {room.size}</span>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.6rem' }}>
                {room.description}
              </p>

              <div className="room-amenities-row">
                {room.amenities.map((a) => (
                  <span className="amenity-chip" key={a}>
                    {AMENITY_ICONS[a] || '✦'} {a}
                  </span>
                ))}
              </div>

              <div className="room-card-footer">
                <div className="room-price">
                  ₹{room.tariff.toLocaleString('en-IN')}
                  <span>per night + GST</span>
                </div>

                <div className="room-actions">
                  <button className="btn-outline" onClick={() => onViewDetails(room)}>
                    Details
                  </button>
                  <button
                    className="btn-primary"
                    disabled={room.status !== 'Available'}
                    style={room.status !== 'Available' ? { opacity: 0.45, cursor: 'not-allowed' } : {}}
                    onClick={() => onSelectRoom(room, 'CP')}
                  >
                    Select Room
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}