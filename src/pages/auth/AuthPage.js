import React, { useState } from 'react';
import BrandLogo from '../../components/Brandlogo';
import { loginUser, registerUser } from '../../services/api';
import './AuthPage.css';

export default function AuthPage({ onAuthSuccess, onNavigate }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('guest'); // 'guest' | 'admin'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (e) => {
    setError('');
    setSuccess('');
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'register') {
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      try {
        const newUser = await registerUser({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role,
        });
        setSuccess('Account created & saved to database. Redirecting...');
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(newUser);
        }, 500);
      } catch (err) {
        setError(err.message || 'Registration failed.');
      }
      return;
    }

    if (!form.email.includes('@') || form.password.length < 4) {
      setError('Please enter a valid email address and password.');
      return;
    }

    try {
      const loggedUser = await loginUser({
        email: form.email.trim(),
        password: form.password,
        role,
      });
      setSuccess(`Welcome back, ${loggedUser.name}! Signing you in...`);
      setTimeout(() => {
        if (onAuthSuccess) onAuthSuccess(loggedUser);
      }, 450);
    } catch (err) {
      setError(err.message || 'Login failed.');
    }
  };

  return (
    <section className="ag-auth-wrapper">
      <div className="ag-auth-card">
        {/* Left Luxury Visual Panel */}
        <aside className="ag-auth-visual">
          <BrandLogo size={42} onClick={() => onNavigate('home')} />

          <div>
            <h2>
              {mode === 'login' ? 'Welcome Back to' : 'Begin Your Stay at'}{' '}
              <em>Aurelia Grand</em>
            </h2>
            <p>
              {mode === 'login'
                ? 'Access your reservations, guest folios, and curated resort experiences.'
                : 'Create your guest profile for seamless suite bookings and personalized concierge care.'}
            </p>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="ag-auth-form-panel">
          <h1 className="ag-auth-title">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="ag-auth-subtitle">
            {mode === 'login'
              ? 'Enter your credentials to continue.'
              : 'Register in seconds to manage your bookings.'}
          </p>

          <div className="ag-auth-tabs">
            <button
              type="button"
              className={`ag-auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={`ag-auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          <div className="ag-role-row">
            <button
              type="button"
              className={`ag-role-btn ${role === 'guest' ? 'active' : ''}`}
              onClick={() => setRole('guest')}
            >
              Guest Portal
            </button>
            <button
              type="button"
              className={`ag-role-btn ${role === 'admin' ? 'active' : ''}`}
              onClick={() => setRole('admin')}
            >
              Admin / Staff
            </button>
          </div>

          {error && <div className="ag-auth-error">{error}</div>}
          {success && <div className="ag-auth-success">{success}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            {mode === 'register' && (
              <div className="ag-field">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="ag-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            {mode === 'register' && (
              <div className="ag-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="ag-field">
              <label>Password</label>
              <div className="ag-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  style={{ paddingRight: '4rem' }}
                />
                <button
                  type="button"
                  className="ag-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="ag-field">
                <label>Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <button type="submit" className="btn-primary ag-auth-submit">
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="ag-auth-switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Register here' : 'Login here'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}