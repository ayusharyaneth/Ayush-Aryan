import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VALID_PAGE_ROUTES, normalizePathname, resolveRoute } from '../src/utils/routing.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('resolveRoute preserves all valid routes and maps unknown paths to not-found', () => {
  assert.equal(normalizePathname('/About///'), '/about');
  assert.equal(normalizePathname('///'), '/');
  assert.deepEqual(resolveRoute('/', ''), { view: 'home', section: '' });
  assert.deepEqual(resolveRoute('/index.html', ''), { view: 'home', section: '' });
  assert.deepEqual(resolveRoute('/', '#work'), { view: 'home', section: 'work' });
  assert.deepEqual(resolveRoute('/', '#contact'), { view: 'home', section: 'contact' });

  for (const route of VALID_PAGE_ROUTES) {
    assert.deepEqual(resolveRoute(`/${route}`, ''), { view: route, section: '' });
    assert.deepEqual(resolveRoute(`/${route}/`, ''), { view: route, section: '' });
    assert.deepEqual(resolveRoute(`/${route.toUpperCase()}`, ''), { view: route, section: '' });
    assert.deepEqual(resolveRoute('/', `#${route}`), { view: route, section: '' });
    assert.deepEqual(resolveRoute('/', `#/${route}`), { view: route, section: '' });
  }

  for (const badPath of ['/unknown', '/me', '/about/extra', '/projects/none', '/404']) {
    assert.deepEqual(resolveRoute(badPath, ''), { view: 'not-found', section: '' });
  }

  assert.deepEqual(resolveRoute('/', '#/unknown-route'), { view: 'not-found', section: '' });
});

test('NotFoundPage combines shared-spring magnetic digits and pointer spotlight with clean accessibility', () => {
  const jsx = read('src/pages/not-found/NotFoundPage.jsx');
  const css = read('src/pages/not-found/NotFoundPage.css');
  const app = read('src/App.jsx');

  // Unified GPU MotionValue pipeline (zero per-pointermove React state updates)
  assert.match(jsx, /useMotionValue/);
  assert.match(jsx, /useSpring/);
  assert.match(jsx, /useMotionTemplate/);
  assert.match(jsx, /spotlightMask/);
  assert.match(jsx, /digitBindings/);

  // Hover-only tracking, ResizeObserver sync, and reduced motion compliance
  assert.match(jsx, /\(hover: hover\) and \(pointer: fine\)/);
  assert.match(jsx, /useReducedMotion/);
  assert.match(jsx, /ResizeObserver/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);

  // Screen-reader single announcement + keyboard-focusable actions
  assert.match(jsx, /role="img"/);
  assert.match(jsx, /aria-label="404"/);
  assert.match(jsx, /aria-hidden="true"/);
  assert.match(jsx, /Back to Home/);
  assert.match(jsx, /Explore Work/);
  assert.match(jsx, /onNavigate\?\.\('home'\)/);
  assert.match(jsx, /onNavigate\?\.\('home', 'work'\)/);

  // Theme & design system tokens
  assert.match(css, /\.theme-light \.not-found-digit\.is-lit/);
  assert.match(css, /font-family:\s*var\(--font-heading\)/);
  assert.match(css, /\.not-found-action-btn:focus-visible/);

  // App integration preserves requested URL when unknown route is loaded
  assert.match(app, /resolveRoute/);
  assert.match(app, /currentView === 'not-found'/);
  assert.match(app, /<NotFoundPage onNavigate=\{navigateTo\} \/>/);
});
