import React, { useEffect, useRef, useState } from 'react';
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
  const [galleryOffset, setGalleryOffset] = useState(0);

  const videoRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  // Custom round cursor refs (uses rAF for smooth lag-free tracking)
  const cursorDotRef = useRef(null);
  const cursorRingRef = useRef(null);

  // Auto-advance Signature Sanctuaries every 2 seconds without user interaction
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSanctuaryId((prevId) => {
        const currentIndex = SIGNATURE_SANCTUARIES.findIndex(
          (item) => item.id === prevId
        );
        const nextIndex = (currentIndex + 1) % SIGNATURE_SANCTUARIES.length;
        return SIGNATURE_SANCTUARIES[nextIndex].id;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Rotate the 6 Inside Aurelia Grand gallery images every 2 seconds
  useEffect(() => {
    if (GALLERY_ITEMS.length === 0) return;
    const galleryInterval = setInterval(() => {
      setGalleryOffset((prev) => (prev + 1) % GALLERY_ITEMS.length);
    }, 2000);

    return () => clearInterval(galleryInterval);
  }, []);

  useEffect(() => {
    const isTouch = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    if (isTouch) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let animId;

    const handleMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }
    };

    const handleOver = (e) => {
      const target = e.target.closest(
        'button, a, input, select, .ag-gallery-item, .ag-showcase-item, .ag-amenity-card'
      );
      if (cursorRingRef.current) {
        cursorRingRef.current.classList.toggle('is-hovering', Boolean(target));
      }
      if (cursorDotRef.current) {
        cursorDotRef.current.classList.toggle('is-hovering', Boolean(target));
      }
    };

    const handleLeaveWindow = () => {
      if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      if (cursorRingRef.current) cursorRingRef.current.style.opacity = '0';
    };

    const handleEnterWindow = () => {
      if (cursorDotRef.current) cursorDotRef.current.style.opacity = '1';
      if (cursorRingRef.current) cursorRingRef.current.style.opacity = '1';
    };

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;
      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      animId = requestAnimationFrame(animateRing);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseover', handleOver);
    document.addEventListener('mouseleave', handleLeaveWindow);
    document.addEventListener('mouseenter', handleEnterWindow);
    animId = requestAnimationFrame(animateRing);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseover', handleOver);
      document.removeEventListener('mouseleave', handleLeaveWindow);
      document.removeEventListener('mouseenter', handleEnterWindow);
      cancelAnimationFrame(animId);
    };
  }, []);

  // Scroll-reveal animation for sections & cards
  useEffect(() => {
    const elements = document.querySelectorAll('.ag-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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

  // Keep exactly 6 slots visible and rotate the items every 2 seconds
  const visibleGalleryItems = Array.from(
    { length: Math.min(6, GALLERY_ITEMS.length) },
    (_, i) => GALLERY_ITEMS[(i + galleryOffset) % GALLERY_ITEMS.length]
  );

  return (
    <div className="hp-wrapper">
      {/* Custom Round Luxury Cursor */}
      <div className="ag-cursor-dot" ref={cursorDotRef} aria-hidden="true" />
      <div className="ag-cursor-ring" ref={cursorRingRef} aria-hidden="true" />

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
          <span className="ag-eyebrow ag-hero-eyebrow ag-hero-anim delay-1">
            Coastal Sanctuary • Est. 2014
          </span>
          <h1 className="ag-hero-anim delay-2">
            Where Still Waters Meet <em>Timeless Luxury</em>
          </h1>
          <p className="ag-hero-anim delay-3">
            Experience private ocean villas, botanical courtyards, and bespoke
            hospitality crafted for unhurried escapes.
          </p>
          <div className="ag-hero-actions ag-hero-anim delay-4">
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
      <section className="ag-search-section ag-reveal">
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
                  const nextOut =
                    search.checkOut <= nextIn ? addDaysIso(nextIn, 1) : search.checkOut;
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

      {/* 3. Luxury Amenities Showcase with Images & Clickable Detail Modal */}
      <section className="ag-container">
        <div className="ag-section-title ag-reveal">
          <span className="ag-eyebrow">Signature Experiences</span>
          <h2>Curated Resort Amenities</h2>
        </div>

        <div className="ag-amenities-grid">
          {AMENITIES_SHOWCASE.map((item, idx) => (
            <div
              className="ag-amenity-card"
              key={item.id || idx}
              onClick={() => setSelectedService(item)}
            >
              <div className="ag-amenity-img-wrap">
                <img src={item.image} alt={item.title} className="ag-amenity-img" />
                <span className="ag-amenity-icon-badge">{item.icon}</span>
              </div>
              <div className="ag-amenity-body">
                <h3 className="ag-amenity-title">{item.title}</h3>
                <p className="ag-amenity-desc">{item.desc}</p>
                <span className="ag-amenity-link">View Details →</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Interactive Expanding Sanctuary Showcase (Auto-slides every 2s) */}
      <section className="ag-showcase-section">
        <div className="ag-showcase-header ag-reveal">
          <span className="ag-eyebrow ag-eyebrow-light">Accommodations</span>
          <h2>Signature Sanctuaries</h2>
        </div>

        <div className="ag-showcase-inner ag-reveal">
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
                      {item.category && (
                        <span className="ag-gallery-category">{item.category}</span>
                      )}
                      <h3 className="ag-showcase-active-title">{item.title}</h3>
                      <p className="ag-showcase-desc">{item.description}</p>
                      {item.services?.length > 0 && (
                        <div className="ag-gallery-services">
                          {item.services.map((service, sIdx) => (
                            <span key={sIdx} className="ag-service-badge">
                              {service}
                            </span>
                          ))}
                        </div>
                      )}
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

      {/* 5. Balanced 3x2 Photo Gallery Grid (Rotates every 2s inside these 6 places) */}
      <section className="ag-container ag-gallery-section">
        <div className="ag-section-title ag-reveal">
          <span className="ag-eyebrow">Visual Journal</span>
          <h2>Inside Aurelia Grand</h2>
        </div>

        <div className="ag-gallery-grid">
          {visibleGalleryItems.map((item, idx) => {
            const serviceList = Array.isArray(item.services)
              ? item.services
              : typeof item.services === 'string'
              ? item.services.split(',').map((s) => s.trim()).filter(Boolean)
              : [];

            return (
              <div
                className="ag-gallery-item ag-reveal is-visible"
                key={`slot-${idx}`}
                onClick={() => onOpenGalleryItem(item)}
              >
                <img src={item.url} alt={item.title} />
                <div className="ag-gallery-caption">
                  {item.category && (
                    <span className="ag-gallery-category">{item.category}</span>
                  )}
                  <div className="ag-gallery-title">{item.title}</div>
                  {serviceList.length > 0 && (
                    <div className="ag-gallery-services">
                      {serviceList.map((service, sIdx) => (
                        <span key={sIdx} className="ag-service-badge">
                          {service}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="ag-gallery-cta ag-reveal">
          <button
            className="btn-outline"
            onClick={() => onNavigate('rooms')}
          >
            Explore All Suites &amp; Villas →
          </button>
        </div>
      </section>

      {/* Service Detail Modal */}
      {selectedService && (
        <div
          className="ag-modal-backdrop"
          onClick={() => setSelectedService(null)}
        >
          <div
            className="ag-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="ag-modal-close"
              onClick={() => setSelectedService(null)}
              aria-label="Close service details"
            >
              ×
            </button>

            <div className="ag-modal-media">
              <img src={selectedService.image} alt={selectedService.title} />
            </div>

            <div className="ag-modal-content">
              <span className="ag-eyebrow">{selectedService.subtitle}</span>
              <h2 className="ag-modal-title">{selectedService.title}</h2>
              <p className="ag-modal-desc">{selectedService.fullDesc}</p>

              <div className="ag-modal-meta">
                <div>
                  <strong>Location:</strong> {selectedService.location}
                </div>
              </div>

              <div className="ag-modal-highlights">
                {selectedService.highlights?.map((h, i) => (
                  <span key={i} className="ag-modal-chip">
                    {h}
                  </span>
                ))}
              </div>

              <div className="ag-modal-actions">
                <button
                  className="btn-primary"
                  onClick={() => {
                    setSelectedService(null);
                    onNavigate('booking');
                  }}
                >
                  Reserve Your Stay →
                </button>
                <button
                  className="btn-outline"
                  onClick={() => setSelectedService(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}