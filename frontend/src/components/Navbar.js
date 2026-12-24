import React from 'react';
import './Navbar.css';
import BrandLogo from './Brandlogo';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'rooms', label: 'Suites & Villas' },
  { id: 'booking', label: 'Book Stay' },
  { id: 'frontdesk', label: 'Front Desk' },
  { id: 'folio', label: 'Guest Folio' },
  { id: 'admin', label: 'Admin & KPI' },
  { id: 'auth', label: 'Login' },
];

export default function Navbar({ activePage, onNavigate }) {
  return (
    <header className="ag-navbar-wrap no-print">
      <nav className="ag-navbar">
        <BrandLogo size={36} onClick={() => onNavigate('home')} />

        <div className="ag-nav-links">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`ag-nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}