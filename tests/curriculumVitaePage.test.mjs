import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VALID_PAGE_ROUTES,
  resolveRoute,
  isStandaloneCvHost,
  shouldRedirectCvToExternalHost
} from '../src/utils/routing.js';
import { portfolioData } from '../src/data/portfolioData.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('Standalone ayusharyan.cv host routing and ayusharyan.in external CV redirect rules are configured', () => {
  assert.equal(isStandaloneCvHost('ayusharyan.cv'), true);
  assert.equal(isStandaloneCvHost('www.ayusharyan.cv'), true);
  assert.equal(isStandaloneCvHost('ayusharyan.in'), false);
  assert.equal(isStandaloneCvHost('localhost', '?cv=1'), true);
  assert.equal(isStandaloneCvHost('localhost', ''), false);

  assert.equal(shouldRedirectCvToExternalHost('ayusharyan.in'), true);
  assert.equal(shouldRedirectCvToExternalHost('www.ayusharyan.in'), true);
  assert.equal(shouldRedirectCvToExternalHost('ayusharyan.cv'), false);
  assert.equal(shouldRedirectCvToExternalHost('localhost'), false);

  assert.deepEqual(resolveRoute('/', '', { isCvHost: true }), {
    view: 'curriculum-vitae',
    section: ''
  });
  assert.deepEqual(resolveRoute('/unknown-path', '', { isCvHost: true }), {
    view: 'curriculum-vitae',
    section: ''
  });

  const vercelConfig = JSON.parse(read('vercel.json'));
  const redirects = vercelConfig.redirects || [];
  assert.ok(
    redirects.some(
      (r) =>
        r.source === '/curriculum-vitae' &&
        r.destination === 'https://ayusharyan.cv' &&
        r.has?.some((h) => h.type === 'host' && h.value === 'ayusharyan.in')
    ),
    'Expected vercel.json redirect from ayusharyan.in/curriculum-vitae to https://ayusharyan.cv'
  );
  assert.ok(
    redirects.some(
      (r) =>
        r.source === '/resume' &&
        r.destination === 'https://ayusharyan.cv' &&
        r.has?.some((h) => h.type === 'host' && h.value === 'ayusharyan.in')
    ),
    'Expected vercel.json redirect from ayusharyan.in/resume to https://ayusharyan.cv'
  );

  const app = read('src/App.jsx');
  assert.match(app, /\{!isCvHost && \(\s*<Navbar/);
  assert.match(app, /\{!isCvHost && \(\s*<MobileBottomNav/);
});

test('Curriculum Vitae route is registered and legacy /resume resolves to it cleanly', () => {
  assert.ok(
    VALID_PAGE_ROUTES.includes('curriculum-vitae'),
    'Expected curriculum-vitae in VALID_PAGE_ROUTES'
  );
  assert.deepEqual(resolveRoute('/curriculum-vitae', ''), {
    view: 'curriculum-vitae',
    section: ''
  });
  assert.deepEqual(resolveRoute('/Curriculum-Vitae/', ''), {
    view: 'curriculum-vitae',
    section: ''
  });
  assert.deepEqual(resolveRoute('/', '#curriculum-vitae'), {
    view: 'curriculum-vitae',
    section: ''
  });
  assert.deepEqual(resolveRoute('/resume', ''), { view: 'curriculum-vitae', section: '' });
  assert.deepEqual(resolveRoute('/Resume/', ''), { view: 'curriculum-vitae', section: '' });
  assert.deepEqual(resolveRoute('/', '#resume'), { view: 'curriculum-vitae', section: '' });
  assert.deepEqual(resolveRoute('/', '#/resume'), { view: 'curriculum-vitae', section: '' });
});

test('Curriculum Vitae navigation link is ordered Home -> About -> Skills -> Curriculum Vitae -> Support everywhere', () => {
  const navbar = read('src/layouts/Navbar.jsx');
  const mobileNav = read('src/layouts/MobileBottomNav.jsx');
  const cmdPalette = read('src/features/command-palette/CommandPalette.jsx');
  const app = read('src/App.jsx');

  // Desktop Navbar exact default & legal link order
  const defaultNavBlock = navbar.match(/const DEFAULT_NAV_ITEMS = \[([\s\S]*?)\];/);
  assert.ok(defaultNavBlock, 'Expected DEFAULT_NAV_ITEMS in Navbar.jsx');
  const defaultIds = [...defaultNavBlock[1].matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(defaultIds, ['home', 'about', 'skills', 'curriculum-vitae', 'support']);

  const legalNavBlock = navbar.match(/const LEGAL_NAV_ITEMS = \[([\s\S]*?)\];/);
  assert.ok(legalNavBlock, 'Expected LEGAL_NAV_ITEMS in Navbar.jsx');
  const legalIds = [...legalNavBlock[1].matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(legalIds, ['home', 'about', 'privacy', 'terms', 'cookies']);

  assert.match(navbar, /href:\s*'\/curriculum-vitae'/);
  assert.match(navbar, /Curriculum Vitae/);

  // MobileBottomNav NAV_ITEMS exact order & click handling
  const mobileBlock = mobileNav.match(/const NAV_ITEMS = \[([\s\S]*?)\];/);
  assert.ok(mobileBlock, 'Expected NAV_ITEMS in MobileBottomNav.jsx');
  const ids = [...mobileBlock[1].matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['top', 'about', 'skills', 'curriculum-vitae', 'support']);
  assert.match(mobileNav, /targetId === 'curriculum-vitae'/);
  assert.match(mobileNav, /if \(view === 'curriculum-vitae'\) return CURRICULUM_VITAE_SECTIONS;/);

  // CommandPalette & App wiring
  assert.match(cmdPalette, /id:\s*'nav-curriculum-vitae'/);
  assert.match(cmdPalette, /onNavigate\?\.\('curriculum-vitae'\)/);
  assert.match(app, /'curriculum-vitae'/);
  assert.match(app, /<CurriculumVitaePage/);
  assert.match(app, /window\.history\.replaceState\(null,\s*'',\s*'\/curriculum-vitae'\)/);
});

test('Curriculum Vitae data contains only verified portfolio facts and omits unverified credentials', () => {
  const cv = portfolioData.curriculumVitae;
  assert.ok(cv, 'Expected portfolioData.curriculumVitae');
  assert.equal(cv.website, 'https://ayusharyan.in');
  assert.equal(cv.education?.[0]?.location, 'JBIT College of Pharmacy, Dehradun, UK');
  assert.match(cv.education?.[0]?.qualification || '', /B\.Pharm/);
  assert.deepEqual(cv.certifications, []);

  // Ensure dormant mock strings are excluded from verified Curriculum Vitae content
  const serialized = JSON.stringify(cv);
  for (const forbidden of ['Linear Dynamics', 'Supabase Partner Labs', 'Stripe', 'Forbes', 'CGPA', 'WWDC']) {
    assert.ok(!serialized.includes(forbidden), `Curriculum Vitae data must not include unverified string '${forbidden}'`);
  }
});

test('CurriculumVitaePage renders structured sections, BendingPageNav, and real downloadable CV PDF', () => {
  const jsx = read('src/pages/curriculum-vitae/CurriculumVitaePage.jsx');
  const css = read('src/pages/curriculum-vitae/CurriculumVitaePage.css');
  const indexCss = read('src/styles/index.css');
  const mobileNav = read('src/layouts/MobileBottomNav.jsx');

  // Interactive page navigation rail matches page section anchors
  for (const sectionId of [
    'cv-overview',
    'cv-summary',
    'cv-education',
    'cv-experience',
    'cv-currently-working',
    'cv-projects',
    'cv-skills',
    'cv-contact'
  ]) {
    assert.match(jsx, new RegExp(`id="${sectionId}"`), `Missing section anchor '${sectionId}' in CurriculumVitaePage`);
    assert.match(mobileNav, new RegExp(`id:\\s*'${sectionId}'`), `Missing mobile section '${sectionId}' in CURRICULUM_VITAE_SECTIONS`);
  }
  assert.match(jsx, /<BendingPageNav\s+sections=\{cvSections\}/);
  assert.ok(
    Array.isArray(portfolioData.curriculumVitae.currentlyWorkingOn) &&
      portfolioData.curriculumVitae.currentlyWorkingOn.some((item) => item.name === 'Still Thinking of Name'),
    'Expected Still Thinking of Name in curriculumVitae.currentlyWorkingOn'
  );

  // Download CV points directly to the generated static A4 PDF asset
  assert.match(jsx, /Download CV/);
  assert.match(jsx, /curriculum vitae/);
  assert.match(jsx, /href="\/Ayush_Aryan_CV\.pdf"/);
  assert.match(jsx, /download="Ayush_Aryan_CV\.pdf"/);
  assert.doesNotMatch(jsx, /window\.print/);

  const pdfPath = path.join(root, 'public', 'Ayush_Aryan_CV.pdf');
  assert.ok(fs.existsSync(pdfPath), 'Expected static CV PDF in public/Ayush_Aryan_CV.pdf');
  const pdfRaw = fs.readFileSync(pdfPath).toString('latin1');
  assert.ok(pdfRaw.startsWith('%PDF-'), 'Expected valid PDF header');
  assert.match(pdfRaw, /\/Type\s*\/Pages[\s\S]{0,120}\/Count\s+2\b/);
  assert.match(pdfRaw, /mailto:contact@ayusharyan\.in/);
  assert.match(pdfRaw, /https:\/\/orcid\.org\/0009-0005-0633-4487/);

  // Empty certifications section is guarded cleanly
  assert.match(jsx, /certificationsList\.length > 0/);

  // Print CSS hides UI chrome cleanly and styles crisp white document margins
  assert.match(indexCss, /@media print[\s\S]*\.navbar-header[\s\S]*\.mobile-bottom-nav-root[\s\S]*display:\s*none\s*!important;/);
  assert.match(css, /@page\s*\{/);
  assert.match(css, /@media print\s*\{/);
  assert.match(css, /break-inside:\s*avoid;/);
  assert.doesNotMatch(jsx, /skill\.note/);

  // Skills exclude Blogging and remain ordered by increasing name length per group
  for (const group of portfolioData.skills.groups) {
    assert.ok(!group.items.some((item) => item.name === 'Blogging'), 'Unexpected Blogging skill entry');
    for (let i = 1; i < group.items.length; i += 1) {
      assert.ok(
        group.items[i].name.length >= group.items[i - 1].name.length,
        `Expected skills in ${group.id} to be ordered by increasing length`
      );
    }
  }
});
