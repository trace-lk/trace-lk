export const CONTACT_HREF = '/contact';
export const TERMS_HREF = '/terms-and-conditions';
export const PRIVACY_HREF = '/privacy-policy';
export const ADMIN_HUB_HREF = '/Trace_ExpertCity_admin';
export const SPA_NAVIGATE_EVENT = 'trace:navigate';

export function getLegacyAdminHref(pathname) {
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  if (path === '/admin' || path === '/events/admin') return `${ADMIN_HUB_HREF}/events`;

  const academy = path.match(/^\/innovation-academy\/admin(?:\/(.*))?$/);
  if (!academy) return null;

  const section = academy[1];
  if (section === 'contact-messages') return `${ADMIN_HUB_HREF}/contact-messages`;

  return section && section !== 'visits' ? `${ADMIN_HUB_HREF}/academy/${section}` : `${ADMIN_HUB_HREF}/academy`;
}

export function shouldHandleSpaClick(event, href) {
  if (
    !href ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false;
  }
  if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
    return false;
  }
  try {
    const url = new URL(href, window.location.origin);
    return url.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function navigateTo(href) {
  if (!href) return;
  const targetUrl = new URL(href, window.location.origin);
  if (targetUrl.origin !== window.location.origin) {
    window.location.assign(href);
    return;
  }
  const nextPath = targetUrl.pathname + targetUrl.search + targetUrl.hash;
  const currentPath = window.location.pathname + window.location.search + window.location.hash;
  if (nextPath !== currentPath) {
    window.history.pushState(null, '', nextPath);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.dispatchEvent(new CustomEvent(SPA_NAVIGATE_EVENT));
  if (!targetUrl.hash) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}
