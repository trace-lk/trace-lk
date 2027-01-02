import { authService } from '../academy/services/api';
import { sessionFetch } from '../../services/session';

const EVENT_ROLES = new Set(['admin', 'super_admin', 'branch_admin']);

async function eventAuth(path, options = {}) {
  const response = await sessionFetch('/api/auth/' + path, options);
  if (path === 'login' && response.status === 401) {
    return (await response.json()).mfaRequired === true ? { mfaRequired: true } : null;
  }
  if (!response.ok) return null;
  const result = await response.json();
  return result.success ? result.data : null;
}

export async function fetchEventMeWithRefresh() {
  const user = await eventAuth('me');
  return user ? { user } : null;
}

export async function restoreAdminSessions() {
  const [events, academy] = await Promise.allSettled([
    localStorage.getItem('eventhub_user') ? fetchEventMeWithRefresh() : null,
    localStorage.getItem('trace_user') ? authService.getMe() : null,
  ]);
  const user = events.value?.user;
  const academyUser = academy.value?.success && academy.value.user;
  return {
    events: EVENT_ROLES.has(user?.role) ? { user } : null,
    academy: academyUser?.role === 'admin' ? { user: academyUser } : null,
  };
}

export async function signInToAdmin(credentials, scope) {
  const sessions = {};
  let challenge;
  // A code belongs only to the service that requested it.
  if (credentials.mfaCode && scope !== 'events' && scope !== 'academy') return sessions;
  if (scope !== 'academy') {
    const result = await eventAuth('login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    }).catch(() => null);
    if (result?.mfaRequired) challenge = 'events';
    if (EVENT_ROLES.has(result?.user?.role)) sessions.events = { user: result.user };
  }
  if (scope !== 'events') {
    const result = await authService.login(credentials).catch(error => {
      if (error.response?.status === 401 && error.response.data?.mfaRequired === true) {
        return { mfaRequired: true };
      }
      return null;
    });
    if (result?.mfaRequired && !challenge) challenge = 'academy';
    if (result?.success && result.user?.role === 'admin') sessions.academy = { user: result.user };
  }
  if (challenge && !sessions.events && !sessions.academy) return { challenge };
  return sessions;
}

export function storeAdminSessions({ events, academy }) {
  if (events) localStorage.setItem('eventhub_user', JSON.stringify({ role: events.user.role }));
  if (academy) localStorage.setItem('trace_user', JSON.stringify({ role: academy.user.role }));
}

export async function clearAdminSessions() {
  const results = await Promise.allSettled([
    fetch('/api/auth/logout', { method: 'POST' }).then(response => response.ok),
    authService.logout().then(response => response.success),
  ]);
  if (!results.every(result => result.status === 'fulfilled' && result.value === true)) return false;
  for (const key of ['eventhub_user', 'trace_user']) localStorage.removeItem(key);
  for (const type of ['events', 'registrations', 'users', 'bookings']) {
    sessionStorage.removeItem('eventhub_admin_cached_' + type);
  }
  return true;
}
