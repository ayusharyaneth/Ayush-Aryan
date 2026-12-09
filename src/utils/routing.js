export const VALID_PAGE_ROUTES = ['support', 'about', 'skills', 'curriculum-vitae', 'privacy', 'terms', 'cookies'];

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
export function resolveRoute(pathname = '/', hash = '') {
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
