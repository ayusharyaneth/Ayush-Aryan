export const VALID_PAGE_ROUTES = ['support', 'about', 'skills', 'curriculum-vitae', 'privacy', 'terms', 'cookies'];

export const CV_STANDALONE_HOSTS = ['ayusharyan.cv', 'www.ayusharyan.cv'];
export const PORTFOLIO_HOSTS = ['ayusharyan.in', 'www.ayusharyan.in'];
export const CV_EXTERNAL_URL = 'https://ayusharyan.cv';
export const PORTFOLIO_EXTERNAL_URL = 'https://ayusharyan.in';

/**
 * Determine whether the active host/query represents standalone ayusharyan.cv mode.
 */
export function isStandaloneCvHost(hostname = '', search = '') {
  const cleanHost = String(hostname || '').trim().toLowerCase().replace(/:\d+$/, '');
  if (CV_STANDALONE_HOSTS.includes(cleanHost)) {
    return true;
  }
  if (typeof search === 'string' && search) {
    try {
      const params = new URLSearchParams(search);
      if (params.get('cv') === '1') {
        return true;
      }
    } catch {
      // Ignore malformed query strings
    }
  }
  return false;
}

/**
 * Redirect /curriculum-vitae only on live ayusharyan.in hosts so local dev stays testable.
 */
export function shouldRedirectCvToExternalHost(hostname = '') {
  const cleanHost = String(hostname || '').trim().toLowerCase().replace(/:\d+$/, '');
  return PORTFOLIO_HOSTS.includes(cleanHost);
}

/**
 * Normalize URL pathname by collapsing redundant slashes and stripping trailing slashes.
 */
export function normalizePathname(pathname = '/') {
  if (typeof pathname !== 'string' || !pathname.trim()) return '/';
  const collapsed = pathname.trim().replace(/\/{2,}/g, '/');
  if (collapsed.length > 1 && collapsed.endsWith('/')) {
    return collapsed.slice(0, -1).toLowerCase();
  }
  return collapsed.toLowerCase();
}

/**
 * Resolve browser pathname + hash into a validated application view state.
 * Unknown paths cleanly resolve to 'not-found' without altering existing valid routes.
 */
export function resolveRoute(pathname = '/', hash = '', options = {}) {
  if (options?.isCvHost) {
    return { view: 'curriculum-vitae', section: '' };
  }

  const cleanPath = normalizePathname(pathname);
  const cleanHash = typeof hash === 'string' ? hash.trim().toLowerCase() : '';

  if (cleanPath !== '/' && cleanPath !== '/index.html') {
    const slug = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
    if (slug === 'resume') {
      return { view: 'curriculum-vitae', section: '' };
    }
    if (VALID_PAGE_ROUTES.includes(slug)) {
      return { view: slug, section: '' };
    }
    return { view: 'not-found', section: '' };
  }

  if (cleanHash === '#resume' || cleanHash === '#/resume') {
    return { view: 'curriculum-vitae', section: '' };
  }

  for (const route of VALID_PAGE_ROUTES) {
    if (cleanHash === `#${route}` || cleanHash === `#/${route}`) {
      return { view: route, section: '' };
    }
  }

  if (cleanHash.startsWith('#/') && cleanHash !== '#/') {
    return { view: 'not-found', section: '' };
  }

  const section =
    cleanHash && cleanHash !== '#' && cleanHash !== '#top' ? cleanHash.replace(/^#/, '') : '';

  return { view: 'home', section };
}
