import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { portfolioData } from '../src/data/portfolioData.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('ScrollFlyingCards faithfully adapts supplied TSX motion transforms, sticky watermark, and reduced motion', () => {
  const sfc = read('src/components/common/ScrollFlyingCards.jsx');
  const sfcCss = read('src/components/common/ScrollFlyingCards.css');

  assert.match(sfc, /from 'motion\/react'/);
  assert.match(sfc, /useScroll/);
  assert.match(sfc, /useTransform/);
  assert.match(sfc, /useReducedMotion/);
  assert.match(sfc, /animationOffset = 300/);
  assert.match(sfc, /animationRotation = 10/);
  assert.match(sfc, /animationScale = 0\.85/);
  assert.match(sfc, /animationBlur = 20/);
  assert.match(sfc, /offset:\s*\['start end',\s*'end start'\]/);
  assert.match(sfc, /scrollYProgress,\s*\[0,\s*0\.35,\s*0\.65,\s*1\]/);

  assert.match(sfcCss, /\.scroll-flying-cards\s*\{[\s\S]*overflow:\s*clip;/);
  assert.match(sfcCss, /\.scroll-flying-bg-layer\s*\{[\s\S]*position:\s*sticky;/);
  assert.match(sfcCss, /\.theme-light \.scroll-flying-card/);
});

test('MePage sources authentic info from About data without inventing fictional content', () => {
  const mePage = read('src/pages/MePage.jsx');
  const aboutPage = read('src/pages/AboutPage.jsx');

  // Reuses aboutData & personal props rather than duplicating or inventing bio
  assert.match(mePage, /aboutData\.headline/);
  assert.match(mePage, /aboutData\.intro/);
  assert.match(mePage, /aboutData\.meta/);
  assert.match(mePage, /aboutData\.story/);
  assert.match(mePage, /aboutData\.interests/);
  assert.match(mePage, /aboutData\.approach/);
  assert.match(mePage, /aboutData\.currentFocus/);
  assert.match(mePage, /<ScrollFlyingCards/);
  assert.match(mePage, /<BendingPageNav\s+sections=\{ME_SECTIONS\}/);

  // Ordered sections match rendered landmarks
  for (const id of [
    'me-overview',
    'me-identity',
    'me-story',
    'me-android',
    'me-linux',
    'me-approach',
    'me-next',
    'me-connect'
  ]) {
    assert.ok(read('src/data/portfolioData.js').includes(`id: '${id}'`), `Missing ${id} in ME_SECTIONS`);
  }
  assert.match(mePage, /id="me-overview"/);
  assert.match(mePage, /id="me-connect"/);

  // Existing About data intact
  assert.ok(portfolioData.about?.story?.paragraphs?.length >= 2);
  assert.ok(portfolioData.about?.interests?.items?.length >= 5);
  assert.match(aboutPage, /<BendingPageNav\s+sections=\{ABOUT_SECTIONS\}/);
});

test('Me route is wired across App routing, Desktop Navbar, MobileBottomNav, and CommandPalette', () => {
  const app = read('src/App.jsx');
  const navbar = read('src/components/layout/Navbar.jsx');
  const mobileNav = read('src/components/layout/MobileBottomNav.jsx');
  const palette = read('src/components/overlays/CommandPalette.jsx');

  assert.match(app, /import MePage from '\.\/pages\/MePage'/);
  assert.match(app, /'support', 'about', 'me', 'skills'/);
  assert.match(app, /currentView === 'me'/);
  assert.match(app, /<MePage/);

  assert.match(navbar, /href="\/me"/);
  assert.match(navbar, /currentView === 'me'/);
  assert.match(navbar, /navItemRefs\.current\['me'\]/);

  assert.match(mobileNav, /\{\s*id:\s*'me',\s*label:\s*'Me'\s*\}/);
  assert.match(mobileNav, /view === 'me'/);
  assert.match(mobileNav, /targetId === 'me'/);

  assert.match(palette, /id:\s*'nav-me'/);
  assert.match(palette, /onNavigate\?\.\('me'\)/);
});
