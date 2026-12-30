import React from 'react';
import './Navbar.css';
import BrandLogo from './Brandlogo';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'rooms', label: 'Suites & Villas' },
  { id: 'booking', label: 'Book Stay', authOnly: true },
  { id: 'frontdesk', label: 'Front Desk', authOnly: true },
  { id: 'folio', label: 'Guest Folio', authOnly: true },
  { id: 'admin', label: 'Admin & KPI', authOnly: true },
];

export default function Navbar({ activePage, onNavigate, currentUser, onLogout }) {
  const isLoggedIn = Boolean(currentUser);
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.authOnly || isLoggedIn);

  return (
    <header className="ag-navbar-wrap no-print">
      <nav className="ag-navbar">
        <BrandLogo size={30} onClick={() => onNavigate('home')} />

        <div className="ag-nav-links">
          {visibleNavItems.map((item) => (
            <button
              key={item.id}
              className={`ag-nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}

          {currentUser ? (
            <button
              className={`ag-nav-btn ${activePage === 'profile' ? 'active' : ''}`}
              onClick={() => onNavigate('profile')}
              title={`Signed in as ${currentUser.name} (${currentUser.role})`}
            >
              Profile • {currentUser.name}
            </button>
          ) : (
            <button
              className={`ag-nav-btn ${activePage === 'auth' ? 'active' : ''}`}
              onClick={() => onNavigate('auth')}
            >
              Login
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}