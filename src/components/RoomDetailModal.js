import React, { useState, useEffect } from 'react';
import { MEAL_PLANS } from '../constants/resortConfig';
import { saveRoomNotification } from '../Services/api';
import './RoomDetailModal.css';

export default function RoomDetailModal({ room, onClose, onBookWithPlan }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState('CP');
  const [showNotifyForm, setShowNotifyForm] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [isNotified, setIsNotified] = useState(false);
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifyError, setNotifyError] = useState('');

  const images = room?.images || [];

  // Reset carousel index when opening a different room
  useEffect(() => {
    setImgIdx(0);
  }, [room]);

  // Check if the user already set a notification for this room
  useEffect(() => {
    if (!room) return;
    const saved = JSON.parse(localStorage.getItem('ag_room_notifications') || '{}');
    setIsNotified(Boolean(saved[room.id]));
    setShowNotifyForm(false);
    setNotifyEmail(saved[room.id] || '');
    setNotifyError('');
    setNotifySaving(false);
  }, [room]);

  if (!room) return null;

  const isAvailable = room.status === 'Available';
  const nextImg = () => setImgIdx((prev) => (prev + 1) % images.length);
  const prevImg = () => setImgIdx((prev) => (prev - 1 + images.length) % images.length);

  const activePlan = MEAL_PLANS.find((p) => p.code === selectedPlan) || MEAL_PLANS[0];
  const nightlyTotal = room.tariff + activePlan.addonPerNight;

  const handleNotifySubmit = async (e) => {
    e.preventDefault();
    const email = notifyEmail.trim();
    if (!email) return;

    setNotifySaving(true);
    setNotifyError('');

    try {
      await saveRoomNotification({
        roomId: room.id,
        roomNumber: room.number,
        roomName: room.name,
        email,
      });

      const saved = JSON.parse(localStorage.getItem('ag_room_notifications') || '{}');
      saved[room.id] = email;
      localStorage.setItem('ag_room_notifications', JSON.stringify(saved));

      setIsNotified(true);
      setShowNotifyForm(false);
    } catch (err) {
      setNotifyError(err.message || 'Could not save notification request.');
    } finally {
      setNotifySaving(false);
    }
  };

  return (
    <div className="rdm-backdrop" onClick={onClose}>
      <div className="rdm-panel rdm-split" onClick={(e) => e.stopPropagation()}>
        {/* Left Pane: Full-height Image Gallery */}
        <div className="rdm-carousel">
          <div
            className="rdm-carousel-track"
            style={{ transform: `translateX(-${imgIdx * 100}%)` }}
          >
            {images.map((src, i) => (
              <img
                key={i}
                src={src}
                alt={`${room.name} ${i + 1}`}
                className="rdm-carousel-slide"
              />
            ))}
          </div>
          <div className="rdm-carousel-scrim" />

          <span className={`ag-status-badge rdm-media-status status-${room.status.toLowerCase()}`}>
            ● {room.status}
          </span>

          {images.length > 1 && (
            <>
              <button className="rdm-arrow prev" onClick={prevImg} aria-label="Previous photo">‹</button>
              <button className="rdm-arrow next" onClick={nextImg} aria-label="Next photo">›</button>
              <div className="rdm-dots">
                {images.map((_, i) => (
                  <button
                    key={i}
                    className={`rdm-dot ${i === imgIdx ? 'active' : ''}`}
                    onClick={() => setImgIdx(i)}
                    aria-label={`View photo ${i + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Pane: Details & Meal-Plan Comparison */}
        <div className="rdm-content">
          <button className="rdm-close" onClick={onClose} aria-label="Close details">×</button>

          <div className="rdm-header">
            <div>
              <span className="ag-eyebrow">Room #{room.number} • {room.type}</span>
              <h2 className="rdm-title">{room.name}</h2>
              <p className="rdm-specs">
                {room.bedType} · Up to {room.maxOccupancy} Guests · {room.size}
              </p>
            </div>
          </div>

          <p className="rdm-desc">{room.description}</p>

          <div className="rdm-amenities">
            {room.amenities.map((a) => (
              <span key={a} className="rdm-amenity-chip">
                {a}
              </span>
            ))}
          </div>

          <div className="rdm-section-label">Compare Meal Plans</div>

          <div className="meal-grid">
            {MEAL_PLANS.map((plan) => (
              <div
                key={plan.code}
                className={`meal-card ${selectedPlan === plan.code ? 'selected' : ''}`}
                onClick={() => setSelectedPlan(plan.code)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: 'var(--forest)', fontSize: '0.92rem' }}>{plan.code}</strong>
                  <span style={{ color: 'var(--gold-dark)', fontWeight: 700, fontSize: '0.84rem' }}>
                    {plan.addonPerNight === 0 ? 'Included' : `+₹${plan.addonPerNight}/nt`}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginTop: '0.15rem' }}>
                  {plan.name}
                </div>
                <ul>
                  {Array.isArray(plan.perks) && plan.perks.length > 0 ? (
                    plan.perks.map((perk, idx) => <li key={idx}>• {perk}</li>)
                  ) : (
                    <li>• {plan.desc}</li>
                  )}
                </ul>
              </div>
            ))}
          </div>

          {/* Footer: Price + Booking / Notify Me */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-soft)' }}>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Selected Nightly Rate ({activePlan.code})
              </div>
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2rem', fontWeight: 700, color: 'var(--forest)' }}>
                ₹{nightlyTotal.toLocaleString('en-IN')} <span style={{ fontSize: '0.9rem', fontFamily: 'Plus Jakarta Sans, sans-serif', fontWeight: 400 }}>/ night</span>
              </div>
            </div>

            {isAvailable ? (
              <button
                className="btn-primary"
                onClick={() => onBookWithPlan(room, selectedPlan)}
              >
                Proceed to Booking →
              </button>
            ) : isNotified ? (
              <div className="rdm-notified-badge">
                ✓ Notification set for {notifyEmail}
              </div>
            ) : (
              <button
                className="btn-notify"
                onClick={() => setShowNotifyForm((prev) => !prev)}
              >
                Notify Me When Available
              </button>
            )}
          </div>

          {/* Inline Email Form when "Notify Me" is clicked */}
          {!isAvailable && showNotifyForm && !isNotified && (
            <form className="rdm-notify-form" onSubmit={handleNotifySubmit}>
              <input
                type="email"
                required
                placeholder="Enter your email for availability alert..."
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                className="rdm-notify-input"
                disabled={notifySaving}
              />
              <button type="submit" className="btn-primary" disabled={notifySaving}>
                {notifySaving ? 'Saving...' : 'Confirm Alert'}
              </button>
            </form>
          )}

          {notifyError && (
            <div style={{ color: '#b91c1c', fontSize: '0.84rem', marginTop: '0.5rem' }}>
              {notifyError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}