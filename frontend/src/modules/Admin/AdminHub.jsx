import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, GraduationCap, LockKeyhole, LogOut, Mail, Newspaper } from 'lucide-react';
import { ADMIN_HUB_HREF, getLegacyAdminHref } from '../../common/navigation';
import traceLogo from '../../../../TRACE_Complete_Branding/assets/logos/svg/trace-logo-gradient.svg';
import { ToastProvider, toast } from '../Innovation-Academy/context/ToastContext';
import { clearAdminSessions, restoreAdminSessions, signInToAdmin, storeAdminSessions } from './adminSession';
import '../../common/tailwind-modules.css';
import '../event-and-space/index.css';
import './index.css';

const EventDashboard = lazy(() => import('../event-and-space/components/AdminDashboardPage'));
const BlogManager = lazy(() => import('../Blog-Page/admin/AdminBlogTab'));
const ContactMessages = lazy(() => import('../Innovation-Academy/pages/admin/AdminContactMessages'));
const AcademyLayout = lazy(() => import('../Innovation-Academy/components/admin/AdminLayout'));
const AcademyDashboard = lazy(() => import('../Innovation-Academy/pages/admin/AdminDashboard'));
const AcademyPrograms = lazy(() => import('../Innovation-Academy/pages/admin/AdminPrograms'));
const AcademyWorkshops = lazy(() => import('../Innovation-Academy/pages/admin/AdminWorkshops'));
const AcademyFacilitators = lazy(() => import('../Innovation-Academy/pages/admin/AdminFacilitators'));
const AcademyRegistrations = lazy(() => import('../Innovation-Academy/pages/admin/AdminRegistrations'));
const AcademyParticipants = lazy(() => import('../Innovation-Academy/pages/admin/AdminParticipants'));
const AcademySettings = lazy(() => import('../Innovation-Academy/pages/admin/AdminSettings'));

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

function AdminSignIn({ label, scope, onSignIn }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      }, scope);

      if (active.current) {
        if (verified.events || verified.academy) onSignIn(verified);
        else setError('Sign-in failed. Check your credentials and administrator access for this section.');
      }
    } catch {
      if (active.current) setError('Unable to sign in. Please try again.');
    } finally {
      if (active.current) setIsSubmitting(false);
    }
  };

  return (
    <form className="trace-admin-sign-in" onSubmit={submit}>
      <h2>{label ? `Sign in to ${label}` : 'Admin sign-in'}</h2>
      <label htmlFor="hub-admin-email">Email</label>
      <input id="hub-admin-email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="hub-admin-password">Password</label>
      <input id="hub-admin-password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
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
      if (event.key === null || event.key === 'eventhub_token' || event.key === 'trace_token') {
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
  const signOut = () => {
    clearAdminSessions();
    setSessions(EMPTY_SESSIONS);
  };
  const hasAccess = Boolean(sessions?.events || sessions?.academy);
  const showOverview = hasAccess && pathname === '/';
  const adminName = sessions?.events?.user?.name || sessions?.academy?.user?.name;

  const showWorkspace = (path, content) => {
    const { scope, label } = SECTIONS.find((section) => section.path === path);
    return sessions[scope] ? content : <AdminSignIn key={path} label={label} scope={scope} onSignIn={addSessions} />;
  };

  return (
    <div className="trace-admin-hub tw-module">
      <header className={`trace-admin-header${showOverview ? ' trace-admin-header--overview' : ''}`}>
        <Link to="/" className="trace-admin-brand">
          {showOverview ? (
            <>
              <img src={traceLogo} alt="TRACE" width={72} height={43} />
              <span>Admin Portal</span>
            </>
          ) : 'TRACE Admin Portal'}
        </Link>
        {hasAccess && (
          <>
            <nav aria-label="Admin sections">
              {SECTIONS.map(({ path, label }) => <NavLink key={path} to={`/${path}`}>{label}</NavLink>)}
            </nav>
            <button type="button" onClick={signOut}>
              {showOverview && <LogOut size={15} aria-hidden="true" />}
              Sign out
            </button>
          </>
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
                </main>
              ) : <AdminSignIn onSignIn={addSessions} />} />
              <Route path="events" element={showWorkspace('events', (
                <div className="app-root trace-admin-events">
                  <EventDashboard currentUser={sessions.events?.user} token={sessions.events?.token} logout={signOut} showToast={showAdminToast} />
                </div>
              ))} />
              <Route path="blog" element={showWorkspace('blog', (
                <main className="app-root trace-admin-content">
                  <BlogManager token={sessions.events?.token} showToast={showAdminToast} />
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
