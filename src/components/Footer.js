import React from 'react';
import './Footer.css';
import BrandLogo from './Brandlogo';

export default function Footer({ onNavigate, currentUser }) {
  const isLoggedIn = Boolean(currentUser);
  return (
    <footer className="ag-footer-wrap no-print">
      <div className="ag-footer">
        <div className="ag-footer-grid">
          <div className="ag-footer-col">
           <BrandLogo size={40} onClick={() => onNavigate('home')} />
            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.72)', maxWidth: '280px' }}>
              Coastal Sanctuary • Est. 2014. Private ocean villas, botanical courtyards, and
              bespoke hospitality.
            </p>
          </div>

          <div className="ag-footer-col">
            <h4>Explore</h4>
            <button className="ag-footer-link" onClick={() => onNavigate('home')}>Home</button>
            <button className="ag-footer-link" onClick={() => onNavigate('rooms')}>Suites &amp; Villas</button>
            <button className="ag-footer-link" onClick={() => onNavigate('about')}>About Us</button>
            <button className="ag-footer-link" onClick={() => onNavigate('contact')}>Contact Us</button>
            {isLoggedIn && (
              <button className="ag-footer-link" onClick={() => onNavigate('booking')}>Book Stay</button>
            )}
          </div>

          {isLoggedIn && (
            <div className="ag-footer-col">
              <h4>Operations</h4>
              <button className="ag-footer-link" onClick={() => onNavigate('frontdesk')}>Front Desk</button>
              <button className="ag-footer-link" onClick={() => onNavigate('folio')}>Guest Folio</button>
              <button className="ag-footer-link" onClick={() => onNavigate('admin')}>Admin &amp; KPI</button>
            </div>
          )}

          <div className="ag-footer-col">
            <h4>Concierge</h4>
            <p style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.76)' }}>
              Coastal Highway, Gujarat<br />
              +91 261 280 0199<br />
              reservations@aureliagrand.com
            </p>
          </div>
        </div>

        <div className="ag-footer-bottom">
          <span>© 2026 Aurelia Grand Resort &amp; Spa. All rights reserved.</span>
          <span>Privacy • Terms • GSTIN: 24AAECA1234F1Z5</span>
        </div>
      </div>
    </footer>
  );
}