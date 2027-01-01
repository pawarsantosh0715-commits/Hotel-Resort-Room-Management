import React, { useMemo, useState } from 'react';
import { MEAL_PLANS } from '../../constants/resortConfig';
import { addDaysIso, getTodayIso } from '../../utils/dates';
import './BookingPage.css';

const EXTRAS_OPTIONS = [
  { id: 'spa', label: 'Couple Spa Ritual', price: 3200 },
  { id: 'airport', label: 'Chauffeur Pickup', price: 1800 },
  { id: 'dinner', label: 'Beachfront Candlelight', price: 2500 },
];

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', desc: 'Instant verification' },
  { id: 'card', label: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net Banking', desc: 'All major Indian banks' },
  { id: 'resort', label: 'Pay at Resort', desc: 'Pay during check-in' },
];

export default function BookingPage({
  rooms,
  preselectedRoom,
  preselectedPlan,
  preselectedCheckIn,
  preselectedCheckOut,
  preselectedGuests,
  onConfirmBooking,
  onGoToFolio,
}) {
  const availableRooms = rooms.filter((r) => r.status === 'Available');
  const defaultRoomId = preselectedRoom?.id || availableRooms[0]?.id || rooms[0]?.id;

  const today = getTodayIso();
  const initialCheckIn = preselectedCheckIn && preselectedCheckIn >= today ? preselectedCheckIn : today;
  const initialCheckOut =
    preselectedCheckOut && preselectedCheckOut > initialCheckIn
      ? preselectedCheckOut
      : addDaysIso(initialCheckIn, 2);

  const [form, setForm] = useState({
    roomId: defaultRoomId || '',
    mealPlan: preselectedPlan || 'CP',
    guestName: '',
    email: '',
    phone: '',
    guests: preselectedGuests || 2,
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    idProof: 'Aadhaar / Passport',
    requests: '',
  });
  const minCheckOut = addDaysIso(form.checkIn, 1);

  const [selectedExtras, setSelectedExtras] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedSlip, setConfirmedSlip] = useState(null);

  // Payment step state
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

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

  // Step 1: Go to payment screen instead of confirming immediately
  const handleProceedToPayment = (e) => {
    e.preventDefault();
    setBookingError('');
    setShowPayment(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 2: Complete payment & confirm booking in backend
  const handleCompletePayment = async (e) => {
    e.preventDefault();
    setBookingError('');
    setSubmitting(true);

    const paymentLabel =
      PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label || 'UPI';
    const paymentStatus = paymentMethod === 'resort' ? 'Pay at Check-in' : 'Paid';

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
      paymentMethod: paymentLabel,
      paymentStatus,
      status: 'Confirmed',
    };

    try {
      const apiResult = await onConfirmBooking(reservation);
      setConfirmedSlip({
        ...reservation,
        bookingReference: apiResult?.booking_reference || reservation.id,
        billNumber: apiResult?.room_bill?.bill_number || '',
        totalAmount: apiResult?.room_bill?.total_amount ?? grandTotal,
        gstAmount,
      });
      setShowPayment(false);
    } catch (err) {
      setBookingError(err.message || 'Reservation could not be completed.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── VIEW 3: Confirmation Slip (shown AFTER payment) ──
  if (confirmedSlip) {
    const isPaid = confirmedSlip.paymentStatus === 'Paid';
    const slipRoomTotal = (confirmedSlip.roomRate || 0) * (confirmedSlip.nights || 1);
    const slipMealTotal = (confirmedSlip.mealRate || 0) * (confirmedSlip.nights || 1);
    const slipExtrasTotal = confirmedSlip.extras || 0;
    const slipGst = confirmedSlip.gstAmount ?? Math.max(0, Number(confirmedSlip.totalAmount) - (slipRoomTotal + slipMealTotal + slipExtrasTotal));
    const issuedDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    return (
      <section className="ag-container confirm-slip-page">
        <div className="ag-section-title no-print">
          <span className="ag-eyebrow">Booking Confirmed</span>
          <h2>Instant Reservation Confirmation Slip</h2>
        </div>

        <article className="confirm-slip-card">
          {/* Resort Header Banner */}
          <header className="confirm-slip-banner">
            <div>
              <div className="confirm-slip-brand">Aurelia Grand</div>
              <div className="confirm-slip-tagline">
                Resort &amp; Spa &bull; Coastal Highway, Gujarat &bull; +91 261 555 0199
              </div>
            </div>
            <div className="confirm-slip-banner-right">
              <span className={`confirm-status-pill ${isPaid ? 'is-paid' : 'is-pending'}`}>
                <span aria-hidden="true">&#10003;</span>{' '}
                {isPaid ? 'Paid & Confirmed' : 'Confirmed · Pay at Check-In'}
              </span>
              <span className="confirm-slip-issued">Issued: {issuedDate}</span>
            </div>
          </header>

          {/* Booking Reference Strip */}
          <div className="confirm-ref-strip">
            <div>
              <div className="confirm-meta-label">Booking Reference</div>
              <div className="confirm-ref-code">{confirmedSlip.bookingReference}</div>
            </div>
            {confirmedSlip.billNumber && (
              <div className="confirm-ref-right">
                <div className="confirm-meta-label">Folio Bill No.</div>
                <div className="confirm-bill-no">{confirmedSlip.billNumber}</div>
              </div>
            )}
          </div>

          {/* Check-In / Check-Out Stay Timeline */}
          <div className="confirm-timeline">
            <div className="timeline-point">
              <span className="confirm-meta-label">Check-In</span>
              <strong>{confirmedSlip.checkIn}</strong>
              <span className="timeline-time">From 2:00 PM</span>
            </div>
            <div className="timeline-bridge">
              <span className="timeline-line" />
              <span className="timeline-nights">
                {confirmedSlip.nights} Night{confirmedSlip.nights > 1 ? 's' : ''}
              </span>
              <span className="timeline-line" />
            </div>
            <div className="timeline-point is-end">
              <span className="confirm-meta-label">Check-Out</span>
              <strong>{confirmedSlip.checkOut}</strong>
              <span className="timeline-time">Until 11:00 AM</span>
            </div>
          </div>

          {/* Guest & Suite Two-Column Details */}
          <div className="confirm-details-grid">
            <div className="confirm-info-box">
              <h3>Guest Information</h3>
              <dl className="confirm-dl">
                <div><dt>Guest Name</dt><dd>{confirmedSlip.guestName}</dd></div>
                <div><dt>Email</dt><dd>{confirmedSlip.email}</dd></div>
                <div><dt>Phone</dt><dd>{confirmedSlip.phone}</dd></div>
                <div><dt>ID Proof</dt><dd>{confirmedSlip.idProof}</dd></div>
              </dl>
            </div>

            <div className="confirm-info-box">
              <h3>Suite &amp; Payment</h3>
              <dl className="confirm-dl">
                <div><dt>Suite / Room</dt><dd>#{confirmedSlip.roomNumber} — {confirmedSlip.roomName}</dd></div>
                <div><dt>Meal Plan</dt><dd>{confirmedSlip.mealPlan}</dd></div>
                <div><dt>Guests</dt><dd>{confirmedSlip.guests || 2}</dd></div>
                <div><dt>Payment</dt><dd>{confirmedSlip.paymentMethod} ({confirmedSlip.paymentStatus})</dd></div>
              </dl>
            </div>
          </div>

          {/* Itemized Payment Summary */}
          <div className="confirm-price-box">
            <h3>Payment Summary</h3>
            <div className="confirm-price-row">
              <span>Room Tariff ({confirmedSlip.nights} night{confirmedSlip.nights > 1 ? 's' : ''})</span>
              <span>₹{slipRoomTotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="confirm-price-row">
              <span>Meal Plan ({confirmedSlip.mealPlan})</span>
              <span>₹{slipMealTotal.toLocaleString('en-IN')}</span>
            </div>
            {slipExtrasTotal > 0 && (
              <div className="confirm-price-row">
                <span>Selected Add-Ons</span>
                <span>₹{slipExtrasTotal.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="confirm-price-row">
              <span>GST &amp; Taxes</span>
              <span>₹{Number(slipGst).toLocaleString('en-IN')}</span>
            </div>
            <div className="confirm-price-total">
              <span>{isPaid ? 'Total Paid (incl. GST)' : 'Total Payable (incl. GST)'}</span>
              <strong>₹{Number(confirmedSlip.totalAmount).toLocaleString('en-IN')}</strong>
            </div>
          </div>

          {/* Footer Note */}
          <footer className="confirm-slip-footer">
            <p>
              Please present a valid government-issued photo ID along with this confirmation slip at reception upon arrival.
            </p>
            <p className="confirm-slip-signoff">
              Thank you for choosing Aurelia Grand Resort &amp; Spa &bull; GSTIN: 24AAECA1234F1Z5
            </p>
          </footer>

          {/* Screen-only Action Buttons */}
          <div className="confirm-slip-actions no-print">
            {onGoToFolio && (
              <button type="button" className="btn-primary" onClick={onGoToFolio}>
                Open Guest Folio &amp; GST Bill
              </button>
            )}
            <button type="button" className="btn-outline" onClick={() => window.print()}>
              Print Confirmation Slip
            </button>
            <button type="button" className="btn-outline" onClick={() => setConfirmedSlip(null)}>
              Make Another Booking
            </button>
          </div>
        </article>
      </section>
    );
  }

  // ── VIEW 2: Payment Step (shown BEFORE confirmation slip) ──
  if (showPayment) {
    return (
      <section className="ag-container">
        <div className="ag-section-title">
          <span className="ag-eyebrow">Step 2 of 2 • Secure Payment</span>
          <h2>Complete Payment to Confirm Stay</h2>
        </div>

        <form
          className="booking-form-card"
          onSubmit={handleCompletePayment}
          style={{ maxWidth: '680px', margin: '0 auto' }}
        >
          <div
            style={{
              background: '#f4f1ea',
              color: '#172722',
              padding: '1rem 1.25rem',
              borderRadius: '10px',
              marginBottom: '1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.82rem', color: '#5d6864' }}>
                #{selectedRoom?.number} {selectedRoom?.name} • {nights} Night{nights > 1 ? 's' : ''}
              </div>
              <div style={{ fontWeight: 600 }}>{form.guestName} ({form.email})</div>
            </div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'Cormorant Garamond, serif' }}>
              ₹{grandTotal.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="booking-step-heading">
            <span className="step-num">4</span> Choose Payment Method
          </div>

          <div className="extras-list" style={{ marginBottom: '1.25rem' }}>
            {PAYMENT_METHODS.map((method) => (
              <label
                key={method.id}
                className={`extra-item ${paymentMethod === method.id ? 'checked' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.id}
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                  />
                  <span>
                    <strong style={{ display: 'block' }}>{method.label}</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {method.desc}
                    </span>
                  </span>
                </span>
              </label>
            ))}
          </div>

          {paymentMethod === 'upi' && (
            <div className="ag-field" style={{ marginBottom: '1rem' }}>
              <label>UPI ID</label>
              <input
                type="text"
                placeholder="example@okaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                required
              />
            </div>
          )}

          {paymentMethod === 'card' && (
            <div className="form-grid-2" style={{ marginBottom: '1rem' }}>
              <div className="ag-field" style={{ gridColumn: '1 / -1' }}>
                <label>Card Number</label>
                <input
                  type="text"
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  required
                />
              </div>
              <div className="ag-field">
                <label>Expiry (MM/YY)</label>
                <input
                  type="text"
                  placeholder="08/29"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  required
                />
              </div>
              <div className="ag-field">
                <label>CVV</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="123"
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          {bookingError && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '8px', background: '#fee2e2', color: '#991b1b', fontWeight: 600 }}>
              {bookingError}
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setShowPayment(false)}
              disabled={submitting}
            >
              ← Back to Details
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting}
              style={{ flex: 1, padding: '0.95rem' }}
            >
              {submitting
                ? 'Processing...'
                : paymentMethod === 'resort'
                ? 'Confirm Booking (Pay at Resort)'
                : `Pay ₹${grandTotal.toLocaleString('en-IN')} & Confirm Slip`}
            </button>
          </div>
        </form>
      </section>
    );
  }

  // ── VIEW 1: Booking Form ──
  return (
    <section className="ag-container">
      <div className="ag-section-title">
        <span className="ag-eyebrow">Reservations</span>
        <h2>Guest Check-In &amp; Stay Summary</h2>
      </div>

      <div className="booking-layout">
        <form className="booking-form-card" onSubmit={handleProceedToPayment}>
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
                min={today}
                value={form.checkIn}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  const nextOut = form.checkOut <= nextIn ? addDaysIso(nextIn, 1) : form.checkOut;
                  setForm({ ...form, checkIn: nextIn, checkOut: nextOut });
                }}
                required
              />
            </div>
            <div className="ag-field">
              <label>Check-Out Date</label>
              <input
                type="date"
                min={minCheckOut}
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
                placeholder="name@domain.com"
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

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', marginTop: '1.5rem', padding: '0.95rem' }}
          >
            Proceed to Payment (₹{grandTotal.toLocaleString('en-IN')}) →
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