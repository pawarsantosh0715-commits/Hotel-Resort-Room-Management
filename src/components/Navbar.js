import React, { useEffect, useRef, useState } from 'react';
import './Navbar.css';
import BrandLogo from './Brandlogo';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'rooms', label: 'Suites & Villas' },
  { id: 'booking', label: 'Book Stay', authOnly: true },
  { id: 'folio', label: 'Guest Folio', authOnly: true },
  { id: 'admin', label: 'Admin & KPI', authOnly: true, adminOnly: true },
];

const ADMIN_SUBMENUS = [
  { id: 'analytics', label: 'Occupancy & Revenue Analytics' },
  { id: 'frontdesk', label: 'Front Desk & Check-In' },
  { id: 'rooms', label: 'Room Inventory Master' },
  { id: 'reservations', label: 'Reservation History' },
  { id: 'users', label: 'Registered Users' },
  { id: 'notifications', label: 'Notify Requests' },
];

export default function Navbar({
  activePage,
  activeAdminTab,
  onNavigate,
  onSelectAdminTab,
  currentUser,
  onLogout,
}) {
  const isLoggedIn = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';
  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly && !isAdmin) return false;
    if (item.authOnly && !isLoggedIn) return false;
    return true;
  });
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close submenu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAdminMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAdminSubmenuClick = (tabId) => {
    setAdminMenuOpen(false);
    if (onSelectAdminTab) {
      onSelectAdminTab(tabId);
    } else {
      onNavigate('admin', tabId);
    }
  };

  return (
    <header className="ag-navbar-wrap no-print">
      <nav className="ag-navbar">
        <BrandLogo size={30} onClick={() => onNavigate('home')} />

        <div className="ag-nav-links">
          {visibleNavItems.map((item) => {
            if (item.id === 'admin') {
              return (
                <div
                  key={item.id}
                  ref={dropdownRef}
                  className="ag-nav-dropdown"
                  onMouseEnter={() => setAdminMenuOpen(true)}
                  onMouseLeave={() => setAdminMenuOpen(false)}
                >
                  <button
                    type="button"
                    className={`ag-nav-btn ag-nav-dropdown-trigger ${
                      activePage === 'admin' ? 'active' : ''
                    }`}
                    onClick={() => setAdminMenuOpen((prev) => !prev)}
                  >
                    {item.label} <span className="ag-caret">▾</span>
                  </button>

                  {adminMenuOpen && (
                    <div className="ag-nav-submenu">
                      {ADMIN_SUBMENUS.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          className={`ag-nav-submenu-item ${
                            activePage === 'admin' && activeAdminTab === sub.id
                              ? 'active'
                              : ''
                          }`}
                          onClick={() => handleAdminSubmenuClick(sub.id)}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`ag-nav-btn ${activePage === item.id ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            );
          })}

          {currentUser ? (
            <button
              type="button"
              className={`ag-nav-btn ${activePage === 'profile' ? 'active' : ''}`}
              onClick={() => onNavigate('profile')}
              title={`Signed in as ${currentUser.name} (${currentUser.role})`}
            >
              Profile • {currentUser.name}
            </button>
          ) : (
            <button
              type="button"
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