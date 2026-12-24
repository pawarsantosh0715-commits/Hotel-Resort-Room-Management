import React, { useState } from 'react';
import './GuestFolioPage.css';
import BrandLogo from '../components/Brandlogo';

export default function GuestFolioPage({ reservations }) {
  const [selectedId, setSelectedId] = useState(reservations[0]?.id);
  const res = reservations.find((r) => r.id === selectedId) || reservations[0];

  if (!res) return null;

  const roomTotal = res.roomRate * res.nights;
  const mealTotal = res.mealRate * res.nights;
  const subtotal = roomTotal + mealTotal + res.extras;
  const gstRate = res.roomRate >= 7500 ? 0.18 : 0.12;
  const cgst = Math.round((subtotal * gstRate) / 2);
  const sgst = Math.round((subtotal * gstRate) / 2);
  const grandTotal = subtotal + cgst + sgst;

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
              Issued: 23 Dec 2026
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
            <tr>
              <td>Meal Plan Add-On ({res.mealPlan})</td>
              <td style={{ textAlign: 'center' }}>{res.nights}</td>
              <td style={{ textAlign: 'right' }}>₹{res.mealRate.toLocaleString('en-IN')}</td>
              <td style={{ textAlign: 'right' }}>₹{mealTotal.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>Resort Extras (Spa, Dining &amp; Transfers)</td>
              <td style={{ textAlign: 'center' }}>1</td>
              <td style={{ textAlign: 'right' }}>₹{res.extras.toLocaleString('en-IN')}</td>
              <td style={{ textAlign: 'right' }}>₹{res.extras.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>

        <div className="folio-totals">
          <div className="folio-total-row">
            <span>Taxable Subtotal</span>
            <span>₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="folio-total-row">
            <span>CGST ({Math.round(gstRate * 50)}%)</span>
            <span>₹{cgst.toLocaleString('en-IN')}</span>
          </div>
          <div className="folio-total-row">
            <span>SGST ({Math.round(gstRate * 50)}%)</span>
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