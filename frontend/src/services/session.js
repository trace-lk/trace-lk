let refreshInFlight;

// Serialize cookie rotation across tabs. The next request reads the replacement
// cookie after the previous response has been processed by the browser.
export function withRefreshLock(scope, refresh) {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request('trace-refresh-' + scope, refresh) : refresh();
}

// Only retry this application's API after the server rejects an expired session.
// Never retry permission failures, login attempts or failed network requests.
export async function sessionFetch(url, options = {}) {
  const request = () => fetch(url, { ...options, credentials: 'same-origin' });
  const response = await request();
  if (response.status !== 401 || typeof url !== 'string' || !url.startsWith('/api/') ||
      /^\/api\/auth\/(?:login|signup|logout|refresh|forgot-password|reset-password)(?:[/?]|$)/.test(url)) {
    return response;
  }
  if (!refreshInFlight) {
    refreshInFlight = withRefreshLock('events', () => fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'same-origin',
    })).then(async res => res.ok && (await res.json()).success === true)
      .catch(() => false)
      .finally(() => { refreshInFlight = null; });
  }
  return (await refreshInFlight) ? request() : response;
}

export function removeLegacyTokens(storage) {
  for (const key of ['trace_token', 'eventhub_token', 'eventhub_refresh_token']) {
    storage.removeItem(key);
  }
}
