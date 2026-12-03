import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('Navbar trigger button exposes data-settings-trigger, aria-expanded, and animated Sliders/X layers', () => {
  const navbar = read('src/components/layout/Navbar.jsx');
  assert.match(navbar, /data-settings-trigger="true"/);
  assert.match(navbar, /aria-expanded=\{isSettingsOpen\}/);
  assert.match(navbar, /<Sliders size=\{15\} \/>/);
  assert.match(navbar, /<X size=\{15\} \/>/);
  assert.match(navbar, /shouldReduceMotion/);
});

test('SettingsBar outside-click handler matches trigger via data-settings-trigger and avoids stale aria-label selector', () => {
  const settingsBar = read('src/components/customizer/SettingsBar.jsx');
  assert.match(settingsBar, /closest\('\[data-settings-trigger="true"\]'\)/);
  assert.doesNotMatch(settingsBar, /closest\('\[aria-label="Settings"\]'\)/);
  assert.match(settingsBar, /role="dialog"/);
  assert.match(settingsBar, /maxWidth:\s*'calc\(100vw - 32px\)'/);
  assert.match(settingsBar, /event\.key === 'Escape'/);
  assert.match(settingsBar, /transformOrigin:\s*'top right'/);
  assert.match(settingsBar, /useReducedMotion/);

  const app = read('src/App.jsx');
  assert.match(app, /AnimatePresence/);
  assert.match(app, /import SettingsBar from '\.\/components\/customizer\/SettingsBar'/);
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
    assert.match(source, /\['sans',\s*'serif',\s*'mono'\]/);
    assert.match(source, /\['azure',\s*'violet',\s*'amber',\s*'rose',\s*'monochrome'\]/);
    assert.match(source, /'emerald'/);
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
  const footer = read('src/components/layout/Footer.jsx');
  assert.match(footer, /href:\s*'\/privacy'/);
  assert.match(footer, /href:\s*'\/terms'/);
  assert.match(footer, /href:\s*'\/cookies'/);
  assert.doesNotMatch(footer, /GithubIcon|TwitterIcon|TelegramIcon/);
  assert.match(footer, /<span>Top<\/span>/);
  assert.doesNotMatch(footer, /Back to top/);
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
  const modal = read('src/components/overlays/CaseStudyModal.jsx');
  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /previousFocusRef/);

  const hero = read('src/components/home/HeroSection.jsx');
  assert.match(hero, /role="dialog"/);
  assert.match(hero, /aria-label="Scan QR Code"/);
  assert.match(hero, /qrPrevFocusRef/);

  const palette = read('src/components/overlays/CommandPalette.jsx');
  assert.match(palette, /legal-privacy/);
  assert.match(palette, /legal-terms/);
  assert.match(palette, /legal-cookies/);

  const legalPage = read('src/pages/LegalPage.jsx');
  assert.match(legalPage, /doc\.id === 'cookies' && section\.num === '05'/);
  assert.match(legalPage, /<EmailShowcase/);

  const contact = read('src/components/home/ContactSection.jsx');
  assert.match(contact, /<EmailShowcase/);
});
