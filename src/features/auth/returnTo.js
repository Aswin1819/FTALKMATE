/**
 * Remember where a signed-out visitor was heading (e.g. a room invite link)
 * so sign-in can send them there instead of the dashboard.
 */
const KEY = 'parley:returnTo';

export function rememberReturnTo(path) {
  if (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/auth')) {
    sessionStorage.setItem(KEY, path);
  }
}

export function peekReturnTo() {
  const path = sessionStorage.getItem(KEY);
  return path && path.startsWith('/') && !path.startsWith('//') ? path : null;
}

export function consumeReturnTo(fallback = '/dashboard') {
  const path = peekReturnTo();
  sessionStorage.removeItem(KEY);
  return path || fallback;
}
