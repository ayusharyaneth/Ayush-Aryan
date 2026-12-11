import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('Navbar trigger button exposes data-settings-trigger, aria-expanded, and animated Sliders/X layers', () => {
  const navbar = read('src/layouts/Navbar.jsx');
  assert.match(navbar, /data-settings-trigger="true"/);
  assert.match(navbar, /aria-expanded=\{isSettingsOpen\}/);
  assert.match(navbar, /<Sliders size=\{15\} \/>/);
  assert.match(navbar, /<X size=\{15\} \/>/);
  assert.match(navbar, /shouldReduceMotion/);
});

test('SettingsBar uses shared CenteredPopupOverlay with scale-fade, blur backdrop, Escape, and focus lock', () => {
  const settingsBar = read('src/features/customizer/SettingsBar.jsx');
  const settingsCss = read('src/features/customizer/SettingsBar.css');
  const overlay = read('src/components/CenteredPopupOverlay.jsx');
  const overlayCss = read('src/components/CenteredPopupOverlay.css');

  assert.match(settingsBar, /import CenteredPopupOverlay from '\.\.\/\.\.\/components\/CenteredPopupOverlay'/);
  assert.match(settingsBar, /<CenteredPopupOverlay/);
  assert.match(settingsBar, /ariaLabelledBy="settings-modal-title"/);
  assert.match(settingsBar, /Done/);
  assert.match(settingsBar, /Color Appearance/);
  assert.match(settingsBar, /Typographic Rhythm/);
  assert.match(settingsBar, /Accent Hue/);
  assert.match(settingsBar, /Interface Audio/);

  assert.match(overlay, /role="dialog"/);
  assert.match(overlay, /aria-modal="true"/);
  assert.match(overlay, /createPortal/);
  assert.match(overlay, /useIsPresent/);
  assert.match(overlay, /previousFocusRef/);
  assert.match(overlay, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(overlay, /e\.key === 'Escape'/);
  assert.match(overlay, /e\.key === 'Tab'/);
  assert.match(overlay, /transformOrigin:\s*'center center'/);
  assert.match(overlay, /scale:\s*0\.94/);
  assert.match(overlay, /useReducedMotion/);

  assert.match(overlayCss, /\.centered-popup-root\s*\{[\s\S]*z-index:\s*1050;/);
  assert.match(overlayCss, /\.centered-popup-backdrop[\s\S]*backdrop-filter:\s*blur\(8px\)/);
  assert.match(overlayCss, /\.centered-popup-viewport\s*\{[\s\S]*align-items:\s*center;[\s\S]*justify-content:\s*center;/);
  assert.match(overlayCss, /\.centered-popup-card\s*\{[\s\S]*max-width:\s*408px;[\s\S]*border-radius:\s*22px;/);
  assert.match(overlayCss, /env\(safe-area-inset-bottom/);
  assert.match(settingsCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);

  const app = read('src/App.jsx');
  assert.match(app, /AnimatePresence/);
  assert.match(app, /isShareOpen \|\| isSettingsOpen/);
  assert.match(app, /import SettingsBar from '\.\/features\/customizer\/SettingsBar'/);
});

test('All accent palettes in index.css define --accent and --accent-border', () => {
  const css = read('src/styles/index.css');
  for (const palette of ['azure', 'violet', 'amber', 'rose', 'monochrome']) {
    const blockMatch = css.match(new RegExp(`\\.palette-${palette}[^{]*\\{[^}]+\\}`));
    assert.ok(blockMatch, `Missing .palette-${palette} block`);
    assert.match(blockMatch[0], /--accent:/, `Missing --accent in .palette-${palette}`);
    assert.match(blockMatch[0], /--accent-border:/, `Missing --accent-border in .palette-${palette}`);
  }
});

test('App.jsx and public/theme-init.js share identical theme, font, and palette allowlists', () => {
  const app = read('src/App.jsx');
  const themeInit = read('public/theme-init.js');

  for (const source of [app, themeInit]) {
    assert.match(source, /\['dark',\s*'light'\]/);
    assert.match(source, /\['geist',\s*'space',\s*'sora',\s*'bricolage'\]/);
    assert.match(source, /\['azure',\s*'violet',\s*'amber',\s*'rose',\s*'monochrome'\]/);
    assert.match(source, /'emerald'/);
  }

  const indexCss = read('src/styles/index.css');
  for (const variant of ['geist', 'space', 'sora', 'bricolage']) {
    assert.match(indexCss, new RegExp(`\\.font-${variant}\\s*\\{`));
  }
});

test('SoundEngine persists mute state in localStorage', async () => {
  const store = new Map();
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };

  const { sound } = await import('../src/utils/soundEffects.js');
  const initial = sound.isMuted();
  const toggled = sound.toggleMute();
  assert.equal(toggled, !initial);
  assert.equal(store.get('portfolio-sound-muted'), String(toggled));

  // Restore original state
  sound.toggleMute();
});

test('Footer replaces social links with Privacy, Terms, Cookies and renames Back to top to Top', () => {
  const footer = read('src/layouts/Footer.jsx');
  assert.match(footer, /href:\s*'\/privacy'/);
  assert.match(footer, /href:\s*'\/terms'/);
  assert.match(footer, /href:\s*'\/cookies'/);
  assert.doesNotMatch(footer, /GithubIcon|TwitterIcon|TelegramIcon/);
  assert.match(footer, /<span>Top<\/span>/);
  assert.doesNotMatch(footer, /Back to top/);
  assert.doesNotMatch(footer, /footer-brand-dot/);
});

test('App.jsx routes /privacy, /terms, and /cookies and legalData documents actual localStorage keys', async () => {
  const app = read('src/App.jsx');
  for (const route of ['privacy', 'terms', 'cookies']) {
    assert.match(app, new RegExp(`'${route}'`));
  }

  const { legalDocuments } = await import('../src/data/legalData.js');
  assert.ok(legalDocuments.privacy && legalDocuments.terms && legalDocuments.cookies);
  const storageKeys = legalDocuments.cookies.sections
    .flatMap((s) => s.storageTable || [])
    .map((r) => r.key);
  for (const expectedKey of [
    'portfolio-theme',
    'portfolio-font',
    'portfolio-palette',
    'portfolio-sound-muted',
    'github_contrib_ayusharyaneth'
  ]) {
    assert.ok(storageKeys.includes(expectedKey), `Missing ${expectedKey} in Cookie Policy table`);
  }
});

test('CaseStudyModal and HeroSection QR modal expose dialog ARIA roles and focus management', () => {
  const modal = read('src/features/work/CaseStudyModal.jsx');
  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /previousFocusRef/);

  const hero = read('src/pages/home/HeroSection.jsx');
  assert.match(hero, /role="dialog"/);
  assert.match(hero, /aria-label="Scan QR Code"/);
  assert.match(hero, /qrPrevFocusRef/);

  const palette = read('src/features/command-palette/CommandPalette.jsx');
  assert.match(palette, /legal-privacy/);
  assert.match(palette, /legal-terms/);
  assert.match(palette, /legal-cookies/);

  const legalPage = read('src/pages/legal/LegalPage.jsx');
  assert.match(legalPage, /doc\.id === 'cookies' && section\.num === '05'/);
  assert.match(legalPage, /<EmailShowcase/);

  const contact = read('src/pages/home/ContactSection.jsx');
  assert.match(contact, /<EmailShowcase/);

  const aboutPage = read('src/pages/about/AboutPage.jsx');
  assert.match(aboutPage, /<EmailShowcase/);
  assert.match(aboutPage, /05 \/ Connect/);
  assert.match(aboutPage, /about-connect-grid/);

  const supportPage = read('src/pages/support/SupportPage.jsx');
  assert.match(supportPage, /support-why-pillars/);
  assert.match(supportPage, /support-closing-grid/);
});

test('Navbar maintains stable layout grouping and syncs active indicator across font changes', () => {
  const app = read('src/App.jsx');
  const navbar = read('src/layouts/Navbar.jsx');
  const navbarCss = read('src/layouts/Navbar.css');
  const indexCss = read('src/styles/index.css');

  assert.match(app, /<Navbar[\s\S]*font=\{font\}/);
  assert.match(navbar, /font = 'geist'/);
  assert.match(navbar, /ro\.observe\(navRef\.current\)/);
  assert.match(navbar, /loadingdone/);
  assert.match(navbar, /className="navbar-controls"/);
  assert.match(navbar, /\[updateIndicatorPosition, isScrolled, font\]/);
  assert.match(navbar, /computeNavProgressTarget/);
  assert.match(navbar, /--nav-p/);
  assert.match(navbar, /scrollY > 14 : scrollY > 28/);
  assert.doesNotMatch(navbar, /logoDotAnchorRef|navbar-brand-dot-anchor/);
  assert.doesNotMatch(navbarCss, /navbar-brand-dot-anchor/);

  assert.match(navbarCss, /\.navbar-header::before[\s\S]*opacity:\s*calc\(1 - var\(--nav-p\)\)/);
  assert.match(navbarCss, /\.navbar-pill\s*\{[\s\S]*display:\s*grid;[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)\s+auto\s+minmax\(0,\s*1fr\);[\s\S]*transform:\s*translate3d\(0,\s*calc\(4px \+ 8px \* var\(--nav-p\)\),\s*0\)/);
  assert.match(navbarCss, /\.navbar-pill::before\s*\{[\s\S]*opacity:\s*var\(--nav-p\);[\s\S]*backdrop-filter:\s*blur\(20px\)/);
  assert.match(navbarCss, /\.navbar-brand\s*\{[\s\S]*grid-column:\s*1;[\s\S]*justify-self:\s*start;[\s\S]*flex-shrink:\s*0;[\s\S]*white-space:\s*nowrap;/);
  assert.match(navbarCss, /\.navbar-nav\s*\{[\s\S]*grid-column:\s*2;[\s\S]*justify-self:\s*center;[\s\S]*flex-shrink:\s*0;/);
  assert.match(navbarCss, /\.navbar-controls\s*\{[\s\S]*grid-column:\s*3;[\s\S]*justify-self:\s*end;[\s\S]*flex-shrink:\s*0;/);
  assert.match(navbarCss, /\.navbar-actions\s*\{[\s\S]*flex-shrink:\s*0;/);
  assert.match(navbarCss, /@media\s*\(max-width:\s*840px\)/);
  assert.match(navbarCss, /@media\s*\(max-width:\s*720px\)[\s\S]*\.navbar-pill\s*\{[\s\S]*display:\s*flex;/);
  assert.match(navbarCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.navbar-pill::before/);
  assert.doesNotMatch(indexCss, /\.navbar-pill,/);
});

test('App and index.css implement synchronized top-to-bottom View Transition theme reveal with fallback', () => {
  const app = read('src/App.jsx');
  const indexCss = read('src/styles/index.css');

  assert.match(app, /import\s*\{\s*flushSync\s*\}\s*from\s*'react-dom'/);
  assert.match(app, /document\.startViewTransition/);
  assert.match(app, /data-theme-transition/);
  assert.match(app, /prefers-reduced-motion:\s*reduce/);
  assert.match(app, /skipTransition/);

  assert.match(indexCss, /html\[data-theme-transition='active'\]/);
  assert.match(indexCss, /::view-transition-new\(root\)[\s\S]*pointer-events:\s*none/);
  assert.match(indexCss, /@keyframes\s+theme-reveal-top-to-bottom[\s\S]*clip-path:\s*inset\(0\s+0\s+100%\s+0\)[\s\S]*clip-path:\s*inset\(0\s+0\s+0\s+0\)/);
  assert.match(indexCss, /@keyframes\s+theme-reveal-bottom-to-top[\s\S]*clip-path:\s*inset\(100%\s+0\s+0\s+0\)[\s\S]*clip-path:\s*inset\(0\s+0\s+0\s+0\)/);
  assert.match(indexCss, /::view-transition-new\(root\)[\s\S]*850ms\s+cubic-bezier\(0\.65,\s*0,\s*0\.35,\s*1\)/);
  assert.match(app, /setAttribute\('data-view',\s*currentView\)/);
  assert.match(indexCss, /html\[data-view='curriculum-vitae'\]\s*\{[\s\S]*--mobile-theme-reveal:\s*theme-reveal-top-to-bottom/);
  assert.match(indexCss, /@media\s*\(max-width:\s*720px\)\s*\{[\s\S]*::view-transition-new\(root\)\s*\{[\s\S]*theme-reveal-bottom-to-top[\s\S]*850ms\s+cubic-bezier\(0\.65,\s*0,\s*0\.35,\s*1\)/);
  assert.match(indexCss, /mix-blend-mode:\s*normal/);
});
