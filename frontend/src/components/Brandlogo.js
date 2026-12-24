import React from 'react';
import './Brandlogo.css';

export default function BrandLogo({ size = 38, showText = true, dark = false, onClick }) {
  return (
    <div
      className={`ag-brand-logo ${dark ? 'is-dark' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ag-brand-svg"
        aria-hidden="true"
      >
        {/* Outer fine-line diamond/crest frame */}
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          rx="2"
          transform="rotate(45 32 32)"
          stroke="currentColor"
          strokeWidth="1.2"
          opacity="0.45"
        />
        {/* Luxury resort arch */}
        <path
          d="M21 48V28C21 21.9249 25.9249 17 32 17C38.0751 17 43 21.9249 43 28V48"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Stylized 'A' apex */}
        <path
          d="M25.5 46L32 25.5L38.5 46"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Crossbar */}
        <path
          d="M27.8 39.5H36.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Horizon base line + sun dot */}
        <path
          d="M17 48H47"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <circle cx="32" cy="12" r="2" fill="currentColor" />
      </svg>

      {showText && (
        <div className="ag-brand-wordmark">
          <span className="ag-brand-name">Aurelia Grand</span>
          <span className="ag-brand-sub">Resort &amp; Spa</span>
        </div>
      )}
    </div>
  );
}