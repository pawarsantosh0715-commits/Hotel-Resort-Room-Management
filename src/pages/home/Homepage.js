import React, { useRef, useState } from 'react';
import { addDaysIso, getTodayIso } from '../../utils/dates';
import {
  AMENITIES_SHOWCASE,
  GALLERY_ITEMS,
  SIGNATURE_SANCTUARIES,
} from '../../constants/resortConfig';
import './Homepage.css';

export default function HomePage({ onSearchRooms, onNavigate, onOpenGalleryItem }) {
  const today = getTodayIso();
  const [search, setSearch] = useState({
    checkIn: today,
    checkOut: addDaysIso(today, 2),
    guests: 2,
    type: 'All',
  });
  const minCheckOut = addDaysIso(search.checkIn, 1);
  const [activeSanctuaryId, setActiveSanctuaryId] = useState(
    SIGNATURE_SANCTUARIES[0].id
  );

  const videoRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  const toggleVideo = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPaused(false);
    } else {
      videoRef.current.pause();
      setIsPaused(true);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchRooms(search);
  };

  return (
    <div className="hp-wrapper">
      {/* 1. Aman-Style Cinematic Video Hero */}
      <section className="ag-hero">
        <video
          ref={videoRef}
          className="ag-hero-video"
          autoPlay
          loop
          muted
          playsInline
          poster="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1800&q=85"
        >
          {/* Replace src with /videos/hero.mp4 if using a local file in public/videos/ */}
          <source
            src="https://videos.pexels.com/video-files/3015510/3015510-hd_1920_1080_24fps.mp4"
            type="video/mp4"
          />
        </video>

        <div className="ag-hero-scrim" />

       <div className="ag-hero-content">
          <span className="ag-eyebrow ag-hero-eyebrow">
            Coastal Sanctuary • Est. 2014
          </span>
          <h1>Where Still Waters Meet Timeless Luxury</h1>
          <p>
            Experience private ocean villas, botanical courtyards, and bespoke
            hospitality crafted for unhurried escapes.
          </p>
          <div className="ag-hero-actions">
            <button
              className="btn-primary"
              onClick={() => onNavigate('rooms')}
            >
              Explore Suites &amp; Villas →
            </button>
            <button
              className="btn-hero-outline"
              onClick={() => onNavigate('booking')}
            >
              Book Your Stay
            </button>
          </div>
        </div>

        <button
          type="button"
          className="ag-hero-video-toggle"
          onClick={toggleVideo}
          aria-label={isPaused ? 'Play background video' : 'Pause background video'}
        >
          {isPaused ? 'Play Film' : 'Pause Film'}
        </button>
      </section>

      {/* 2. Standalone Search / Availability Card */}
      <section className="ag-search-section">
        <div className="ag-search-card">
          <div className="ag-search-header">Check Suite Availability</div>
          <form className="ag-booking-bar" onSubmit={handleSubmit}>
            <div className="ag-field">
              <label>Check-In</label>
              <input
                type="date"
                min={today}
                value={search.checkIn}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  const nextOut = search.checkOut <= nextIn ? addDaysIso(nextIn, 1) : search.checkOut;
                  setSearch({ ...search, checkIn: nextIn, checkOut: nextOut });
                }}
                required
              />
            </div>

            <div className="ag-field">
              <label>Check-Out</label>
              <input
                type="date"
                min={minCheckOut}
                value={search.checkOut}
                onChange={(e) => setSearch({ ...search, checkOut: e.target.value })}
                required
              />
            </div>

            <div className="ag-field">
              <label>Guests</label>
              <select
                value={search.guests}
                onChange={(e) =>
                  setSearch({ ...search, guests: Number(e.target.value) })
                }
              >
                <option value={1}>1 Guest</option>
                <option value={2}>2 Guests</option>
                <option value={3}>3 Guests</option>
                <option value={4}>4 Guests</option>
              </select>
            </div>

            <div className="ag-field">
              <label>Suite Category</label>
              <select
                value={search.type}
                onChange={(e) => setSearch({ ...search, type: e.target.value })}
              >
                <option value="All">All Categories</option>
                <option value="Villa">Villas</option>
                <option value="Suite">Suites</option>
                <option value="Deluxe">Deluxe Rooms</option>
              </select>
            </div>

            <button type="submit" className="btn-primary ag-search-submit">
              Check Availability
            </button>
          </form>
        </div>
      </section>

      {/* 3. Luxury Amenities Showcase */}
      <section className="ag-container">
        <div className="ag-section-title">
          <span className="ag-eyebrow">Signature Experiences</span>
          <h2>Curated Resort Amenities</h2>
        </div>

        <div className="ag-amenities-grid">
          {AMENITIES_SHOWCASE.map((item, idx) => (
            <div className="ag-amenity-card" key={idx}>
              <div className="ag-amenity-icon">{item.icon}</div>
              <h3 className="ag-amenity-title">{item.title}</h3>
              <p className="ag-amenity-desc">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Interactive Expanding Sanctuary Showcase */}
      <section className="ag-showcase-section">
        <div className="ag-showcase-inner">
          {SIGNATURE_SANCTUARIES.map((item, idx) => {
            const isActive = item.id === activeSanctuaryId;
            return (
              <div
                key={item.id}
                className={`ag-showcase-item ${
                  isActive ? 'is-active' : 'is-collapsed'
                } ${!isActive && idx % 2 === 1 ? 'is-offset' : ''}`}
                onClick={() => setActiveSanctuaryId(item.id)}
              >
                <div className="ag-showcase-media">
                  <img src={item.image} alt={item.title} />
                  {isActive && (
                    <div className="ag-showcase-overlay">
                      <h3 className="ag-showcase-active-title">{item.title}</h3>
                      <p className="ag-showcase-desc">{item.description}</p>
                    </div>
                  )}
                </div>

                {!isActive && (
                  <div className="ag-showcase-caption">
                    <span className="ag-showcase-short-title">
                      {item.shortTitle}
                    </span>
                    <button
                      type="button"
                      className="ag-showcase-plus"
                      aria-label={`View ${item.title}`}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Photo Gallery Grid with Smooth Hover Zoom */}
      <section className="ag-container ag-gallery-section">
        <div className="ag-section-title">
          <span className="ag-eyebrow">Visual Journal</span>
          <h2>Inside Aurelia Grand</h2>
        </div>

        <div className="ag-gallery-grid">
          {GALLERY_ITEMS.map((item) => (
            <div
              className={`ag-gallery-item ${item.size}`}
              key={item.id}
              onClick={() => onOpenGalleryItem(item)}
            >
              <img src={item.url} alt={item.title} />
              <div className="ag-gallery-caption">{item.title}</div>
            </div>
          ))}
        </div>

        <div className="ag-gallery-cta">
          <button
            className="btn-outline"
            onClick={() => onNavigate('rooms')}
          >
            Explore All Suites &amp; Villas →
          </button>
        </div>
      </section>
    </div>
  );
}