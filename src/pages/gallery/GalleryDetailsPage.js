import React from 'react';
import './GalleryDetailsPage.css';

export default function GalleryDetailPage({ item, onBack, onNavigate }) {
  if (!item) return null;

  return (
    <section className="gd-wrapper">
      <div className="gd-container">
        <button type="button" className="gd-back-btn" onClick={onBack}>
          ← Back to Home
        </button>

        <div className="gd-hero-card">
          <div className="gd-media">
            <img src={item.url} alt={item.title} />
            <span className="gd-category">{item.category}</span>
          </div>

          <div className="gd-content">
            <span className="ag-eyebrow">{item.category}</span>
            <h1 className="gd-title">{item.title}</h1>
            <p className="gd-desc">{item.description}</p>

            <div className="gd-meta-grid">
              <div className="gd-meta-box">
                <span className="gd-meta-label">Location</span>
                <strong>{item.location}</strong>
              </div>
              <div className="gd-meta-box">
                <span className="gd-meta-label">Timings</span>
                <strong>{item.hours}</strong>
              </div>
            </div>

            {item.highlights?.length > 0 && (
              <div className="gd-highlights">
                <h3>Highlights</h3>
                <ul>
                  {item.highlights.map((point, idx) => (
                    <li key={idx}>✦ {point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="gd-actions">
              <button className="btn-primary" onClick={() => onNavigate('booking')}>
                Book This Experience
              </button>
              <button className="btn-outline" onClick={() => onNavigate('rooms')}>
                View Suites &amp; Villas
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}