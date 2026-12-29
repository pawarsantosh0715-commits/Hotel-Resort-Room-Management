import React, { useEffect, useState } from 'react';
import './Roompage.css';

const AMENITY_ICONS = {
  'Wi-Fi': '⌘',
  AC: '❄',
  Pool: '∞',
  'Private Pool': '∞',
  Breakfast: '◈',
};

export default function RoomsPage({
  rooms,
  initialFilter,
  availabilityLoading = false,
  onClearAvailability,
  onViewDetails,
  onSelectRoom,
}) {
  const [category, setCategory] = useState(initialFilter?.type || 'All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    setCategory(initialFilter?.type || 'All');
    setVisibleCount(6);
  }, [initialFilter?.type, initialFilter?.checkIn, initialFilter?.checkOut]);

  const categories = ['All', 'Villa', 'Suite', 'Deluxe'];
  const hasDateSearch = Boolean(initialFilter?.checkIn && initialFilter?.checkOut);

  const filteredRooms = rooms.filter((room) => {
    const matchType = category === 'All' || room.type === category;
    const matchAvail = !onlyAvailable || room.status === 'Available';
    const matchGuests = !hasDateSearch || room.maxOccupancy >= (Number(initialFilter?.guests) || 1);
    return matchType && matchAvail && matchGuests;
  });

  const displayedRooms = filteredRooms.slice(0, visibleCount);

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Accommodations</span>
        <h2>Suites, Villas &amp; Residences</h2>
      </div>

      {hasDateSearch && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            padding: '0.85rem 1.15rem',
            marginBottom: '1.25rem',
            borderRadius: '10px',
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            color: '#166534',
            fontSize: '0.9rem',
          }}
        >
          <span>
            {availabilityLoading
              ? 'Checking live availability...'
              : `Showing ${filteredRooms.length} unbooked room(s) for ${initialFilter.checkIn} → ${initialFilter.checkOut} • ${initialFilter.guests || 1} Guest(s)`}
          </span>
          {onClearAvailability && (
            <button type="button" className="btn-outline" onClick={onClearAvailability}>
              Clear Date Filter
            </button>
          )}
        </div>
      )}

      <div className="rooms-toolbar">
        <div className="filter-pills">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => {
                setCategory(cat);
                setVisibleCount(6);
              }}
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
        {displayedRooms.map((room) => (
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

      {filteredRooms.length > 6 && (
        <div className="view-more-wrapper">
          {visibleCount < filteredRooms.length ? (
            <button
              type="button"
              className="view-more-btn"
              onClick={() => setVisibleCount(filteredRooms.length)}
            >
              View More ({filteredRooms.length - visibleCount} More)
            </button>
          ) : (
            <button
              type="button"
              className="view-more-btn secondary"
              onClick={() => setVisibleCount(6)}
            >
              Show Less
            </button>
          )}
        </div>
      )}
    </section>
  );
}