import React, { useState } from 'react';
import BrandLogo from '../../components/Brandlogo';
import { loginUser, registerUser } from '../../Services/api';
import './AuthPage.css';

function generateCaptcha(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function AuthPage({ onAuthSuccess, onNavigate }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('guest'); // 'guest' | 'admin'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [captcha, setCaptcha] = useState(() => generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState('');

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const refreshCaptcha = () => {
    setCaptcha(generateCaptcha());
    setCaptchaInput('');
  };

  const handleChange = (e) => {
    setError('');
    setSuccess('');
    const { name, value } = e.target;
    if (name === 'phone') {
      const cleaned = value.replace(/\D/g, '').slice(0, 10);
      setForm({ ...form, phone: cleaned });
      return;
    }
    if (name === 'name') {
      const cleaned = value.replace(/[^A-Za-z\s.'-]/g, '').slice(0, 60);
      setForm({ ...form, name: cleaned });
      return;
    }
    setForm({ ...form, [name]: value });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    if (nextMode === 'login' && role === 'admin') {
      refreshCaptcha();
    }
  };

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setError('');
    setSuccess('');
    if (nextRole === 'admin') {
      refreshCaptcha();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // 1. REGISTER FLOW
    if (mode === 'register') {
      const trimmedName = form.name.trim();
      const trimmedEmail = form.email.trim().toLowerCase();
      const trimmedPhone = form.phone.trim();
      const phoneDigits = trimmedPhone.replace(/\D/g, '');

      if (trimmedName.length < 3 || trimmedName.length > 60 || !/^[A-Za-z][A-Za-z\s.'-]{2,59}$/.test(trimmedName)) {
        setError('Full Name must be 3–60 characters long and contain only letters.');
        return;
      }
      if (trimmedEmail.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
        setError('Please enter a valid email address (max 150 characters).');
        return;
      }
      if (phoneDigits.length !== 10 || /^0/.test(phoneDigits)) {
        setError('Please enter a valid 10-digit phone number (cannot start with 0).');
        return;
      }
      if (form.password.length < 6 || form.password.length > 64) {
        setError('Password must be between 6 and 64 characters.');
        return;
      }
      if (!/(?=.*[A-Za-z])(?=.*\d)/.test(form.password)) {
        setError('Password must include at least 1 letter and 1 number.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      try {
        const newUser = await registerUser({
          name: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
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

    // 2. ADMIN LOGIN FLOW (Username + Password + CAPTCHA)
    if (role === 'admin') {
      if (!form.username.trim() || form.password.length < 4) {
        setError('Please enter your admin username and password.');
        return;
      }
      if (captchaInput.trim().toUpperCase() !== captcha) {
        setError('Invalid CAPTCHA code. Please try again.');
        refreshCaptcha();
        return;
      }

      try {
        const loggedUser = await loginUser({
          username: form.username.trim(),
          email: form.username.trim(), // sent as fallback if your PHP API checks email
          password: form.password,
          role: 'admin',
        });
        setSuccess(`Welcome back, ${loggedUser.name || form.username}! Opening Admin Hub...`);
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess({ ...loggedUser, role: 'admin' });
        }, 450);
      } catch (err) {
        setError(err.message || 'Admin login failed.');
        refreshCaptcha();
      }
      return;
    }

    // 3. GUEST LOGIN FLOW (Email + Password)
    if (!form.email.includes('@') || form.password.length < 4) {
      setError('Please enter a valid email address and password.');
      return;
    }

    try {
      const loggedUser = await loginUser({
        email: form.email.trim(),
        password: form.password,
        role: 'guest',
      });
      setSuccess(`Welcome back, ${loggedUser.name}! Signing you in...`);
      setTimeout(() => {
        if (onAuthSuccess) onAuthSuccess(loggedUser);
      }, 450);
    } catch (err) {
      setError(err.message || 'Login failed.');
    }
  };

  const isAdminLogin = mode === 'login' && role === 'admin';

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
              {isAdminLogin
                ? 'Authorized staff portal for occupancy analytics, revenue KPIs, and room master management.'
                : mode === 'login'
                ? 'Access your reservations, guest folios, and curated resort experiences.'
                : 'Create your guest profile for seamless suite bookings and personalized concierge care.'}
            </p>
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="ag-auth-form-panel">
          <h1 className="ag-auth-title">
            {isAdminLogin
              ? 'Admin Sign In'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </h1>
          <p className="ag-auth-subtitle">
            {isAdminLogin
              ? 'Enter your admin username, password, and CAPTCHA to continue.'
              : mode === 'login'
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
              onClick={() => switchRole('guest')}
            >
              Guest Portal
            </button>
            <button
              type="button"
              className={`ag-role-btn ${role === 'admin' ? 'active' : ''}`}
              onClick={() => switchRole('admin')}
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
                  placeholder="Enter your full name (min 3 letters)"
                  value={form.name}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={60}
                  required
                />
              </div>
            )}

            {isAdminLogin ? (
              <div className="ag-field">
                <label>Admin Username</label>
                <input
                  type="text"
                  name="username"
                  placeholder="e.g., admin"
                  value={form.username}
                  onChange={handleChange}
                  required
                />
              </div>
            ) : (
              <div className="ag-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  placeholder="name@domain.com"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={150}
                  required
                />
              </div>
            )}

            {mode === 'register' && (
              <div className="ag-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter 10-digit mobile number"
                  value={form.phone}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={10}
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
                  placeholder={mode === 'register' ? '6–64 chars (letters & numbers)' : 'Enter password'}
                  value={form.password}
                  onChange={handleChange}
                  minLength={mode === 'register' ? 6 : 4}
                  maxLength={64}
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

            {isAdminLogin && (
              <div className="ag-field">
                <label>Security Verification (CAPTCHA)</label>
                <div
                  style={{
                    display: 'flex',
                    gap: '0.6rem',
                    alignItems: 'center',
                    marginBottom: '0.5rem',
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      padding: '0.6rem 1rem',
                      background: '#172722',
                      color: '#c9a96e',
                      fontFamily: 'monospace',
                      fontSize: '1.2rem',
                      fontWeight: 700,
                      letterSpacing: '0.28em',
                      textAlign: 'center',
                      borderRadius: '6px',
                      userSelect: 'none',
                      textDecoration: 'line-through',
                    }}
                  >
                    {captcha}
                  </div>
                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    title="Refresh CAPTCHA"
                    style={{
                      padding: '0.6rem 0.9rem',
                      borderRadius: '6px',
                      border: '1px solid #d9d4c9',
                      background: '#f8f5ef',
                      color: '#172722',
                      cursor: 'pointer',
                      fontSize: '1.05rem',
                      fontWeight: 700,
                    }}
                  >
                    ↻
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Enter the code shown above"
                  value={captchaInput}
                  onChange={(e) => {
                    setError('');
                    setCaptchaInput(e.target.value.toUpperCase());
                  }}
                  required
                />
              </div>
            )}

            {mode === 'register' && (
              <div className="ag-field">
                <label>Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  minLength={6}
                  maxLength={64}
                  required
                />
              </div>
            )}

            <button type="submit" className="btn-primary ag-auth-submit">
              {isAdminLogin
                ? 'Verify & Open Admin Hub'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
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