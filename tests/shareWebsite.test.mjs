import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildShareTargets,
  canUseNativeShare,
  copyShareUrl,
  getPublicShareUrl,
  triggerNativeShare
} from '../src/utils/shareWebsite.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('Navbar places Share button immediately to the left of Search button with dialog toggle attributes', () => {
  const navbar = read('src/components/layout/Navbar.jsx');
  const actionsIdx = navbar.indexOf('className="navbar-actions"');
  const shareIdx = navbar.indexOf('aria-label="Share website"');
  const searchIdx = navbar.indexOf('aria-label="Search"');

  assert.ok(actionsIdx !== -1);
  assert.ok(shareIdx > actionsIdx, 'Share button must be inside navbar-actions');
  assert.ok(searchIdx > shareIdx, 'Share button must appear immediately to the left of Search');
  assert.match(navbar, /data-share-trigger="true"/);
  assert.match(navbar, /aria-expanded=\{isShareOpen\}/);
  assert.match(navbar, /aria-haspopup="dialog"/);
  assert.match(navbar, /<Share2 size=\{15\} \/>/);
});

test('getPublicShareUrl uses public href on production and canonical origin on localhost', () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;

  try {
    globalThis.document = {
      querySelector: () => ({ getAttribute: () => 'https://ayusharyan.in/' })
    };

    globalThis.window = {
      location: {
        origin: 'https://ayusharyan.in',
        pathname: '/skills',
        hash: '',
        hostname: 'ayusharyan.in',
        protocol: 'https:',
        href: 'https://ayusharyan.in/skills'
      }
    };
    assert.equal(getPublicShareUrl(), 'https://ayusharyan.in/skills');

    globalThis.window = {
      location: {
        origin: 'http://localhost:5173',
        pathname: '/about',
        hash: '',
        hostname: 'localhost',
        protocol: 'http:',
        href: 'http://localhost:5173/about'
      }
    };
    assert.equal(getPublicShareUrl(), 'https://ayusharyan.in/about');
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});

test('buildShareTargets encodes WhatsApp, Telegram, Facebook, X, and Email URLs', () => {
  const targets = buildShareTargets({
    title: 'Ayush Aryan',
    text: 'Indie Builder & Tools',
    url: 'https://ayusharyan.in/'
  });

  const ids = targets.map((t) => t.id);
  assert.deepEqual(ids, ['x', 'whatsapp', 'telegram', 'facebook', 'email']);

  const byId = Object.fromEntries(targets.map((t) => [t.id, t]));
  assert.ok(byId.whatsapp.href.startsWith('https://wa.me/?text='));
  assert.ok(byId.telegram.href.startsWith('https://t.me/share/url?url='));
  assert.ok(byId.facebook.href.startsWith('https://www.facebook.com/sharer/sharer.php?u='));
  assert.ok(byId.x.href.startsWith('https://twitter.com/intent/tweet?url='));
  assert.ok(byId.email.href.startsWith('mailto:?subject='));
  assert.ok(byId.x.href.includes(encodeURIComponent('https://ayusharyan.in/')));
});

test('triggerNativeShare handles success, AbortError cancellation, rejection fallback, and unsupported browsers', async () => {
  const prevNavigator = globalThis.navigator;
  const payload = { title: 'Ayush Aryan', text: 'Portfolio', url: 'https://ayusharyan.in/' };

  try {
    // Unsupported browser
    Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
    assert.equal(canUseNativeShare(payload), false);
    assert.deepEqual(await triggerNativeShare(payload), { status: 'unavailable' });

    // Supported + success
    let sharedPayload = null;
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        share: async (p) => {
          sharedPayload = p;
        }
      },
      configurable: true
    });
    assert.equal(canUseNativeShare(payload), true);
    assert.deepEqual(await triggerNativeShare(payload), { status: 'shared' });
    assert.deepEqual(sharedPayload, payload);

    // Dismissed native sheet (AbortError)
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        share: async () => {
          const err = new Error('Share canceled');
          err.name = 'AbortError';
          throw err;
        }
      },
      configurable: true
    });
    assert.deepEqual(await triggerNativeShare(payload), { status: 'cancelled' });

    // Permission/runtime failure falls back to ShareModal
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        share: async () => {
          throw new Error('NotAllowedError');
        }
      },
      configurable: true
    });
    const fallbackResult = await triggerNativeShare(payload);
    assert.equal(fallbackResult.status, 'fallback');
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: prevNavigator, configurable: true });
  }
});

test('copyShareUrl handles clipboard success and graceful failure without false positives', async () => {
  const prevNavigator = globalThis.navigator;
  const prevDocument = globalThis.document;

  try {
    let copiedText = '';
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        clipboard: {
          writeText: async (text) => {
            copiedText = text;
          }
        }
      },
      configurable: true
    });
    assert.equal(await copyShareUrl('https://ayusharyan.in/'), true);
    assert.equal(copiedText, 'https://ayusharyan.in/');

    Object.defineProperty(globalThis, 'navigator', {
      value: {
        clipboard: {
          writeText: async () => {
            throw new Error('Permission denied');
          }
        }
      },
      configurable: true
    });
    globalThis.document = undefined;
    assert.equal(await copyShareUrl('https://ayusharyan.in/'), false);
  } finally {
    Object.defineProperty(globalThis, 'navigator', { value: prevNavigator, configurable: true });
    globalThis.document = prevDocument;
  }
});

test('ShareModal opens centered across desktop and mobile with scale-fade enter/exit, focus lock, and native enhancement', () => {
  const modal = read('src/components/overlays/ShareModal.jsx');
  const css = read('src/components/overlays/ShareModal.css');
  const app = read('src/App.jsx');

  assert.match(app, /setIsShareOpen\(\(prev\) => !prev\)/);
  assert.match(app, /<AnimatePresence>[\s\S]*<ShareModal/);

  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /aria-labelledby="share-modal-title"/);
  assert.match(modal, /createPortal/);
  assert.match(modal, /share-modal-viewport/);
  assert.match(modal, /useIsPresent/);
  assert.match(modal, /isClosingRef/);
  assert.match(modal, /transformOrigin:\s*'center center'/);
  assert.match(modal, /scale:\s*0\.94/);
  assert.match(modal, /canUseNativeShare/);
  assert.match(modal, /triggerNativeShare/);
  assert.match(modal, /previousFocusRef/);
  assert.match(modal, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(modal, /e\.key === 'Escape'/);
  assert.match(modal, /e\.key === 'Tab'/);
  assert.match(modal, /useReducedMotion/);
  assert.match(modal, /Copy/);

  assert.match(css, /\.share-modal-root\s*\{[\s\S]*position:\s*fixed;[\s\S]*inset:\s*0;[\s\S]*z-index:\s*1050;/);
  assert.match(css, /\.share-modal-backdrop\s*\{[\s\S]*-webkit-backdrop-filter:\s*blur\(8px\)|@supports[\s\S]*-webkit-backdrop-filter:\s*blur\(8px\)/);
  assert.match(css, /\.share-modal-viewport\s*\{[\s\S]*align-items:\s*center;[\s\S]*justify-content:\s*center;/);
  assert.match(css, /\.share-modal-card\s*\{[\s\S]*max-width:\s*408px;[\s\S]*border-radius:\s*22px;/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /\.share-preview-stack/);
  assert.match(css, /@media\s*\(max-width:\s*560px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
