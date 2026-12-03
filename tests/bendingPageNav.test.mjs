import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('BendingPageNav targets match all homepage section IDs and App renders it only on Home view', () => {
  const nav = read('src/components/home/BendingPageNav.jsx');
  const app = read('src/App.jsx');
  const hero = read('src/components/home/HeroSection.jsx');
  const projects = read('src/components/home/ProjectsSection.jsx');
  const contact = read('src/components/home/ContactSection.jsx');

  for (const id of ['top', 'activity', 'work', 'contact']) {
    assert.match(nav, new RegExp(`id:\\s*'${id}'`), `Missing section id '${id}' in BendingPageNav`);
  }

  assert.match(hero, /id="top"/);
  assert.match(app, /id="activity"/);
  assert.match(projects, /id="work"/);
  assert.match(contact, /id="contact"/);

  // Rendered only inside the home else-branch of currentView in App.jsx
  const homeBranchStart = app.indexOf('/* Hero Section */');
  const navRenderIdx = app.indexOf('<BendingPageNav />');
  assert.ok(navRenderIdx !== -1, 'BendingPageNav must be rendered in App.jsx');
  assert.ok(navRenderIdx < homeBranchStart, 'BendingPageNav must be rendered in Home branch');
  assert.equal(app.indexOf('<BendingPageNav />', navRenderIdx + 1), -1, 'BendingPageNav must render once');
});

test('BendingPageNav is desktop-only, uses IntersectionObserver, smoothScrollTo, and reduced-motion', () => {
  const nav = read('src/components/home/BendingPageNav.jsx');
  const css = read('src/components/home/BendingPageNav.css');

  assert.match(nav, /min-width:\s*1200px/);
  assert.match(nav, /if\s*\(!isDesktop\)\s*return\s*null/);
  assert.match(nav, /new IntersectionObserver/);
  assert.match(nav, /smoothScrollTo\(/);
  assert.match(nav, /useReducedMotion/);
  assert.match(nav, /aria-current=/);
  assert.match(nav, /MAX_BEND_X\s*=\s*-3\.8/);
  assert.match(nav, /animate\(/);
  assert.match(nav, /clickSeqRef/);
  assert.match(css, /gap:\s*4px;/);
  assert.match(css, /height:\s*28px;/);

  assert.match(css, /\.bending-page-nav\s*\{\s*display:\s*none;/);
  assert.match(css, /@media\s*\(min-width:\s*1200px\)/);
  assert.match(css, /left:\s*calc\(50%\s*\+\s*\(var\(--max-content-width\)\s*\/\s*2\)\s*\+\s*32px\)/);
  assert.doesNotMatch(css, /translateX\(/);
  assert.doesNotMatch(css, /drop-shadow\(/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
