import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { legalDocuments } from '../src/data/legalData.js';
import { portfolioData } from '../src/data/portfolioData.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('MobileBottomNav resolves section labels per route and tracks active section via IntersectionObserver', () => {
  const mobileNav = read('src/components/layout/MobileBottomNav.jsx');
  const app = read('src/App.jsx');
  const hero = read('src/components/home/HeroSection.jsx');
  const projects = read('src/components/home/ProjectsSection.jsx');
  const contact = read('src/components/home/ContactSection.jsx');

  // Homepage section IDs match rendered landmarks
  for (const id of ['top', 'activity', 'work', 'contact']) {
    assert.match(mobileNav, new RegExp(`id:\\s*'${id}'`), `Missing homepage section id '${id}'`);
  }
  assert.match(hero, /id="top"/);
  assert.match(app, /id="activity"/);
  assert.match(projects, /id="work"/);
  assert.match(contact, /id="contact"/);

  // Secondary & legal routes reuse data-driven sections dynamically
  assert.match(mobileNav, /portfolioData\?\.skills\?\.groups/);
  assert.match(mobileNav, /legalDocuments\?\.\[view\]/);
  for (const docId of ['privacy', 'terms', 'cookies']) {
    assert.ok(legalDocuments[docId]?.sections?.length >= 5, `Expected legal sections for ${docId}`);
  }
  assert.ok(portfolioData.skills?.groups?.length >= 1, 'Expected skills groups');

  // Scroll detection uses IntersectionObserver with hysteresis & sticky top clearance
  assert.match(mobileNav, /new IntersectionObserver/);
  assert.match(mobileNav, /MOBILE_TOP_CLEARANCE\s*=\s*64/);
  assert.match(mobileNav, /BOUNDARY_HYSTERESIS_PX\s*=\s*14/);
  assert.match(mobileNav, /progressBarRef\.current/);
  assert.match(mobileNav, /useReducedMotion/);
});

test('MobileBottomNav highlights active route page from currentView instead of stale Home/scroll state', () => {
  const mobileNav = read('src/components/layout/MobileBottomNav.jsx');

  assert.match(mobileNav, /const activePageId = currentView === 'home' \? 'top' : currentView;/);
  assert.match(mobileNav, /const isActive = activePageId === item\.id;/);
  assert.doesNotMatch(mobileNav, /const isActive = activeSection === item\.id;/);

  // Guard prevents stale activeSection label from leaking across view switches
  assert.match(mobileNav, /const resolvedActiveSection = viewSections\.some/);
  assert.match(mobileNav, /popstate/);
  assert.match(mobileNav, /hashchange/);
});

test('MobileBottomNav stays strictly isolated to <= 720px and leaves desktop navigation untouched', () => {
  const mobileNav = read('src/components/layout/MobileBottomNav.jsx');
  const mobileCss = read('src/components/layout/MobileBottomNav.css');

  assert.match(mobileNav, /const MOBILE_MEDIA_QUERY = '\(max-width: 720px\)'/);
  assert.match(mobileNav, /if \(!isMobile\) return null;/);
  assert.match(mobileNav, /if \(!isMobile \|\| typeof window === 'undefined'\) return;/);

  assert.match(mobileCss, /@media \(min-width: 721px\)\s*\{[\s\S]*display:\s*none\s*!important;/);
  assert.match(mobileCss, /@media \(max-width: 720px\)/);
});

test('MobileBottomNav hosts shared Search and ThemeToggleButton while hiding mobile duplicates up top', () => {
  const mobileNav = read('src/components/layout/MobileBottomNav.jsx');
  const mobileCss = read('src/components/layout/MobileBottomNav.css');
  const navbar = read('src/components/layout/Navbar.jsx');
  const navbarCss = read('src/components/layout/Navbar.css');
  const themeBtn = read('src/components/common/ThemeToggleButton.jsx');
  const app = read('src/App.jsx');

  // Reuses shared ThemeToggleButton + App command/theme handlers without duplicating state
  assert.match(themeBtn, /aria-label="Toggle color theme"/);
  assert.match(navbar, /<ThemeToggleButton[\s\S]*navbar-theme-toggle-btn/);
  assert.match(navbar, /btn-icon navbar-search-btn/);
  assert.match(mobileNav, /mobile-dock-btn mobile-search-btn/);
  assert.match(mobileNav, /<ThemeToggleButton[\s\S]*mobile-theme-toggle-btn/);
  assert.match(app, /<MobileBottomNav[\s\S]*onOpenCommand=\{handleOpenCommand\}[\s\S]*theme=\{theme\}[\s\S]*setTheme=\{handleThemeChange\}/);

  // Mobile dock order: selector pill -> search -> scroll-to-top -> theme toggle
  const rowIdx = mobileNav.indexOf('className="mobile-dock-row"');
  const pillIdx = mobileNav.indexOf('className="mobile-nav-pill-wrapper"');
  const triggerIdx = mobileNav.indexOf('className="mobile-nav-trigger-btn"');
  const searchIdx = mobileNav.indexOf('className="mobile-dock-btn mobile-search-btn"');
  const progressIdx = mobileNav.indexOf('className="mobile-dock-btn mobile-nav-progress-btn"');
  const toggleIdx = mobileNav.indexOf('mobile-theme-toggle-btn');
  assert.ok(
    rowIdx !== -1 &&
      pillIdx > rowIdx &&
      triggerIdx > pillIdx &&
      searchIdx > triggerIdx &&
      progressIdx > searchIdx &&
      toggleIdx > progressIdx
  );
  assert.match(mobileNav, /<\/div>\s*<\/div>[\s\S]*mobile-dock-btn mobile-search-btn[\s\S]*mobile-dock-btn mobile-nav-progress-btn[\s\S]*<ThemeToggleButton/);

  // Desktop navbar controls stay intact (>720px) and hidden strictly inside <=720px media query
  assert.match(navbarCss, /@media\s*\(max-width:\s*720px\)[\s\S]*\.navbar-search-btn,[\s\S]*\.navbar-theme-toggle-btn\s*\{[\s\S]*display:\s*none\s*!important;/);
  assert.match(mobileCss, /\.mobile-search-btn,[\s\S]*\.mobile-theme-toggle-btn/);
});

test('Root shell reserves mobile-only bottom clearance across all pages without altering desktop spacing', () => {
  const indexCss = read('src/styles/index.css');
  const app = read('src/App.jsx');

  assert.match(app, /className="bg-schematic-grid"/);
  assert.match(
    indexCss,
    /@media \(max-width: 720px\)\s*\{[\s\S]*\.bg-schematic-grid\s*\{[\s\S]*padding-bottom:\s*calc\(50px \+ env\(safe-area-inset-bottom, 0px\)\);/
  );
});

test('Mobile route navigation commits immediately without CascadePageTransition curtain delay', () => {
  const app = read('src/App.jsx');
  const cascadeJsxPath = path.join(root, 'src/components/common/CascadePageTransition.jsx');
  const cascadeCssPath = path.join(root, 'src/components/common/CascadePageTransition.css');

  assert.equal(fs.existsSync(cascadeJsxPath), false, 'CascadePageTransition.jsx should be removed');
  assert.equal(fs.existsSync(cascadeCssPath), false, 'CascadePageTransition.css should be removed');
  assert.doesNotMatch(app, /CascadePageTransition/);
  assert.doesNotMatch(app, /cascadeTrigger/);
  assert.doesNotMatch(app, /shouldAnimateMobileRouteSwitch/);
  assert.match(app, /navigateTo[\s\S]*commitRouteTransition\(view, targetSection, true\)/);
  assert.match(app, /handleLocationChange[\s\S]*commitRouteTransition\(nextView, hashSection, false\)/);
});
