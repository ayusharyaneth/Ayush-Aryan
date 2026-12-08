import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('PageTransition coordinates sequential blur-fade motion with reduced-motion and resting layer cleanup', () => {
  const jsx = read('src/components/PageTransition.jsx');

  assert.match(jsx, /AnimatePresence\s+mode="wait"\s+initial=\{false\}\s+onExitComplete=\{onExitComplete\}/);
  assert.match(jsx, /key=\{routeKey\}/);
  assert.match(jsx, /useReducedMotion/);
  assert.match(jsx, /EXIT_TRANSITION/);
  assert.match(jsx, /ENTER_TRANSITION/);
  assert.match(jsx, /filter:\s*'blur\(5px\)'/);
  assert.match(jsx, /filter:\s*'blur\(4px\)'/);
  assert.match(jsx, /transitionEnd:\s*\{\s*filter:\s*'none'\s*\}/);
});

test('App wires PageTransition inside persistent shell and defers scroll until outgoing exit completes', () => {
  const app = read('src/App.jsx');
  const bendingNav = read('src/components/BendingPageNav.jsx');

  assert.match(app, /import PageTransition from '\.\/components\/PageTransition';/);
  assert.match(app, /<PageTransition routeKey=\{currentView\} onExitComplete=\{handleRouteExitComplete\}>/);
  assert.match(app, /pendingRouteScrollRef/);
  assert.match(app, /if \(resolvedView === currentViewRef\.current\)/);
  assert.match(app, /<Footer[\s\S]*<\/PageTransition>/);

  // Persistent overlays/navigation stay outside transitioning main wrapper
  const mainIdx = app.indexOf('<main style={{ position: \'relative\', zIndex: 1 }}>');
  assert.ok(app.indexOf('<Navbar') < mainIdx, 'Navbar must stay outside PageTransition');
  assert.ok(app.indexOf('<MobileBottomNav') < mainIdx, 'MobileBottomNav must stay outside PageTransition');
  assert.ok(app.indexOf('<DotGridSpotlight') < mainIdx, 'DotGridSpotlight must stay outside PageTransition');
  assert.ok(app.indexOf('<ScrollEdgeVignettes') < mainIdx, 'ScrollEdgeVignettes must stay outside PageTransition');

  // BendingPageNav portals to document.body so fixed rail never shifts during transitions
  assert.match(bendingNav, /createPortal\(/);
});
