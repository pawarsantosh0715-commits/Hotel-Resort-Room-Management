import React, { useEffect, useRef } from 'react';
import './AboutPage.css';

const PILLARS = [
  {
    index: '01',
    title: 'Architectural Calm',
    text: 'Locally quarried limestone, sustainably harvested teak, and open-air courtyards frame the Arabian Sea without competing with it.',
  },
  {
    index: '02',
    title: 'Botanical Gastronomy',
    text: 'Seasonal coastal harvests, heirloom grains, and wood-fired hearth cooking curated daily from our kitchen gardens and local fishermen.',
  },
  {
    index: '03',
    title: 'Unhurried Service',
    text: 'Intuitive hospitality without intrusion — from private check-in at your suite to tailored coastal excursions at dawn.',
  },
];

const CHAPTERS = [
  {
    year: '2014',
    title: 'The Quiet Shoreline',
    subtitle: 'Founding Vision',
    text: 'Acquired fourteen acres of untouched coastal palms along Dumas Road, preserving every mature banyan and sea-almond tree before laying a single stone.',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=85',
    detail: '14 Acres • Preserved Coastal Flora',
  },
  {
    year: '2018',
    title: 'Limestone & Teak Pavilions',
    subtitle: 'Architectural Craft',
    text: 'Hand-dressed Porbandar limestone walls and reclaimed Burma teak louvers were engineered to channel sea breezes naturally through every suite.',
    image:
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    detail: 'Passive Cooling • Local Artisanship',
  },
  {
    year: '2022',
    title: 'The Botanical Sanctuary & Spa',
    subtitle: 'Restorative Rituals',
    text: 'Opened our open-air hydrotherapy courtyard and apothecary garden, cultivating vetiver, lemongrass, and coastal botanicals on-site.',
    image:
      'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=85',
    detail: 'Holistic Wellness • Apothecary Garden',
  },
  {
    year: '2026',
    title: 'Cliffside & Executive Suites',
    subtitle: 'Contemporary Era',
    text: 'Introduced private infinity-edge cliff villas and Executive Suites tailored for extended coastal retreats and unhurried private gatherings.',
    image:
      'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=85',
    detail: 'Private Terraces • Horizon Views',
  },
];

export default function AboutPage({ onNavigate }) {
  const pageRef = useRef(null);
  const [activeChapter, setActiveChapter] = React.useState(0);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const targets = root.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ab-page" ref={pageRef}>
      <section className="ab-hero">
        <div
          className="ab-hero-bg"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1800&q=85')",
          }}
        />
        <div className="ab-hero-scrim" />
        <div className="ab-hero-inner">
          <span className="ab-eyebrow">Our Heritage • Est. 2014</span>
          <h1>Where Coastal Stillness Meets Bespoke Craft</h1>
          <p>
            Conceived as a quiet sanctuary along the Gujarat coastline, Aurelia Grand pairs
            timeless courtyard architecture with attentive, understated hospitality.
          </p>
        </div>
      </section>

      <section className="ab-story ag-container">
        <div className="ab-story-grid">
          <div className="ab-story-copy ab-reveal" data-reveal>
            <span className="ag-eyebrow">The Sanctuary</span>
            <h2>Designed Around Light, Sea Breeze, and Silence</h2>
            <p>
              Set across fourteen acres of coastal palms and manicured botanical gardens, Aurelia
              Grand was built with a singular intention: to slow the rhythm of travel. Every suite
              and cliffside villa opens onto private terraces oriented toward the ocean horizon.
            </p>
            <p>
              Rather than grand lobbies and crowded corridors, guests arrive into shaded stone
              pavilions where check-in is unhurried, and every stay is shaped around personal
              preference — whether that means sunrise yoga on the deck or a quiet dinner by the
              courtyard pool.
            </p>
            <div className="ab-story-actions">
              <button className="ag-btn-gold" onClick={() => onNavigate('rooms')}>
                Explore Suites &amp; Villas
              </button>
              <button className="ab-link-btn" onClick={() => onNavigate('contact')}>
                Speak with Concierge →
              </button>
            </div>
          </div>

          <div className="ab-story-media ab-reveal" data-reveal style={{ '--delay': '120ms' }}>
            <div className="ab-image-frame">
              <img
                src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=85"
                alt="Aurelia Grand coastal courtyard and suite pavilion"
              />
            </div>
            <div className="ab-caption">
              <span>Main Courtyard Pavilion</span>
              <span>Coastal Highway, Gujarat</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ab-heritage-band">
        <div className="ag-container ab-heritage-wrap ab-reveal" data-reveal>
          <div className="ab-heritage-head">
            <span className="ab-eyebrow">Chronicle &amp; Craft</span>
            <h2>A Decade Shaped by the Coast</h2>
          </div>

          <div className="ab-heritage-grid">
            <div className="ab-chapter-list" role="tablist" aria-label="Resort heritage chapters">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.year}
                  type="button"
                  role="tab"
                  aria-selected={activeChapter === idx}
                  className={`ab-chapter-btn ${activeChapter === idx ? 'active' : ''}`}
                  onClick={() => setActiveChapter(idx)}
                >
                  <span className="ab-chapter-year">{ch.year}</span>
                  <div className="ab-chapter-meta">
                    <span className="ab-chapter-sub">{ch.subtitle}</span>
                    <strong>{ch.title}</strong>
                  </div>
                </button>
              ))}
            </div>

            <div className="ab-chapter-stage" key={CHAPTERS[activeChapter].year}>
              <div className="ab-chapter-img-wrap">
                <img
                  src={CHAPTERS[activeChapter].image}
                  alt={CHAPTERS[activeChapter].title}
                />
                <span className="ab-chapter-tag">{CHAPTERS[activeChapter].detail}</span>
              </div>
              <div className="ab-chapter-copy">
                <span className="ab-chapter-kicker">
                  {CHAPTERS[activeChapter].year} — {CHAPTERS[activeChapter].subtitle}
                </span>
                <h3>{CHAPTERS[activeChapter].title}</h3>
                <p>{CHAPTERS[activeChapter].text}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ab-pillars ag-container">
        <div className="ab-pillars-head ab-reveal" data-reveal>
          <span className="ag-eyebrow">Our Philosophy</span>
          <h2>Three Principles of Stay</h2>
        </div>

        <div className="ab-pillars-grid">
          {PILLARS.map((pillar, idx) => (
            <article
              key={pillar.index}
              className="ab-pillar-card ab-reveal"
              data-reveal
              style={{ '--delay': `${idx * 100}ms` }}
            >
              <span className="ab-pillar-num">{pillar.index}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
