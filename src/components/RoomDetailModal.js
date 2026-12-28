import React, { useState, useEffect } from 'react';
import { MEAL_PLANS } from '../data/mockdata';
import './RoomDetailModal.css';

export default function RoomDetailModal({ room, onClose, onBookWithPlan }) {
  const [imgIdx, setImgIdx] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState('CP');
  const [showNotifyForm, setShowNotifyForm] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [isNotified, setIsNotified] = useState(false);

  const images = room?.images || [];
  const totalImages = images.length;

  // Auto-swipe every 2 seconds (resets whenever imgIdx changes)
  useEffect(() => {
    if (totalImages <= 1) return;

    const timer = setInterval(() => {
      setImgIdx((prev) => (prev + 1) % totalImages);
    }, 2000);

    return () => clearInterval(timer);
  }, [totalImages, imgIdx]);

  // Check if the user already set a notification for this room
  useEffect(() => {
    if (!room) return;
    const saved = JSON.parse(localStorage.getItem('ag_room_notifications') || '{}');
    setIsNotified(Boolean(saved[room.id]));
    setShowNotifyForm(false);
    setNotifyEmail(saved[room.id] || '');
  }, [room]);

  if (!room) return null;

  const isAvailable = room.status === 'Available';
  const nextImg = () => setImgIdx((prev) => (prev + 1) % images.length);
  const prevImg = () => setImgIdx((prev) => (prev - 1 + images.length) % images.length);

  const activePlan = MEAL_PLANS.find((p) => p.code === selectedPlan) || MEAL_PLANS[0];
  const nightlyTotal = room.tariff + activePlan.addonPerNight;

  const handleNotifySubmit = (e) => {
    e.preventDefault();
    if (!notifyEmail.trim()) return;

    const saved = JSON.parse(localStorage.getItem('ag_room_notifications') || '{}');
    saved[room.id] = notifyEmail.trim();
    localStorage.setItem('ag_room_notifications', JSON.stringify(saved));

    setIsNotified(true);
    setShowNotifyForm(false);
  };

  return (
    <div className="rdm-backdrop" onClick={onClose}>
      <div className="rdm-panel" onClick={(e) => e.stopPropagation()}>
        {/* Image Carousel */}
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

          <button className="rdm-close" onClick={onClose}>×</button>

          {images.length > 1 && (
            <>
              <button className="rdm-arrow prev" onClick={prevImg}>‹</button>
              <button className="rdm-arrow next" onClick={nextImg}>›</button>
              <div className="rdm-dots">
                {images.map((_, i) => (
                  <button
                    key={i}
                    className={`rdm-dot ${i === imgIdx ? 'active' : ''}`}
                    onClick={() => setImgIdx(i)}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Details & Meal-Plan Comparison */}
        <div className="rdm-content">
          <div className="rdm-header">
            <div>
              <span className="ag-eyebrow">Room #{room.number} • {room.type}</span>
              <h2 style={{ fontSize: '2.2rem', color: 'var(--forest)', lineHeight: 1.1 }}>
                {room.name}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
                {room.bedType} • Up to {room.maxOccupancy} Guests • {room.size}
              </p>
            </div>
            <span className={`ag-status-badge status-${room.status.toLowerCase()}`}>
              ● {room.status}
            </span>
          </div>

          <p style={{ fontSize: '0.94rem', marginBottom: '1rem' }}>{room.description}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
            {room.amenities.map((a) => (
              <span
                key={a}
                style={{
                  background: 'var(--forest)',
                  color: 'var(--gold)',
                  padding: '0.3rem 0.85rem',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                }}
              >
                ✓ {a}
              </span>
            ))}
          </div>

          <h3 style={{ fontSize: '1.4rem', color: 'var(--forest)' }}>
            Compare Meal Plans
          </h3>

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
                  {plan.perks.map((perk, idx) => (
                    <li key={idx}>• {perk}</li>
                  ))}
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
              />
              <button type="submit" className="btn-primary">
                Confirm Alert
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}