import React, { useMemo, useState } from 'react';
import { MEAL_PLANS } from '../../data/mockdata';
import './BookingPage.css';

const EXTRAS_OPTIONS = [
  { id: 'spa', label: 'Couple Spa Ritual', price: 3200 },
  { id: 'airport', label: 'Chauffeur Pickup', price: 1800 },
  { id: 'dinner', label: 'Beachfront Candlelight', price: 2500 },
];

export default function BookingPage({ rooms, preselectedRoom, preselectedPlan, onConfirmBooking }) {
  const availableRooms = rooms.filter((r) => r.status === 'Available');
  const defaultRoomId = preselectedRoom?.id || availableRooms[0]?.id || rooms[0]?.id;

  const today = new Date().toISOString().slice(0, 10);
  const twoDaysLater = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  const [form, setForm] = useState({
    roomId: defaultRoomId || '',
    mealPlan: preselectedPlan || 'CP',
    guestName: '',
    email: '',
    phone: '',
    guests: 2,
    checkIn: today,
    checkOut: twoDaysLater,
    idProof: 'Aadhaar / Passport',
    requests: '',
  });

  const [selectedExtras, setSelectedExtras] = useState([]);

  const selectedRoom = rooms.find((r) => r.id === form.roomId) || rooms[0];
  const selectedMeal = MEAL_PLANS.find((m) => m.code === form.mealPlan) || MEAL_PLANS[0];

  const { nights, nightDates } = useMemo(() => {
    const start = new Date(form.checkIn);
    const end = new Date(form.checkOut);
    const diff = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    const dates = Array.from({ length: Math.min(diff, 14) }, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    });
    return { nights: diff, nightDates: dates };
  }, [form.checkIn, form.checkOut]);

  const extrasTotal = selectedExtras.reduce((sum, id) => {
    const found = EXTRAS_OPTIONS.find((e) => e.id === id);
    return sum + (found ? found.price : 0);
  }, 0);

  const roomSubtotal = (selectedRoom?.tariff || 0) * nights;
  const mealSubtotal = selectedMeal.addonPerNight * nights;
  const taxableSubtotal = roomSubtotal + mealSubtotal + extrasTotal;
  const gstRate = (selectedRoom?.tariff || 0) >= 7500 ? 0.18 : 0.12;
  const gstAmount = Math.round(taxableSubtotal * gstRate);
  const grandTotal = taxableSubtotal + gstAmount;

  const toggleExtra = (id) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const reservation = {
      id: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: form.guestName,
      email: form.email,
      phone: form.phone,
      roomId: selectedRoom.id,
      roomNumber: selectedRoom.number,
      roomName: selectedRoom.name,
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      nights,
      guests: Number(form.guests),
      mealPlan: form.mealPlan,
      roomRate: selectedRoom.tariff,
      mealRate: selectedMeal.addonPerNight,
      extras: extrasTotal,
      idProof: form.idProof,
      requests: form.requests,
      status: 'Confirmed',
    };
    onConfirmBooking(reservation);
  };

  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Reservations</span>
        <h2>Guest Check-In &amp; Stay Summary</h2>
      </div>

      <div className="booking-layout">
        <form className="booking-form-card" onSubmit={handleSubmit}>
          <div className="booking-step-heading">
            <span className="step-num">1</span> Suite &amp; Dates
          </div>

          <div className="form-grid-2">
            <div className="ag-field">
              <label>Select Suite / Villa</label>
              <select
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    #{r.number} — {r.name} (₹{r.tariff.toLocaleString('en-IN')}/nt)
                  </option>
                ))}
              </select>
            </div>
            <div className="ag-field">
              <label>Meal Plan</label>
              <select
                value={form.mealPlan}
                onChange={(e) => setForm({ ...form, mealPlan: e.target.value })}
              >
                {MEAL_PLANS.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name} {m.addonPerNight > 0 ? `(+₹${m.addonPerNight}/nt)` : '(Included)'}
                  </option>
                ))}
              </select>
            </div>
            <div className="ag-field">
              <label>Check-In Date</label>
              <input
                type="date"
                value={form.checkIn}
                onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                required
              />
            </div>
            <div className="ag-field">
              <label>Check-Out Date</label>
              <input
                type="date"
                value={form.checkOut}
                onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="booking-step-heading">
            <span className="step-num">2</span> Primary Guest Details
          </div>

          <div className="form-grid-2">
            <div className="ag-field">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="e.g., Mahi Devani"
                value={form.guestName}
                onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                required
              />
            </div>
            <div className="ag-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="guest@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="ag-field">
              <label>Phone Number</label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
            <div className="ag-field">
              <label>Number of Guests</label>
              <select
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="booking-step-heading">
            <span className="step-num">3</span> Optional Resort Extras
          </div>

          <div className="extras-list">
            {EXTRAS_OPTIONS.map((extra) => (
              <label
                key={extra.id}
                className={`extra-item ${selectedExtras.includes(extra.id) ? 'checked' : ''}`}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={selectedExtras.includes(extra.id)}
                    onChange={() => toggleExtra(extra.id)}
                  />
                  {extra.label}
                </span>
                <strong>+₹{extra.price.toLocaleString('en-IN')}</strong>
              </label>
            ))}
          </div>

          <div className="ag-field" style={{ marginTop: '1.2rem' }}>
            <label>Special Requests</label>
            <textarea
              rows={2}
              placeholder="Early check-in, floral setup, dietary preferences..."
              value={form.requests}
              onChange={(e) => setForm({ ...form, requests: e.target.value })}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1.5rem', padding: '0.95rem' }}>
            Confirm Reservation &amp; Generate Folio
          </button>
        </form>

        {/* Sticky Tariff + GST Summary Card */}
        <aside className="booking-summary-sticky">
          <div className="summary-room-preview">
            <img src={selectedRoom?.images[0]} alt={selectedRoom?.name} />
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                Room #{selectedRoom?.number}
              </div>
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.35rem', fontWeight: 700 }}>
                {selectedRoom?.name}
              </div>
              <div style={{ fontSize: '0.8rem', opacity: 0.78 }}>
                {nights} Night{nights > 1 ? 's' : ''} • {selectedMeal.code} Plan
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--gold)' }}>
            Night-by-Night Tariff
          </div>
          <div className="night-breakdown-box">
            {nightDates.map((d, i) => (
              <div className="summary-row" key={i} style={{ marginBottom: '0.35rem', fontSize: '0.82rem' }}>
                <span>Night {i + 1} ({d})</span>
                <span>₹{(selectedRoom.tariff + selectedMeal.addonPerNight).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Room Charges ({nights} nt)</span>
            <span>₹{roomSubtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>Meal Plan ({selectedMeal.code})</span>
            <span>₹{mealSubtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>Optional Extras</span>
            <span>₹{extrasTotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span>GST ({Math.round(gstRate * 100)}%)</span>
            <span>₹{gstAmount.toLocaleString('en-IN')}</span>
          </div>

          <div className="summary-total">
            <span>Grand Total</span>
            <span>₹{grandTotal.toLocaleString('en-IN')}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}