import './index.css';
import React, { useState, useEffect } from 'react';
import { CalendarDays, History } from 'lucide-react';
import { cachedFetchJson } from '../../common/apiCache';
import HeroSectionTabs from '../../common/HeroSectionTabs';
import { ADMIN_HUB_HREF, SPA_NAVIGATE_EVENT } from '../../common/navigation';
import { useSiteLayout } from '../../common/SiteLayout';
import HeroSection from './components/HeroSection';
import UpcomingEventsPage from './components/UpcomingEventsPage';
import PastEventsSection from './components/PastEventsSection';
import { isEventPast } from './utils/eventUtils';
import ToastNotification from './components/modals/ToastNotification';
import {
  getStoredNotifications,
  addNotification,
  } from './utils/notificationUtils';

// Lazy-loaded pages (reduces initial bundle size and accelerates first page load)
const EventDetailsPage = React.lazy(() => import('./components/EventDetailsPage'));
const MyEventsPage = React.lazy(() => import('./components/MyEventsPage'));
const ProfilePage = React.lazy(() => import('./components/ProfilePage'));
const CalendarPage = React.lazy(() => import('./components/CalendarPage'));
const PastEventDetailsPage = React.lazy(() => import('./components/PastEventDetailsPage'));
const VenuesPage = React.lazy(() => import('./components/VenuesPage'));
const ChatbotAgent = React.lazy(() => import('./components/ChatbotAgent'));

// Lazy-loaded modals (only downloaded when triggered by user)
const RegistrationModal = React.lazy(() => import('./components/modals/RegistrationModal'));
const ConfirmationModal = React.lazy(() => import('./components/modals/ConfirmationModal'));
const LightboxModal = React.lazy(() => import('./components/modals/LightboxModal'));
const MyRegistrationsModal = React.lazy(() => import('./components/modals/MyRegistrationsModal'));
const LoginModal = React.lazy(() => import('./components/modals/LoginModal'));
const SignupModal = React.lazy(() => import('./components/modals/SignupModal'));
const ForgotPasswordModal = React.lazy(() => import('./components/modals/ForgotPasswordModal'));
const LogoutConfirmModal = React.lazy(() => import('./components/modals/LogoutConfirmModal'));

const TAB_TO_PATH_MAP = {
  home: '/events',
  upcoming: '/events/upcoming',
  past: '/events/past',
  all: '/events/all',
  'venues-page': '/spaces',
  'my-events': '/events/my-events',
  calendar: '/events/calendar',
  profile: '/events/profile',
  'event-details': '/events/event-details',
  'past-details': '/events/past-details',
};

const PATH_TO_TAB_MAP = {
  '/events': 'home',
  '/events/home': 'home',
  '/events/upcoming': 'upcoming',
  '/upcoming': 'upcoming',
  '/events/past': 'past',
  '/past': 'past',
  '/events/all': 'all',
  '/spaces': 'venues-page',
  '/venues': 'venues-page',
  '/events/spaces': 'venues-page',
  '/events/venues': 'venues-page',
  '/events/my-events': 'my-events',
  '/my-events': 'my-events',
  '/events/calendar': 'calendar',
  '/calendar': 'calendar',
  '/events/profile': 'profile',
  '/profile': 'profile',
  '/events/event-details': 'event-details',
  '/event-details': 'event-details',
  '/events/past-details': 'past-details',
  '/past-details': 'past-details',
};

const EVENT_LIST_TABS = [
  { id: 'upcoming', label: 'Upcoming Events' },
  { id: 'past', label: 'Past Events' },
  { id: 'all', label: 'All Events' },
];

const EVENT_STATUS_FILTERS = [
  { id: 'all', label: 'All Events' },
  { id: 'upcoming', label: 'Upcoming Events' },
  { id: 'past', label: 'Previous Events' },
];

const EVENT_LIST_HEADING_ID = 'trace-events-list';
const HERO_EVENT_TABS = [
  { id: 'past', targetId: EVENT_LIST_HEADING_ID, label: 'Past Events', icon: History },
  { id: 'upcoming', targetId: EVENT_LIST_HEADING_ID, label: 'Upcoming Events', icon: CalendarDays },
];

const isEventAdmin = (user) => ['admin', 'super_admin', 'branch_admin'].includes(user?.role);
const openEventAdmin = () => window.location.assign(ADMIN_HUB_HREF + '/events');

const getInitialTab = () => {
  // If legacy hash was entered (e.g. #spaces or #upcoming), clean it away completely
  const hash = window.location.hash || '';
  if (hash) {
    const cleanHash = hash.split('?')[0].replace(/^#\/?/, '/').replace(/\/+$/, '') || '/';
    const matched = PATH_TO_TAB_MAP[cleanHash] || PATH_TO_TAB_MAP['/' + cleanHash.replace(/^\//, '')];
    if (matched) {
      const cleanPath = TAB_TO_PATH_MAP[matched] || '/events';
      const search = window.location.search || (hash.includes('?') ? '?' + hash.split('?')[1] : '');
      window.history.replaceState({ tab: matched }, '', cleanPath + search);
      return matched;
    }
  }

  const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const matchedTab = PATH_TO_TAB_MAP[pathname] || 'home';
  const canonicalPath = TAB_TO_PATH_MAP[matchedTab] || '/events';

  // Normalize root '/' or legacy paths (e.g. '/upcoming', '/venues') to canonical '/events/...' or '/spaces'
  if (pathname !== canonicalPath) {
    window.history.replaceState({ tab: matchedTab }, '', canonicalPath + (window.location.search || ''));
  }

  return matchedTab;
};

export default function App() {
  const [events, setEvents] = useState(() => {
    try {
      const cached = localStorage.getItem('eventhub_cached_events') || sessionStorage.getItem('eventhub_cached_events');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { }
    return [];
  });
  const [activeTab, setActiveTabState] = useState(getInitialTab);
  const [eventStatus, setEventStatus] = useState('all');
  const [loading, setLoading] = useState(() => {
    try {
      const cached = localStorage.getItem('eventhub_cached_events') || sessionStorage.getItem('eventhub_cached_events');
      const parsed = cached ? JSON.parse(cached) : [];
      return !(Array.isArray(parsed) && parsed.length > 0);
    } catch {
      return true;
    }
  });

  // Selected event for full page details
  const [selectedDetailsEvent, setSelectedDetailsEvent] = useState(null);
  const [selectedPastEvent, setSelectedPastEvent] = useState(null);

  // Auth State (Pre-populated from localStorage for instantaneous 0ms session recovery)
  const [token, setToken] = useState(() => localStorage.getItem('eventhub_token') || null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const u = localStorage.getItem('eventhub_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  });

  // Modals State
  const [regEvent, setRegEvent] = useState(null);
  const [confData, setConfData] = useState(null);
  const [lightboxData, setLightboxData] = useState(null); // { event, index }
  const [showMyRegs, setShowMyRegs] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [loginPrefillEmail, setLoginPrefillEmail] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Toast State
  const [toast, setToast] = useState({ visible: false, message: '', type: 'info', onAction: null, actionText: null });

  // In-App Notification Center State
  const [notifications, setNotifications] = useState(() => getStoredNotifications());
  const _unreadCount = notifications.filter((n) => !n.read).length;

  // Custom function to update activeTab and URL Path without any '#'
  const setActiveTab = (newTab, entityId = null) => {
    setActiveTabState(newTab);
    const basePath = TAB_TO_PATH_MAP[newTab] || '/events';
    let targetUrl = basePath;
    if (entityId && (newTab === 'event-details' || newTab === 'past-details')) {
      targetUrl += `?id=${entityId}`;
    }
    if (window.location.pathname !== basePath || window.location.search !== (entityId ? `?id=${entityId}` : '') || window.location.hash) {
      window.history.pushState({ tab: newTab, previousTab: activeTab }, '', targetUrl);
      window.dispatchEvent(new CustomEvent(SPA_NAVIGATE_EVENT));
    }
    if (['home', 'upcoming', 'past', 'all', 'past-details'].includes(newTab)) {
      fetchEvents(true); // Silent background refresh
    }
  };

  // Synchronize browser URL navigation & popstate (completely without '#')
  useEffect(() => {
    // Strip any '#' on load if present
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    const handleLocationChange = () => {
      const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
      if (
        !PATH_TO_TAB_MAP[pathname] &&
        !pathname.startsWith('/events') &&
        !pathname.startsWith('/spaces') &&
        !pathname.startsWith('/venues')
      ) {
        return;
      }
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      const search = window.location.search || '';
      if (search.includes('forgot-password') || search.includes('reset-password') || pathname.includes('reset-password')) {
        setShowForgotPassword(true);
      }
      const targetTab = PATH_TO_TAB_MAP[pathname] || 'home';
      const canonicalPath = TAB_TO_PATH_MAP[targetTab] || '/events';
      if (pathname !== canonicalPath) {
        window.history.replaceState({ tab: targetTab }, '', canonicalPath + search);
      }
      setActiveTabState(targetTab);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Listen for instant event update broadcasts across the app and browser tabs
  useEffect(() => {
    const applyLiveEventUpdate = (updated) => {
      if (!updated) return;
      const targetId = String(updated._id || updated.id || '');
      if (updated.deleted && targetId) {
        setEvents((prev) => {
          const filtered = prev.filter((evt) => String(evt._id || evt.id) !== targetId);
          try {
            localStorage.setItem('eventhub_cached_events', JSON.stringify(filtered));
            sessionStorage.setItem('eventhub_cached_events', JSON.stringify(filtered));
          } catch { }
          return filtered;
        });
        setSelectedPastEvent((prev) => (String(prev?._id || prev?.id) === targetId ? null : prev));
        setSelectedDetailsEvent((prev) => (String(prev?._id || prev?.id) === targetId ? null : prev));
      } else if (targetId) {
        setEvents((prev) => {
          const exists = prev.some((evt) => String(evt._id || evt.id) === targetId);
          if (!exists) {
            showToast(
              `🔔 New Event Announced: "${updated.title}"! Check it out!`,
              'info',
              () => openEventDetails(updated),
              'View Event'
            );
            const updatedNotifs = addNotification({
              type: 'event',
              title: 'New Event Announced!',
              message: `"${updated.title}" has just been published for ${updated.location || 'TRACE'}. Register now!`,
              meta: { eventId: updated._id || targetId },
            });
            setNotifications(updatedNotifs);
          }
          const updatedList = exists
            ? prev.map((evt) => (String(evt._id || evt.id) === targetId ? { ...evt, ...updated } : evt))
            : [updated, ...prev];
          try {
            localStorage.setItem('eventhub_cached_events', JSON.stringify(updatedList));
            sessionStorage.setItem('eventhub_cached_events', JSON.stringify(updatedList));
          } catch { }
          return updatedList;
        });
        setSelectedPastEvent((prev) =>
          String(prev?._id || prev?.id) === targetId ? { ...prev, ...updated } : prev
        );
        setSelectedDetailsEvent((prev) =>
          String(prev?._id || prev?.id) === targetId ? { ...prev, ...updated } : prev
        );
      }
      fetchEvents(true);
    };

    const handleBookingCreated = (e) => {
      const booking = e?.detail;
      if (!booking) return;
      const isAdmin = isEventAdmin(currentUser);
      if (isAdmin) {
        showToast(
          `📥 New Space Booking: ${booking.name} requested "${booking.venueName || 'Workspace'}"!`,
          'info',
          openEventAdmin,
          'Dashboard'
        );
      }
      const updatedNotifs = addNotification({
        type: 'booking',
        title: 'New Space Booking Inquiry',
        message: `${booking.name} requested "${booking.venueName || 'Workspace'}" (${booking.branch || 'TRACE'}). Ref: ${booking.bookingRef || 'Pending'}`,
        meta: { bookingRef: booking.bookingRef },
      });
      setNotifications(updatedNotifs);
    };

    const handleRegistrationCreated = (e) => {
      const reg = e?.detail;
      if (!reg) return;
      const isAdmin = isEventAdmin(currentUser);
      if (isAdmin) {
        showToast(
          `🎟️ New Event Attendee: ${reg.name} registered for "${reg.eventTitle || 'Event'}"!`,
          'success',
          openEventAdmin,
          'Registrations'
        );
      }
      const updatedNotifs = addNotification({
        type: 'registration',
        title: 'New Event Attendee Registered',
        message: `${reg.name} (${reg.email}) registered for "${reg.eventTitle || 'Event'}".`,
        meta: { ticketId: reg.ticketId, eventId: reg.eventId },
      });
      setNotifications(updatedNotifs);
    };

    const handleNotifUpdate = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setNotifications(e.detail);
      } else {
        setNotifications(getStoredNotifications());
      }
    };

    const handleCustomEvent = (e) => applyLiveEventUpdate(e.detail);
    window.addEventListener('eventhub_events_updated', handleCustomEvent);
    window.addEventListener('eventhub_booking_created', handleBookingCreated);
    window.addEventListener('eventhub_registration_created', handleRegistrationCreated);
    window.addEventListener('eventhub_notifications_updated', handleNotifUpdate);

    let bc = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('eventhub_channel');
        bc.onmessage = (msg) => {
          if (msg.data?.type === 'EVENT_UPDATED') {
            applyLiveEventUpdate(msg.data.detail);
          } else if (msg.data?.type === 'BOOKING_CREATED') {
            handleBookingCreated({ detail: msg.data.detail });
          } else if (msg.data?.type === 'REGISTRATION_CREATED') {
            handleRegistrationCreated({ detail: msg.data.detail });
          } else if (msg.data?.type === 'NOTIFICATIONS_UPDATED') {
            setNotifications(msg.data.list);
          }
        };
      } catch { }
    }

    const handleStorage = (e) => {
      if (e.key === 'eventhub_last_event_update' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.detail) applyLiveEventUpdate(parsed.detail);
        } catch { }
      } else if (e.key === 'eventhub_last_booking_create' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.detail) handleBookingCreated({ detail: parsed.detail });
        } catch { }
      } else if (e.key === 'eventhub_last_registration_create' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.detail) handleRegistrationCreated({ detail: parsed.detail });
        } catch { }
      } else if (e.key === 'eventhub_notifications_list' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setNotifications(parsed);
        } catch { }
      }
    };
    window.addEventListener('storage', handleStorage);

    const handleVenueCustomEvent = () => prefetchVenues();
    window.addEventListener('eventhub_venues_updated', handleVenueCustomEvent);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchEvents(true);
        prefetchVenues();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('eventhub_events_updated', handleCustomEvent);
      window.removeEventListener('eventhub_booking_created', handleBookingCreated);
      window.removeEventListener('eventhub_registration_created', handleRegistrationCreated);
      window.removeEventListener('eventhub_notifications_updated', handleNotifUpdate);
      window.removeEventListener('eventhub_venues_updated', handleVenueCustomEvent);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (bc) bc.close();
    };
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (message, type = 'info', onAction = null, actionText = null) => {
    setToast({ visible: true, message, type, onAction, actionText });
    setTimeout(() => {
      setToast({ visible: false, message: '', type: 'info', onAction: null, actionText: null });
    }, 5500);
  };

  const fetchEvents = async (silent = false, bustCache = false) => {
    if (!silent && events.length === 0) {
      setLoading(true);
    }
    try {
      const result = await cachedFetchJson('/api/events', {
        ttlMs: 60000,
        bustCache,
        onRevalidate: (fresh) => {
          if (fresh.success && Array.isArray(fresh.data)) {
            setEvents(fresh.data);
            try {
              localStorage.setItem('eventhub_cached_events', JSON.stringify(fresh.data));
              sessionStorage.setItem('eventhub_cached_events', JSON.stringify(fresh.data));
            } catch { }
          }
        },
      });
      if (result.success && Array.isArray(result.data)) {
        setEvents(result.data);
        try {
          localStorage.setItem('eventhub_cached_events', JSON.stringify(result.data));
          sessionStorage.setItem('eventhub_cached_events', JSON.stringify(result.data));
        } catch { }
      } else if (!silent && events.length === 0) {
        showToast(result.message || 'Failed to load events', 'error');
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      if (!silent && events.length === 0) showToast('Failed to connect to event server', 'error');
    } finally {
      setLoading(false);
    }
  };

  const prefetchVenues = async () => {
    try {
      const data = await cachedFetchJson('/api/venues', { ttlMs: 60000 });
      if (data.success && Array.isArray(data.data)) {
        sessionStorage.setItem('eventhub_cached_venues', JSON.stringify(data.data));
      }
    } catch { }
  };

  const checkAuthStatus = async (authToken) => {
    if (!authToken) {
      setCurrentUser(null);
      return;
    }
    try {
      let response = await fetch('/api/auth/me', {
        credentials: 'include',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (response.status === 401) {
        const storedRefresh = localStorage.getItem('eventhub_refresh_token');
        const refreshRes = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(storedRefresh ? { refreshToken: storedRefresh } : {}),
        });
        const refreshData = await refreshRes.json().catch(() => null);
        if (refreshRes.ok && refreshData?.success && refreshData?.data?.token) {
          const freshToken = refreshData.data.token;
          setToken(freshToken);
          localStorage.setItem('eventhub_token', freshToken);
          if (refreshData.data.refreshToken) {
            localStorage.setItem('eventhub_refresh_token', refreshData.data.refreshToken);
          }
          response = await fetch('/api/auth/me', {
            credentials: 'include',
            headers: { Authorization: `Bearer ${freshToken}` },
          });
        }
      }
      const result = await response.json();
      if (result.success && result.data) {
        setCurrentUser(result.data);
      } else {
        setToken(null);
        setCurrentUser(null);
        localStorage.removeItem('eventhub_token');
        localStorage.removeItem('eventhub_refresh_token');
      }
    } catch (error) {
      console.error('Auth verification error:', error);
      setToken(null);
      setCurrentUser(null);
      localStorage.removeItem('eventhub_token');
      localStorage.removeItem('eventhub_refresh_token');
    }
  };

  useEffect(() => {
    fetchEvents(events.length > 0);
    prefetchVenues();
    checkAuthStatus(token);
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAuthSuccess = (data) => {
    setToken(data.token);
    setCurrentUser(data.user);
    localStorage.setItem('eventhub_token', data.token);
    if (data.refreshToken) {
      localStorage.setItem('eventhub_refresh_token', data.refreshToken);
    }
    try {
      localStorage.setItem('eventhub_user', JSON.stringify(data.user));
    } catch { }

    if (isEventAdmin(data.user)) window.location.assign(ADMIN_HUB_HREF);
  };

  const promptLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(false);
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    fetch('/api/academy/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setToken(null);
    setCurrentUser(null);
    localStorage.removeItem('eventhub_token');
    localStorage.removeItem('eventhub_refresh_token');
    localStorage.removeItem('eventhub_user');
    try {
      sessionStorage.removeItem('eventhub_admin_cached_bookings');
      sessionStorage.removeItem('eventhub_admin_cached_events');
      sessionStorage.removeItem('eventhub_admin_cached_registrations');
      sessionStorage.removeItem('eventhub_admin_cached_users');
    } catch { }
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Logged out successfully.', 'info');
  };

  const openEventDetails = (evt) => {
    setSelectedDetailsEvent(evt);
    if (evt?._id) {
      sessionStorage.setItem('eventhub_details_event_id', evt._id);
      setActiveTab('event-details', evt._id);
    } else {
      setActiveTab('event-details');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPastEvent = (event) => {
    setSelectedPastEvent(event);
    if (event?._id) sessionStorage.setItem('eventhub_past_event_id', event._id);
    setActiveTab('past-details', event?._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectEventFromList = (event) => {
    if (isEventPast(event)) {
      openPastEvent(event);
    } else {
      openEventDetails(event);
    }
  };

  const returnToEventList = (fallbackTab) => {
    const previousTab = window.history.state?.previousTab;
    setActiveTab(previousTab === 'home' || previousTab === 'all' ? previousTab : fallbackTab);
  };

  const goToEventList = (event, tab) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  const _handleNotificationClick = async (notif) => {
    if (!notif) return;
    if (notif.meta?.eventId) {
      let targetEvt = events.find((e) => String(e._id || e.id) === String(notif.meta.eventId));
      if (!targetEvt) {
        try {
          const res = await fetch(`/api/events/${notif.meta.eventId}`);
          const d = await res.json();
          if (d.success && d.data) targetEvt = d.data;
        } catch {}
      }
      if (targetEvt) {
        openEventDetails(targetEvt);
        return;
      }
      setActiveTab('upcoming');
      return;
    }

    if (notif.meta?.bookingRef || notif.type === 'booking') {
      const isAdmin = isEventAdmin(currentUser);
      if (isAdmin) {
        openEventAdmin();
      } else {
        setActiveTab('venues-page');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (notif.type === 'registration') {
      const isAdmin = isEventAdmin(currentUser);
      if (isAdmin) {
        openEventAdmin();
      } else {
        setActiveTab('my-events');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (notif.type === 'reminder') {
      setActiveTab('my-events');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const checkUpcomingEventReminders = async (user) => {
    if (!user?.email) return;
    const sessionKey = `eventhub_reminded_check_${user.email}`;
    if (sessionStorage.getItem(sessionKey)) return;

    try {
      const authToken = token || localStorage.getItem('eventhub_token');
      if (!authToken) return;
      const res = await fetch(`/api/registrations/user/${encodeURIComponent(user.email.trim())}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        for (const reg of data.data) {
          const evt = reg.eventId;
          if (!evt || typeof evt !== 'object' || !evt.date) continue;
          const evtDateStr =
            typeof evt.date === 'string'
              ? evt.date.split('T')[0]
              : new Date(evt.date).toISOString().split('T')[0];

          const isToday = evtDateStr === todayStr;
          const isTomorrow = evtDateStr === tomorrowStr;

          if (isToday || isTomorrow) {
            const timeLabel = isToday ? 'TODAY' : 'TOMORROW';
            showToast(
              `⏰ Event Reminder: "${evt.title}" is happening ${timeLabel} at ${evt.time || '10:00 AM'}!`,
              'warning',
              () => openEventDetails(evt),
              'View Event'
            );
            const updatedNotifs = addNotification({
              type: 'reminder',
              title: `Upcoming Event (${timeLabel})`,
              message: `Reminder: You have registered for "${evt.title}" happening ${timeLabel} at ${evt.time || 'scheduled time'} (${evt.location || 'TRACE'}).`,
              meta: { eventId: evt._id },
            });
            setNotifications(updatedNotifs);
            break;
          }
        }
        sessionStorage.setItem(sessionKey, 'true');
      }
    } catch (err) {
      console.warn('Upcoming reminder check notice:', err);
    }
  };

  useEffect(() => {
    if (currentUser?.email) {
      checkUpcomingEventReminders(currentUser);
    }
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const siteLayout = useSiteLayout();

  useEffect(() => {
    if (!siteLayout) return;
    const isAdmin = ['admin', 'super_admin', 'branch_admin'].includes(currentUser?.role);
    const goToTab = (tab) => {
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleNavigate = (event, key) => {
      if (key !== 'events' && key !== 'spaces') return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goToTab(key === 'events' ? 'home' : 'venues-page');
    };

    const actions = [];
    if (currentUser) {
      if (isAdmin) {
        actions.push({ label: 'Admin', onClick: openEventAdmin });
      } else {
        actions.push(
          { label: 'My Events', onClick: () => goToTab('my-events') },
          { label: 'Calendar', onClick: () => goToTab('calendar') },
        );
      }
      actions.push(
        { label: 'Profile', onClick: () => goToTab('profile') },
        { label: 'Log Out', onClick: promptLogout },
      );
    }

    siteLayout.setNavOverrides({
      activeKey: activeTab === 'venues-page' ? 'spaces' : 'events',
      fixed: true,
      actions,
      onNavigate: handleNavigate,
    });
    document.title = activeTab === 'venues-page' ? 'Spaces | TRACE Sri Lanka' : 'Events | TRACE Sri Lanka';
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [siteLayout, activeTab, currentUser]);

  const isEventList = EVENT_LIST_TABS.some(({ id }) => id === activeTab);
  const eventNavigation = (
    <nav className="event-list-tabs" aria-label="Browse events">
      {EVENT_LIST_TABS.map(({ id, label }) => (
        <a
          key={id}
          href={TAB_TO_PATH_MAP[id]}
          aria-current={activeTab === id ? 'page' : undefined}
          onClick={(event) => goToEventList(event, id)}
        >
          {label}
        </a>
      ))}
    </nav>
  );

  return (
    <div className="app-root">
      <main className={`main-content ${activeTab === 'home' ? 'is-home' : 'has-nav-offset'}`}>
        {isEventList && (
          <div className="event-list-heading">
            <h1>Events</h1>
            {eventNavigation}
          </div>
        )}

        {activeTab === 'home' && (
          <>
            <HeroSection>
              <HeroSectionTabs label="Event sections" sections={HERO_EVENT_TABS} onSelect={setEventStatus} />
            </HeroSection>
            <UpcomingEventsPage
              events={events}
              loading={loading}
              eventStatus={eventStatus}
              onSelectEvent={selectEventFromList}
              currentUser={currentUser}
            >
              <h2 id={EVENT_LIST_HEADING_ID} className="event-status-heading trace-hero-section-target" tabIndex={-1}>
                TRACE Events
              </h2>
              <div className="event-status-filters" role="group" aria-label="Filter events by status">
                {EVENT_STATUS_FILTERS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={eventStatus === id}
                    onClick={() => setEventStatus(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </UpcomingEventsPage>
          </>
        )}

        {(activeTab === 'upcoming' || activeTab === 'all') && (
          <UpcomingEventsPage
            key={activeTab}
            events={events}
            loading={loading}
            eventStatus={activeTab}
            onSelectEvent={selectEventFromList}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'past' && (
          <PastEventsSection
            events={events}
            loading={loading}
            setActiveTab={setActiveTab}
            isFullView={true}
            onSelectPastEvent={openPastEvent}
          />
        )}

        <React.Suspense
          fallback={
            <div style={{ padding: '5rem 0', textAlign: 'center', color: 'var(--trace-iris)' }}>
              <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2.5rem', marginBottom: '1rem', display: 'block' }}></i>
              <span style={{ color: 'var(--trace-slate-500)', fontSize: '0.95rem', fontWeight: '500' }}>Loading view...</span>
            </div>
          }
        >
          {activeTab === 'past-details' && (
            <PastEventDetailsPage
              event={selectedPastEvent}
              onBack={() => returnToEventList('past')}
              showToast={showToast}
              onOpenGalleryLightbox={(evt, index) => setLightboxData({ event: evt, index })}
            />
          )}

          {activeTab === 'event-details' && (
            <EventDetailsPage
              event={selectedDetailsEvent}
              onBack={() => returnToEventList('upcoming')}
              currentUser={currentUser}
              onRegistrationSuccess={() => {
                fetchEvents();
              }}
              onOpenMyEvents={() => setActiveTab('my-events')}
              onOpenCalendar={() => {
                setActiveTab('calendar');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              showToast={showToast}
            />
          )}

          {activeTab === 'my-events' && (
            <MyEventsPage
              currentUser={currentUser}
              onViewEvent={openEventDetails}
              onOpenCalendar={() => {
                setActiveTab('calendar');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              showToast={showToast}
              openLoginModal={() => setShowLogin(true)}
            />
          )}

          {activeTab === 'profile' && (
            <ProfilePage
              token={token}
              currentUser={currentUser}
              setCurrentUser={setCurrentUser}
              logout={promptLogout}
              showToast={showToast}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarPage
              currentUser={currentUser}
              onSelectEvent={openEventDetails}
              onOpenUpcoming={() => setActiveTab('upcoming')}
              showToast={showToast}
              openLoginModal={() => setShowLogin(true)}
            />
          )}

          {activeTab === 'venues-page' && (
            <VenuesPage showToast={showToast} />
          )}

        </React.Suspense>
      </main>

      {/* Modals - Async Lazy-Loaded and Conditionally Mounted */}
      <React.Suspense fallback={null}>
        {Boolean(regEvent) && (
          <RegistrationModal
            isOpen={true}
            onClose={() => setRegEvent(null)}
            event={regEvent}
            currentUser={currentUser}
            onSuccess={(data) => {
              setConfData(data);
              fetchEvents(); // refresh counts
            }}
            showToast={showToast}
          />
        )}

        {Boolean(confData) && (
          <ConfirmationModal
            isOpen={true}
            onClose={() => setConfData(null)}
            registrationData={confData}
            showToast={showToast}
          />
        )}

        {Boolean(lightboxData) && (
          <LightboxModal
            isOpen={true}
            onClose={() => setLightboxData(null)}
            event={lightboxData?.event}
            initialIndex={lightboxData?.index || 0}
          />
        )}

        {showMyRegs && (
          <MyRegistrationsModal
            isOpen={true}
            onClose={() => setShowMyRegs(false)}
            showToast={showToast}
          />
        )}

        {showLogin && (
          <LoginModal
            isOpen={true}
            onClose={() => setShowLogin(false)}
            onLoginSuccess={handleAuthSuccess}
            initialEmail={loginPrefillEmail}
            openForgotPassword={(prefillEmail) => {
              setShowLogin(false);
              setForgotPasswordEmail(prefillEmail || '');
              setShowForgotPassword(true);
            }}
            switchToSignup={() => {
              setShowLogin(false);
              setShowSignup(true);
            }}
            showToast={showToast}
          />
        )}

        {showForgotPassword && (
          <ForgotPasswordModal
            isOpen={true}
            onClose={() => setShowForgotPassword(false)}
            initialEmail={forgotPasswordEmail}
            switchToLogin={(prefillEmail) => {
              setShowForgotPassword(false);
              setLoginPrefillEmail(prefillEmail || '');
              setShowLogin(true);
            }}
            showToast={showToast}
          />
        )}

        {showSignup && (
          <SignupModal
            isOpen={true}
            onClose={() => setShowSignup(false)}
            onSignupSuccess={handleAuthSuccess}
            switchToLogin={() => {
              setShowSignup(false);
              setShowLogin(true);
            }}
            showToast={showToast}
          />
        )}

        {showLogoutConfirm && (
          <LogoutConfirmModal
            isOpen={true}
            onClose={() => setShowLogoutConfirm(false)}
            onConfirm={confirmLogout}
            userName={currentUser?.name}
          />
        )}

        {/* Global AI Chatbot Agent */}
        <ChatbotAgent currentUser={currentUser} setActiveTab={setActiveTab} events={events} />
      </React.Suspense>

      {/* Global Interactive Toast Notification Container */}
      <ToastNotification toast={toast} />
    </div>
  );
}
