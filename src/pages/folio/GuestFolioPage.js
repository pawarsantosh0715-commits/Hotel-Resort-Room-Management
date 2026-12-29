import React, { useEffect, useState } from 'react';
import { addFolioCharge, deleteFolioCharge, fetchFolioInvoice } from '../../Services/api';
import './GuestFolioPage.css';

const CHARGE_CATEGORIES = [
  { value: 'room_service', label: 'Room Service' },
  { value: 'laundry', label: 'Laundry & Pressing' },
  { value: 'spa', label: 'Spa & Wellness' },
  { value: 'minibar', label: 'Minibar' },
  { value: 'transport', label: 'Airport / Chauffeur' },
  { value: 'other', label: 'Other Extras' },
];

export default function GuestFolioPage({ reservations }) {
  const [selectedId, setSelectedId] = useState(reservations[0]?.id || '');
  const [invoice, setInvoice] = useState(null);
  const [chargeForm, setChargeForm] = useState({
    category: 'room_service',
    description: '',
    amount: '',
    quantity: 1,
  });
  const [chargeError, setChargeError] = useState('');
  const [savingCharge, setSavingCharge] = useState(false);

  const res = reservations.find((r) => r.id === selectedId) || reservations[0];

  useEffect(() => {
    let active = true;
    if (!res?.id) return;

    fetchFolioInvoice(res.id)
      .then((data) => {
        if (active) setInvoice(data);
      })
      .catch(() => {
        if (active) setInvoice(null);
      });

    return () => {
      active = false;
    };
  }, [res?.id]);

  if (!res) {
    return (
      <section className="ag-container">
        <div className="ag-section-title">
          <span className="ag-eyebrow">Guest Folio</span>
          <h2>No Reservations Found</h2>
          <p style={{ color: 'var(--text-muted)' }}>
            Database me abhi koi booking nahi hai. Book Stay page se nayi reservation banayein.
          </p>
        </div>
      </section>
    );
  }

  const handleAddCharge = async (e) => {
    e.preventDefault();
    setChargeError('');
    setSavingCharge(true);
    try {
      const updated = await addFolioCharge({
        bookingReference: res.id,
        ...chargeForm,
      });
      setInvoice(updated);
      setChargeForm({ category: 'room_service', description: '', amount: '', quantity: 1 });
    } catch (err) {
      setChargeError(err.message || 'Could not add charge.');
    } finally {
      setSavingCharge(false);
    }
  };

  const handleRemoveCharge = async (chargeId) => {
    try {
      const updated = await deleteFolioCharge(chargeId);
      setInvoice(updated);
    } catch (err) {
      setChargeError(err.message || 'Could not remove charge.');
    }
  };

  const gstData = invoice?.gst_invoice;
  const extraCharges = invoice?.extra_charges || [];
  const roomTotal = gstData ? gstData.room_charges : res.roomRate * res.nights;
  const mealTotal = res.mealRate * res.nights;
  const extrasTotal = gstData ? gstData.extras_charges : mealTotal + res.extras;
  const subtotal = gstData ? gstData.taxable_subtotal : roomTotal + mealTotal + res.extras;
  const gstRate = res.roomRate >= 7500 ? 0.18 : 0.12;
  const cgst = gstData ? gstData.cgst_amount : Math.round((subtotal * gstRate) / 2);
  const sgst = gstData ? gstData.sgst_amount : Math.round((subtotal * gstRate) / 2);
  const cgstPct = gstData ? gstData.cgst_rate_pct : Math.round(gstRate * 50);
  const sgstPct = gstData ? gstData.sgst_rate_pct : Math.round(gstRate * 50);
  const grandTotal = gstData ? gstData.grand_total : subtotal + cgst + sgst;

  return (
    <section className="ag-container">
      <div className="folio-toolbar no-print">
        <div className="ag-field" style={{ minWidth: '280px' }}>
          <label>Select Reservation Folio</label>
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {reservations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} — {r.guestName} (Room #{r.roomNumber})
              </option>
            ))}
          </select>
        </div>

        <button className="btn-primary" onClick={() => window.print()}>
          Print A4 Guest Folio
        </button>
      </div>

      <form
        className="folio-toolbar no-print"
        onSubmit={handleAddCharge}
        style={{ marginTop: '0.75rem', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}
      >
        <div className="ag-field" style={{ minWidth: '170px' }}>
          <label>Charge Category</label>
          <select
            value={chargeForm.category}
            onChange={(e) => setChargeForm({ ...chargeForm, category: e.target.value })}
          >
            {CHARGE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <div className="ag-field" style={{ flex: 1, minWidth: '200px' }}>
          <label>Service / Item Description</label>
          <input
            type="text"
            required
            placeholder="e.g., In-Room Dinner or Express Laundry"
            value={chargeForm.description}
            onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
          />
        </div>

        <div className="ag-field" style={{ width: '90px' }}>
          <label>Qty</label>
          <input
            type="number"
            min="1"
            required
            value={chargeForm.quantity}
            onChange={(e) => setChargeForm({ ...chargeForm, quantity: e.target.value })}
          />
        </div>

        <div className="ag-field" style={{ width: '130px' }}>
          <label>Rate (₹)</label>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="850"
            value={chargeForm.amount}
            onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })}
          />
        </div>

        <button className="btn-primary" type="submit" disabled={savingCharge}>
          {savingCharge ? 'Adding...' : '+ Add Folio Charge'}
        </button>
      </form>

      {chargeError && (
        <div className="no-print" style={{ color: '#991b1b', fontWeight: 600, marginBottom: '0.75rem' }}>
          {chargeError}
        </div>
      )}

      <article className="folio-sheet">
       <header className="folio-header">
          <div>
            <div className="folio-brand">Aurelia Grand</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Resort &amp; Spa • Coastal Highway, Gujarat<br />
              GSTIN: 24AAECA1234F1Z5 • +91 261 555 0199
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '0.78rem', fontWeight: 700, color: 'var(--gold-dark)' }}>
              Tax Invoice / Guest Folio
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '0.25rem' }}>
              {res.id}
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Issued: {res.issuedAt || res.checkIn}
            </div>
          </div>
        </header>

        <div className="folio-meta-grid">
          <div>
            <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', fontWeight: 700, color: 'var(--text-muted)' }}>
              Billed To
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem', marginTop: '0.2rem' }}>{res.guestName}</div>
            <div>{res.email}</div>
            <div>{res.phone}</div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', fontWeight: 700, color: 'var(--text-muted)' }}>
              Stay Summary
            </div>
            <div style={{ fontWeight: 700, marginTop: '0.2rem' }}>
              Room #{res.roomNumber} — {res.roomName}
            </div>
            <div>Check-In: {res.checkIn} • Check-Out: {res.checkOut}</div>
            <div>{res.nights} Night{res.nights > 1 ? 's' : ''} • {res.guests} Guests • Plan: {res.mealPlan}</div>
          </div>
        </div>

        <table className="ag-table">
          <thead>
            <tr>
              <th>Description</th>
              <th style={{ textAlign: 'center' }}>Qty / Nights</th>
              <th style={{ textAlign: 'right' }}>Rate</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Room Tariff — {res.roomName}</td>
              <td style={{ textAlign: 'center' }}>{res.nights}</td>
              <td style={{ textAlign: 'right' }}>₹{res.roomRate.toLocaleString('en-IN')}</td>
              <td style={{ textAlign: 'right' }}>₹{roomTotal.toLocaleString('en-IN')}</td>
            </tr>
            {extraCharges.length > 0 ? (
              extraCharges.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                      {item.category.replace('_', ' ')}
                    </span>
                    {' — '}
                    {item.description}
                    <button
                      type="button"
                      className="no-print"
                      onClick={() => handleRemoveCharge(item.id)}
                      style={{
                        marginLeft: '0.6rem',
                        background: 'transparent',
                        border: 'none',
                        color: '#b91c1c',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                      }}
                    >
                      Remove
                    </button>
                  </td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'right' }}>₹{item.amount.toLocaleString('en-IN')}</td>
                  <td style={{ textAlign: 'right' }}>₹{item.line_total.toLocaleString('en-IN')}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td>Meal Plan &amp; Resort Extras ({res.mealPlan})</td>
                <td style={{ textAlign: 'center' }}>{res.nights}</td>
                <td style={{ textAlign: 'right' }}>₹{Math.round(extrasTotal / Math.max(1, res.nights)).toLocaleString('en-IN')}</td>
                <td style={{ textAlign: 'right' }}>₹{extrasTotal.toLocaleString('en-IN')}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="folio-totals">
          <div className="folio-total-row">
            <span>Taxable Subtotal</span>
            <span>₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="folio-total-row">
            <span>CGST ({cgstPct}%)</span>
            <span>₹{cgst.toLocaleString('en-IN')}</span>
          </div>
          <div className="folio-total-row">
            <span>SGST ({sgstPct}%)</span>
            <span>₹{sgst.toLocaleString('en-IN')}</span>
          </div>
          <div className="folio-grand-row">
            <span>Total Payable</span>
            <span>₹{grandTotal.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <footer style={{ marginTop: '3rem', paddingTop: '1rem', borderTop: '1px solid var(--border-soft)', fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
          Thank you for staying at Aurelia Grand Resort &amp; Spa. This is a computer-generated A4 tax invoice.
        </footer>
      </article>
    </section>
  );
}