import DeviceSessions from '../../components/DeviceSessions';
import AuthenticatorField from '../../components/AuthenticatorField';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  LockKeyhole,
  LogOut,
  Mail,
  Newspaper,
} from 'lucide-react';
import { ADMIN_HUB_HREF, getLegacyAdminHref } from '../../routes/navigation';
import traceLogo from '../../assets/brand/assets/logos/svg/trace-logo-gradient.svg';
import { ToastProvider, toast } from '../../features/academy/context/ToastContext';
import { clearAdminSessions, restoreAdminSessions, signInToAdmin, storeAdminSessions } from '../../features/admin/adminSession';
import '../../styles/tailwind-modules.css';
import '../../features/events/index.css';
import '../../features/admin/index.css';

const EventDashboard = lazy(() => import('./events/AdminDashboardPage'));
const BlogManager = lazy(() => import('../../features/blog/admin/AdminBlogTab'));
const ContactMessages = lazy(() => import('./academy/AdminContactMessages'));
const AcademyLayout = lazy(() => import('../../layouts/AdminLayout'));
const AcademyDashboard = lazy(() => import('./academy/AdminDashboard'));
const AcademyPrograms = lazy(() => import('./academy/AdminPrograms'));
const AcademyWorkshops = lazy(() => import('./academy/AdminWorkshops'));
const AcademyFacilitators = lazy(() => import('./academy/AdminFacilitators'));
const AcademyRegistrations = lazy(() => import('./academy/AdminRegistrations'));
const AcademyParticipants = lazy(() => import('./academy/AdminParticipants'));
const AcademySettings = lazy(() => import('./academy/AdminSettings'));

const SECTIONS = [
  { path: 'academy', label: 'Innovation Academy', description: 'Programs, workshops, participants and registrations', Icon: GraduationCap, scope: 'academy' },
  { path: 'events', label: 'Events & Spaces', description: 'Events, venues, bookings and attendees', Icon: CalendarDays, scope: 'events' },
  { path: 'blog', label: 'Blog', description: 'Create, edit and publish blog posts', Icon: Newspaper, scope: 'events' },
  { path: 'contact-messages', label: 'Contact Messages', description: 'Read and reply to inquiries sent through Contact Us', Icon: Mail, scope: 'academy' },
];

const EMPTY_SESSIONS = { events: null, academy: null };

function showAdminToast(message, type = 'info') {
  (toast[type] || toast.info)(message);
}

function AdminSignIn({ scope, onSignIn, showBackToWorkspaces = false }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError('');
    setIsSubmitting(true);
    try {
      const fields = new FormData(event.currentTarget);
      const verified = await signInToAdmin({
        email: fields.get('email').trim(),
        password: fields.get('password'),
        ...(challenge && { mfaCode: fields.get('mfaCode') }),
      }, challenge || scope);

      if (active.current) {
        if (verified.events || verified.academy) onSignIn(verified);
        else if (verified.challenge) {
          setChallenge(verified.challenge);
          if (challenge) setError('Enter a fresh authenticator code and try again.');
        } else {
          setChallenge(null);
          setError('Sign-in failed. Check your credentials and administrator access for this section.');
        }
      }
    } catch {
      if (active.current) setError('Unable to sign in. Please try again.');
    } finally {
      if (active.current) setIsSubmitting(false);
    }
  };

  return (
    <div className="trace-admin-auth-stage">
      <div className="trace-admin-sign-in-card">
        <div className="trace-spectrum-bar" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>

        <form className="trace-admin-sign-in" onSubmit={submit}>
          {challenge && (
            <h2>Verify your {challenge === 'events' ? 'Events' : 'Academy'} sign-in</h2>
          )}

          <div className="trace-admin-field" hidden={!!challenge}>
            <label htmlFor="hub-admin-email">Email address</label>
            <div className="trace-admin-input-wrap">
              <Mail size={17} className="trace-admin-input-icon" aria-hidden="true" />
              <input
                hidden={!!challenge}
                id="hub-admin-email"
                name="email"
                type="email"
                placeholder="admin@trace.lk"
                autoComplete="username"
                required
                readOnly={isSubmitting || !!challenge}
              />
            </div>
          </div>

          <div className="trace-admin-field" hidden={!!challenge}>
            <label htmlFor="hub-admin-password">Password</label>
            <div className="trace-admin-input-wrap">
              <Lock size={17} className="trace-admin-input-icon" aria-hidden="true" />
              <input
                hidden={!!challenge}
                id="hub-admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                readOnly={isSubmitting || !!challenge}
              />
              <button
                type="button"
                className="trace-admin-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={challenge ? -1 : 0}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {challenge && (
            <div className="trace-admin-mfa-wrap">
              <AuthenticatorField />
            </div>
          )}

          {error && (
            <div className="trace-admin-sign-in__error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="trace-admin-submit-btn" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 size={17} className="trace-admin-spin" aria-hidden="true" />
                <span>{challenge ? 'Verifying…' : 'Signing in…'}</span>
              </>
            ) : (
              <>
                <span>{challenge ? 'Verify & continue' : 'Sign in to workspace'}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </>
            )}
          </button>

          {challenge && (
            <button
              type="button"
              className="trace-admin-secondary-btn"
              disabled={isSubmitting}
              onClick={() => { setChallenge(null); setError(''); }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to sign-in</span>
            </button>
          )}

          <div className="trace-admin-sign-in__footer">
            {showBackToWorkspaces ? (
              <Link to="/" className="trace-admin-back-link">
                <ArrowLeft size={14} aria-hidden="true" />
                <span>All workspaces</span>
              </Link>
            ) : (
              <span className="trace-admin-security-note">
                <LockKeyhole size={14} aria-hidden="true" />
                <span>Secured TRACE Expert City admin session</span>
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminPortal() {
  const { pathname } = useLocation();
  const [sessions, setSessions] = useState(null);

  useEffect(() => {
    let active = true;
    let request = 0;
    const verify = async () => {
      const latest = ++request;
      const result = await restoreAdminSessions().catch(() => EMPTY_SESSIONS);
      if (active && latest === request) setSessions(result);
    };
    const syncSessions = (event) => {
      if (event.key === null || event.key === 'eventhub_user' || event.key === 'trace_user') {
        setSessions(null);
        verify();
      }
    };
    verify();
    window.addEventListener('storage', syncSessions);
    return () => {
      active = false;
      window.removeEventListener('storage', syncSessions);
    };
  }, []);

  const addSessions = (verified) => {
    storeAdminSessions(verified);
    setSessions((previous) => ({ ...previous, ...verified }));
  };
  const signOut = async () => {
    if (await clearAdminSessions()) setSessions(EMPTY_SESSIONS);
    else showAdminToast('Sign-out could not be confirmed. Please retry.', 'error');
  };
  const hasAccess = Boolean(sessions?.events || sessions?.academy);
  const showOverview = hasAccess && pathname === '/';
  const adminName = sessions?.events?.user?.name || sessions?.academy?.user?.name;

  const showWorkspace = (path, content) => {
    const { scope } = SECTIONS.find((section) => section.path === path);
    return sessions[scope] ? content : (
      <AdminSignIn
        key={path}
        scope={scope}
        onSignIn={addSessions}
        showBackToWorkspaces={hasAccess}
      />
    );
  };

  return (
    <div className="trace-admin-hub tw-module">
      <header className={`trace-admin-header${showOverview || !hasAccess ? ' trace-admin-header--overview' : ''}`}>
        <Link to="/" className="trace-admin-brand">
          <img src={traceLogo} alt="TRACE" width={72} height={43} />
          <span>Admin Portal</span>
        </Link>
        {hasAccess ? (
          <>
            <nav aria-label="Admin sections">
              {SECTIONS.map(({ path, label }) => <NavLink key={path} to={`/${path}`}>{label}</NavLink>)}
            </nav>
            <button type="button" onClick={signOut}>
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </>
        ) : (
          <a href="/home" className="trace-admin-site-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to TRACE</span>
          </a>
        )}
      </header>

      <div className="trace-admin-workspace">
        {sessions === null ? <p className="trace-admin-loading" role="status">Checking admin access…</p> : (
          <Suspense fallback={<p className="trace-admin-loading" role="status">Loading workspace…</p>}>
            <Routes>
              <Route index element={hasAccess ? (
                <main className="trace-admin-overview">
                  <div className="trace-admin-overview-intro">
                    <h1>Admin workspaces</h1>
                    {adminName && <p>Signed in as <strong>{adminName}</strong></p>}
                  </div>
                  <div className="trace-admin-cards">
                    {SECTIONS.map(({ path, label, description, Icon, scope }) => (
                      <Link className="trace-admin-card" key={path} to={path} data-workspace={path}>
                        <span className="trace-admin-card-icon">
                          <Icon size={24} aria-hidden="true" />
                        </span>
                        <h2>{label}</h2>
                        <p>{description}</p>
                        <span className="trace-admin-card-action">
                          {sessions[scope] ? (
                            <>Open workspace <ArrowUpRight size={16} aria-hidden="true" /></>
                          ) : (
                            <>Sign in <LockKeyhole size={15} aria-hidden="true" /></>
                          )}
                        </span>
                      </Link>
                    ))}
                  </div>
                  {sessions.events && <DeviceSessions scope="events" />}
                  {sessions.academy && <DeviceSessions scope="academy" />}
                </main>
              ) : <AdminSignIn onSignIn={addSessions} />} />
              <Route path="events" element={showWorkspace('events', (
                <div className="app-root trace-admin-events">
                  <EventDashboard currentUser={sessions.events?.user} logout={signOut} showToast={showAdminToast} />
                </div>
              ))} />
              <Route path="blog" element={showWorkspace('blog', (
                <main className="app-root trace-admin-content">
                  <BlogManager showToast={showAdminToast} />
                </main>
              ))} />
              <Route path="contact-messages" element={showWorkspace('contact-messages', (
                <main className="trace-admin-content"><ContactMessages /></main>
              ))} />
              <Route path="academy" element={showWorkspace('academy', <AcademyLayout />)}>
                <Route index element={<AcademyDashboard />} />
                <Route path="programs" element={<AcademyPrograms />} />
                <Route path="workshops" element={<AcademyWorkshops />} />
                <Route path="facilitators" element={<AcademyFacilitators />} />
                <Route path="registrations" element={<AcademyRegistrations />} />
                <Route path="participants" element={<AcademyParticipants />} />
                <Route path="settings" element={<AcademySettings />} />
                <Route path="*" element={<Navigate to="/academy" replace />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}
      </div>
    </div>
  );
}

export default function AdminHub() {
  const destination = getLegacyAdminHref(window.location.pathname);

  useEffect(() => {
    if (destination) window.location.replace(destination);
  }, [destination]);

  if (destination) return <p className="trace-admin-loading" role="status">Opening the admin portal…</p>;

  return (
    <BrowserRouter basename={ADMIN_HUB_HREF}>
      <ToastProvider>
        <AdminPortal />
      </ToastProvider>
    </BrowserRouter>
  );
}
