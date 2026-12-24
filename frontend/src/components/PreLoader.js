import React, { useEffect, useState } from 'react';
import BrandLogo from './Brandlogo';
import './PreLoader.css';

export default function Preloader({ onFinish }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Start fade-out after 2.1 seconds, then unmount after transition
    const fadeTimer = setTimeout(() => setFading(true), 2100);
    const doneTimer = setTimeout(() => {
      if (onFinish) onFinish();
    }, 2800);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div className={`ag-preloader ${fading ? 'is-fading' : ''}`} role="status" aria-label="Loading Aurelia Grand">
      <div className="ag-preloader-inner">
        <div className="ag-preloader-logo-wrap">
          <BrandLogo size={68} showText={false} />
        </div>

        <h1 className="ag-preloader-title">Aurelia Grand</h1>
        <p className="ag-preloader-sub">Resort &amp; Spa</p>

        <div className="ag-preloader-track">
          <div className="ag-preloader-bar" />
        </div>
      </div>
    </div>
  );
}