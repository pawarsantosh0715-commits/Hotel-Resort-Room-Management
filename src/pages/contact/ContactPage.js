import React, { useEffect, useRef, useState } from 'react';
import './ContactPage.css';

const INQUIRY_TOPICS = [
  'Suite & Villa Reservations',
  'Private Events & Retreats',
  'Spa & Wellness',
  'Airport & Helipad Transfer',
];

export default function ContactPage({ onNavigate }) {
  const pageRef = useRef(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    topic: INQUIRY_TOPICS[0],
    message: '',
  });
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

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
      { threshold: 0.12 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();

    if (!name || !email || !message) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    const refCode = `INQ-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setSubmittedRef(refCode);
    setError('');
  };

  const handleReset = () => {
    setSubmittedRef('');
    setForm({
      name: '',
      email: '',
      phone: '',
      topic: INQUIRY_TOPICS[0],
      message: '',
    });
  };

  return (
    <div className="ct-page" ref={pageRef}>
      <section className="ct-header">
        <div className="ag-container ct-header-inner">
          <span className="ct-eyebrow">Concierge &amp; Reservations</span>
          <h1>At Your Service, Day &amp; Night</h1>
          <p>
            Whether arranging a private coastal stay, bespoke dining, or seamless airport transfers,
            our concierge desk responds personally to every inquiry.
          </p>
        </div>
      </section>

      <section className="ct-main ag-container">
        <div className="ct-grid">
          <aside className="ct-info ct-reveal" data-reveal>
            <div className="ct-info-block">
              <span className="ct-label">Sanctuary Address</span>
              <h3>Aurelia Grand Resort &amp; Spa</h3>
              <p>
                Coastal Highway, Dumas Road<br />
                Surat, Gujarat 395007, India
              </p>
            </div>

            <div className="ct-info-block">
              <span className="ct-label">Direct Desk</span>
              <p className="ct-contact-line">
                <strong>Reservations:</strong> +91 261 280 0199
              </p>
              <p className="ct-contact-line">
                <strong>Concierge:</strong> reservations@aureliagrand.com
              </p>
            </div>

            <div className="ct-info-block">
              <span className="ct-label">Arrival &amp; Hours</span>
              <p className="ct-contact-line">Check-in 14:00 • Check-out 11:00</p>
              <p className="ct-contact-line">24/7 Private Concierge &amp; Chauffeur Desk</p>
            </div>

            <div className="ct-info-block ct-info-last">
              <span className="ct-label">Quick Topic</span>
              <div className="ct-topic-pills">
                {INQUIRY_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className={`ct-topic-pill ${form.topic === topic ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, topic }))}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div className="ct-form-card ct-reveal" data-reveal style={{ '--delay': '100ms' }}>
            {submittedRef ? (
              <div className="ct-success">
                <span className="ct-success-badge">Inquiry Received</span>
                <h2>Thank You, {form.name.trim()}</h2>
                <p>
                  Our concierge team has received your request regarding{' '}
                  <strong>{form.topic}</strong> and will reply to <strong>{form.email}</strong>{' '}
                  shortly.
                </p>
                <div className="ct-ref-box">
                  <span>Reference</span>
                  <strong>{submittedRef}</strong>
                </div>
                <div className="ct-success-actions">
                  <button type="button" className="ag-btn-gold" onClick={handleReset}>
                    Send Another Inquiry
                  </button>
                  <button
                    type="button"
                    className="ct-text-btn"
                    onClick={() => onNavigate('rooms')}
                  >
                    Browse Suites &amp; Villas →
                  </button>
                </div>
              </div>
            ) : (
              <form className="ct-form" onSubmit={handleSubmit} noValidate>
                <div className="ct-form-head">
                  <span className="ag-eyebrow">Private Correspondence</span>
                  <h2>Send an Inquiry</h2>
                </div>

                {error && <div className="ct-error">{error}</div>}

                <div className="ct-row">
                  <label className="ct-field">
                    <span>Full Name *</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={handleChange('name')}
                      placeholder="Enter your full name"
                      required
                    />
                  </label>

                  <label className="ct-field">
                    <span>Email Address *</span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={handleChange('email')}
                      placeholder="name@domain.com"
                      required
                    />
                  </label>
                </div>

                <div className="ct-row">
                  <label className="ct-field">
                    <span>Phone (Optional)</span>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={handleChange('phone')}
                      placeholder="+91 98000 00000"
                    />
                  </label>

                  <label className="ct-field">
                    <span>Subject</span>
                    <select value={form.topic} onChange={handleChange('topic')}>
                      {INQUIRY_TOPICS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="ct-field">
                  <span>Message &amp; Preferred Dates *</span>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={handleChange('message')}
                    placeholder="Share your preferred arrival dates, suite preferences, or special arrangements..."
                    required
                  />
                </label>

                <div className="ct-form-footer">
                  <span className="ct-note">Typical concierge response within 2 hours.</span>
                  <button type="submit" className="ag-btn-gold">
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
