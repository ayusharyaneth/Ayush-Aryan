import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FOLIO_IDLE_MS,
  applyFolioFrame,
  leanFromDelta
} from '../src/utils/folioEngine.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

function createMockElement() {
  const listeners = [];
  const children = [];
  const el = {
    dataset: {},
    style: {},
    offsetTop: 0,
    querySelector(selector) {
      if (selector === "[data-slot='folio-blur-veil']") {
        return children.find((c) => c.dataset?.slot === 'folio-blur-veil') || null;
      }
      return null;
    },
    appendChild(child) {
      children.push(child);
      return child;
    },
    setAttribute() {},
    addEventListener: (type, fn) => listeners.push({ type, fn })
  };
  return { el, children };
}

test('leanFromDelta maps directional scroll velocity cleanly in [-1, 1]', () => {
  assert.equal(leanFromDelta(0), 0);
  assert.ok(leanFromDelta(55) > 0 && leanFromDelta(55) < 1);
  assert.equal(leanFromDelta(500), 1);
  assert.equal(leanFromDelta(-500), -1);
  assert.equal(FOLIO_IDLE_MS, 200);
});

test('applyFolioFrame applies supplied blur/perspective tilt, resets clean flat state, and respects reducedMotion', () => {
  const prevDoc = globalThis.document;
  const prevGetComputedStyle = globalThis.getComputedStyle;

  try {
    globalThis.document = {
      createElement: () => ({
        dataset: {},
        style: {},
        setAttribute() {}
      })
    };
    globalThis.getComputedStyle = () => ({ position: 'relative' });

    const { el, children } = createMockElement();

    // Active downward scroll tilt with requested perspective=1350 & blur=3
    applyFolioFrame(
      el,
      8,
      { blur: 3, perspective: 1350 },
      false,
      720,
      { top: 100, height: 800 }
    );
    assert.match(el.style.transform, /perspective\(1350px\) rotateX\(8deg\)/);
    assert.equal(el.style.transformOrigin, '50% 720.0px');
    assert.equal(children.length, 1);
    assert.match(children[0].style.cssText, /backdrop-filter:blur\(1\.50px\)/);
    assert.match(children[0].style.cssText, /top:100\.0px/);
    assert.match(children[0].style.cssText, /height:800\.0px/);

    // Settled flat clears transform so no stale GPU layer or fixed containing block lingers
    applyFolioFrame(el, 0, { blur: 3, perspective: 1350 }, false);
    assert.equal(el.style.transform, '');
    assert.equal(children[0].style.display, 'none');

    // Reduced motion zeroes tilt & blur regardless of input angle
    applyFolioFrame(el, 14, { blur: 3, perspective: 1350 }, true);
    assert.equal(el.style.transform, '');
  } finally {
    globalThis.document = prevDoc;
    globalThis.getComputedStyle = prevGetComputedStyle;
  }
});

test('App integrates Folio windowScroll with supplied config and isolates fixed/portal overlays', () => {
  const app = read('src/App.jsx');
  const folio = read('src/components/common/Folio.jsx');
  const engine = read('src/utils/folioEngine.js');
  const mobileExpandable = read('src/components/home/MobileExpandableProjects.jsx');
  const indexCss = read('src/styles/index.css');
  const bendingNav = read('src/components/common/BendingPageNav.jsx');

  // Exact requested config integrated once at shared App layout level across desktop views
  assert.match(app, /data-folio-page=""/);
  assert.match(app, /<Folio[\s\S]*windowScroll[\s\S]*blur=\{3\}[\s\S]*perspective=\{1350\}[\s\S]*returnMs=\{640\}/);

  // Fixed elements stay outside the transformed data-folio-page container
  const planeIdx = app.indexOf('data-folio-page=""');
  assert.ok(app.indexOf('<Navbar') < planeIdx, 'Navbar must sit outside data-folio-page');
  assert.ok(app.indexOf('<MobileBottomNav') < planeIdx, 'MobileBottomNav must sit outside data-folio-page');
  assert.ok(app.indexOf('<DotGridSpotlight') < planeIdx, 'DotGridSpotlight must sit outside data-folio-page');
  assert.ok(app.indexOf('<ScrollEdgeVignettes') < planeIdx, 'ScrollEdgeVignettes must sit outside data-folio-page');
  assert.match(bendingNav, /createPortal\(/, 'BendingPageNav must portal outside tilted container');

  // Desktop-only Folio clipping, mobile/touch bypass, dialog wheel skip, and ScrollReveal mobile Work entrance
  assert.match(indexCss, /@media\s*\(min-width:\s*721px\)\s*\{[\s\S]*\[data-folio-page\]\s*\{[\s\S]*overflow-x:\s*clip;/);
  assert.match(folio, /\(max-width: 720px\)/);
  assert.match(folio, /\(hover: none\) and \(pointer: coarse\)/);
  assert.match(engine, /\[role="dialog"\], \[data-lenis-prevent\]/);
  assert.match(engine, /\(prefers-reduced-motion: reduce\)/);
  assert.match(engine, /\(max-width: 720px\)/);
  assert.match(mobileExpandable, /<ScrollReveal[\s\S]*mobile-expand-list/);
});
