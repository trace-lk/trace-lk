import AuthenticatorField from '../../../../components/AuthenticatorField';
import React, { useState } from 'react';
import traceLogo from '../../../../assets/brand/assets/logos/svg/trace-logo-gradient.svg';

export default function LoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  switchToSignup,
  openForgotPassword,
  initialEmail = '',
  showToast,
}) {
  const [mfaRequired, setMfaRequired] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Initialize or reset inputs whenever the modal opens
  React.useEffect(() => {
    if (isOpen) {
      setMfaRequired(false);
      const isRemembered = localStorage.getItem('eventhub_remember_me') === 'true';
      const savedEmail = localStorage.getItem('eventhub_remember_email') || '';

      if (initialEmail) {
        setEmail(initialEmail);
      } else if (isRemembered && savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      } else {
        setEmail('');
        setRememberMe(false);
      }
      // Password is always kept empty for security
      setPassword('');
      setShowPassword(false);
    }
  }, [isOpen, initialEmail]);

  const handleClose = () => {
    const isRemembered = localStorage.getItem('eventhub_remember_me') === 'true';
    if (!isRemembered) {
      setEmail('');
    }
    setPassword('');
    setShowPassword(false);
    onClose();
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      showToast('Please enter a valid email address (e.g. name@domain.com).', 'error');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password,
          mfaCode: e.currentTarget.elements.namedItem('mfaCode')?.value || undefined }),
      });

      const result = await response.json();
      if (result.mfaRequired) setMfaRequired(true);

      if (result.success && result.data) {
        if (result.data.user) {
          localStorage.setItem('eventhub_user', JSON.stringify({ role: result.data.user.role }));
        }
        const user = result.data.user;
        const isAdmin = Boolean(
          user.role === 'admin' ||
          user.role === 'super_admin' ||
          user.role === 'branch_admin' ||
          user.isAdmin
        );

        // Handle Remember Me for email persistence
        if (rememberMe) {
          localStorage.setItem('eventhub_remember_me', 'true');
          localStorage.setItem('eventhub_remember_email', email.trim());
        } else {
          localStorage.removeItem('eventhub_remember_me');
          localStorage.removeItem('eventhub_remember_email');
          setEmail('');
        }

        // Always clear password from state on complete
        setPassword('');
        setShowPassword(false);
        onLoginSuccess(result.data, isAdmin);
        onClose();
        if (user.mustChangePassword) {
          showToast(
            'Security notice: Please change your temporary password in Profile / Settings.',
            'warning'
          );
        } else {
          showToast(
            isAdmin
              ? `Welcome to Admin Portal, ${user.name}!`
              : `Welcome back, ${user.name}!`,
            'success'
          );
        }
      } else {
        showToast(result.message || 'Login failed', 'error');
      }
    } catch (error) {
      console.error('Login error:', error);
      showToast('Network error during login', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          width: '92%',
          borderRadius: '20px',
          padding: '2.25rem 2rem',
          boxShadow: '0 20px 40px color-mix(in srgb, var(--trace-ink) 25%, transparent)',
          background: '#ffffff',
          position: 'relative',
          border: '1px solid var(--trace-slate-200)',
        }}
      >
        {/* Close Button */}
        <button
          className="modal-close"
          onClick={handleClose}
          style={{
            top: '20px',
            right: '20px',
            background: 'var(--trace-slate-100)',
            color: 'var(--trace-slate-700)',
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <i className="fa-solid fa-xmark"></i>
        </button>

        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
            <img
              src={traceLogo}
              alt="TRACE Sri Lanka"
              className="trace-logo-img"
              loading="lazy" decoding="async"
            />
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--trace-ink)', margin: '0 0 0.35rem 0' }}>
            Welcome Back
          </h2>
          <p style={{ fontSize: '0.86rem', color: 'var(--trace-slate-500)', margin: 0, lineHeight: 1.4 }}>
            Log in to access your TRACE events, bookings & portal
          </p>
        </div>

        <form onSubmit={handleSubmit} autoComplete="off">
          {/* Email Address */}
          <div className="form-group" style={{ marginBottom: '1.15rem' }}>
            <label htmlFor="login-email" style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: 'var(--trace-slate-700)', marginBottom: '0.4rem' }}>
              Email Address *
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fa-regular fa-envelope"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--trace-slate-500)',
                  fontSize: '0.9rem',
                }}
              ></i>
              <input
                type="email"
                id="login-email"
                name="email"
                autoComplete="off"
                required
                placeholder="john.doe@example.com"
                value={email}
                onChange={(e) => { setMfaRequired(false); setEmail(e.target.value); }}
                style={{
                  width: '100%',
                  padding: '0.7rem 0.85rem 0.7rem 2.5rem',
                  fontSize: '0.88rem',
                  borderRadius: '10px',
                  border: '1px solid var(--trace-slate-300)',
                  outline: 'none',
                  background: '#ffffff',
                  color: 'var(--trace-ink)',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Password with Show/Hide Toggle */}
          <div className="form-group" style={{ marginBottom: '1.15rem' }}>
            <label htmlFor="login-password" style={{ display: 'block', fontSize: '0.82rem', fontWeight: '700', color: 'var(--trace-slate-700)', marginBottom: '0.4rem' }}>
              Password *
            </label>
            <div style={{ position: 'relative' }}>
              <i
                className="fa-solid fa-lock"
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--trace-slate-500)',
                  fontSize: '0.9rem',
                }}
              ></i>
              <input
                type={showPassword ? 'text' : 'password'}
                id="login-password"
                name="password"
                autoComplete="new-password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.7rem 2.6rem 0.7rem 2.5rem',
                  fontSize: '0.88rem',
                  borderRadius: '10px',
                  border: '1px solid var(--trace-slate-300)',
                  outline: 'none',
                  background: '#ffffff',
                  color: 'var(--trace-ink)',
                  boxSizing: 'border-box',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--trace-slate-500)',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  padding: 0,
                }}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          {/* Remember Me & Options Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.35rem',
              fontSize: '0.82rem',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--trace-slate-700)', cursor: 'pointer', fontWeight: '600' }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRememberMe(checked);
                  if (!checked) {
                    localStorage.removeItem('eventhub_remember_me');
                    localStorage.removeItem('eventhub_remember_email');
                  }
                }}
                style={{ accentColor: 'var(--trace-iris)', width: '15px', height: '15px' }}
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => {
                if (openForgotPassword) {
                  openForgotPassword(email.trim());
                } else {
                  showToast('Please contact TRACE IT support or check credentials.', 'info');
                }
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--trace-iris)',
                fontWeight: '700',
                cursor: 'pointer',
                fontSize: '0.82rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              Forgot Password?
            </button>
          </div>

          {/* Full-Width Gradient Action Button */}
          {mfaRequired && <AuthenticatorField />}
          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%',
              padding: '0.85rem 1rem',
              fontSize: '0.95rem',
              fontWeight: '800',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, var(--trace-iris) 0%, var(--trace-iris-700) 100%)',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px color-mix(in srgb, var(--trace-iris) 35%, transparent)',
              transition: 'all 0.2s ease',
            }}
          >
            {submitting ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i> Authenticating...
              </>
            ) : (
              <>
                <i className="fa-solid fa-right-to-bracket"></i> Log In to Account
              </>
            )}
          </button>

          {/* Footer Registration Link */}
          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--trace-slate-100)',
              textAlign: 'center',
              fontSize: '0.86rem',
              color: 'var(--trace-slate-500)',
            }}
          >
            Don't have an account?{' '}
            <button
              type="button"
              onClick={() => {
                switchToSignup();
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: 'var(--trace-iris)',
                fontWeight: '800',
                cursor: 'pointer',
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              Sign Up for Free
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
