const { isProduction } = require("../config");
const { parseCookies, ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } = require('../auth/sessionCookies');

const trusted = new Set([
  'https://www.traceprojects.org.lk', 'https://traceprojects.org.lk',
  'https://www.trace.lk', 'https://trace.lk',
  'https://www.tracesrilanka.lk', 'https://tracesrilanka.lk',
]);

for (const entry of (process.env.CORS_ORIGINS || '').split(',')) {
  const origin = entry.trim();
  if (!origin) continue;
  const url = URL.canParse(origin) ? new URL(origin) : null;
  if (url?.protocol === 'https:' && !url.username && !url.password &&
      url.pathname === '/' && !url.search && !url.hash && !url.hostname.includes('*')) {
    trusted.add(url.origin);
  }
}

function isAllowedOrigin(origin) {
  if (origin === undefined || trusted.has(origin)) return true;
  if (isProduction()) return false;
  return origin === 'https://portal.trace.lk' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function browserPolicy(req, res, next) {
  const cookies = parseCookies(req);
  const hasSession = [ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME, 'trace_academy_access', 'trace_academy_refresh']
    .some(name => Boolean(cookies[name]));
  const isAuth = /^\/(?:academy\/)?auth(?:\/|$)/i.test(req.path);
  const sensitive = !['GET', 'HEAD'].includes(req.method) || isAuth || hasSession || req.headers.authorization;
  const origin = req.headers.origin;
  // Check browser origins independently of CORS, including form submissions.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      (!isAllowedOrigin(origin) || (!origin && (hasSession || req.headers['sec-fetch-site'])))) {
    req.log?.warn({ event: 'request_origin_rejected', requestId: req.id }, 'Rejected unsafe request origin');
    return res.status(403).json({ success: false, message: 'Request origin rejected' });
  }

  const json = res.json;
  res.json = function (body) {
    if (sensitive || res.statusCode >= 400) this.set('Cache-Control', 'private, no-store');
    if (res.statusCode >= 400 && res.statusCode < 500 && body && typeof body === 'object') {
      body = { ...body, requestId: req.id };
      delete body.stack;
      delete body.details;
      if (body.message || typeof body.error !== 'string') delete body.error;
    }
    if (res.statusCode >= 500) {
      req.log?.error({ event: 'api_failure', status: res.statusCode, requestId: req.id }, 'API request failed');
      body = {
        success: false, requestId: req.id,
        message: res.statusCode === 503 ? 'Service temporarily unavailable' : 'Internal server error',
      };
    }
    return json.call(this, body);
  };
  next();
}

module.exports = { isAllowedOrigin, browserPolicy };
