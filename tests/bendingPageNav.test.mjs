import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { legalDocuments } from '../src/data/legalData.js';
import { portfolioData } from '../src/data/portfolioData.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('BendingPageNav targets match all homepage section IDs and App renders it in Home view', () => {
  const nav = read('src/components/BendingPageNav.jsx');
  const home = read('src/pages/home/HomePage.jsx');
  const hero = read('src/pages/home/HeroSection.jsx');
  const projects = read('src/features/work/ProjectsSection.jsx');
  const contact = read('src/pages/home/ContactSection.jsx');

  for (const id of ['top', 'activity', 'work', 'contact']) {
    assert.match(nav, new RegExp(`id:\\s*'${id}'`), `Missing section id '${id}' in BendingPageNav`);
  }

  assert.match(hero, /id="top"/);
  assert.match(home, /id="activity"/);
  assert.match(projects, /id="work"/);
  assert.match(contact, /id="contact"/);

  const homeBranchStart = home.indexOf('/* Hero Section */');
  const navRenderIdx = home.indexOf('<BendingPageNav />');
  assert.ok(navRenderIdx !== -1, 'BendingPageNav must be rendered in HomePage.jsx');
  assert.ok(navRenderIdx < homeBranchStart, 'BendingPageNav must be rendered above HeroSection');
  assert.equal(home.indexOf('<BendingPageNav />', navRenderIdx + 1), -1, 'BendingPageNav must render once in HomePage.jsx');
});

test('Shared BendingPageNav is desktop-only, uses IntersectionObserver, smoothScrollTo, and reduced-motion', () => {
  const nav = read('src/components/BendingPageNav.jsx');
  const css = read('src/components/BendingPageNav.css');

  assert.match(nav, /min-width:\s*1200px/);
  assert.match(nav, /if\s*\(!isDesktop\s*\|\|\s*sections\.length\s*<\s*2\)\s*return\s*null/);
  assert.match(nav, /new IntersectionObserver/);
  assert.match(nav, /smoothScrollTo\(/);
  assert.match(nav, /useReducedMotion/);
  assert.match(nav, /aria-current=/);
  assert.match(nav, /MAX_BEND_X\s*=\s*-4\.2/);
  assert.match(nav, /animate\(/);
  assert.match(nav, /clickSeqRef/);

  assert.match(css, /\.bending-page-nav\s*\{\s*display:\s*none;/);
  assert.match(css, /@media\s*\(min-width:\s*1200px\)/);
  assert.match(css, /top:\s*clamp\(128px,\s*24vh,\s*210px\);/);
  assert.match(css, /left:\s*calc\(50%\s*\+\s*\(var\(--max-content-width\)\s*\/\s*2\)\s*\+\s*24px\)/);
  assert.match(css, /width:\s*min\(154px,\s*calc\(50%\s*-\s*\(var\(--max-content-width\)\s*\/\s*2\)\s*-\s*34px\)\)/);
  assert.match(css, /gap:\s*2px;/);
  assert.match(css, /height:\s*30px;/);
  assert.match(css, /font-size:\s*0\.78rem;/);
  assert.match(css, /text-overflow:\s*ellipsis;/);
  assert.match(css, /\.bending-page-nav-link\s*\{[\s\S]*transform:\s*translateX\(0\);/);
  assert.match(css, /\.bending-page-nav-link\.is-active\s*\{[\s\S]*transform:\s*translateX\(-6px\);/);
  assert.doesNotMatch(css, /drop-shadow\(/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('AboutPage wires BendingPageNav with its 6 ordered sections and matching DOM IDs', () => {
  const about = read('src/pages/about/AboutPage.jsx');
  const expected = [
    ['about-overview', 'Overview'],
    ['about-story', 'Story'],
    ['about-beyond-academics', 'Beyond Academics'],
    ['about-approach', 'Approach'],
    ['about-current-focus', 'Current Focus'],
    ['about-connect', 'Connect']
  ];

  let lastIndex = -1;
  for (const [id, label] of expected) {
    const pattern = new RegExp(`id:\\s*'${id}',\\s*label:\\s*'${label}'`);
    const match = about.match(pattern);
    assert.ok(match, `Missing About section nav entry ${id} / ${label}`);
    assert.ok(match.index > lastIndex, `About section ${id} out of order`);
    lastIndex = match.index;
    assert.match(about, new RegExp(`id="${id}"`), `Missing DOM id="${id}" in AboutPage`);
  }
  assert.match(about, /<BendingPageNav\s+sections=\{ABOUT_SECTIONS\}/);
});

test('SkillsPage and SupportPage wire BendingPageNav with matching section IDs', () => {
  const skills = read('src/pages/skills/SkillsPage.jsx');
  assert.match(skills, /id="skills-overview"/);
  assert.match(skills, /id=\{`skills-\$\{group\.id\}`\}/);
  assert.match(skills, /id="skills-evidence"/);
  assert.match(skills, /<BendingPageNav\s+sections=\{skillsSections\}/);
  for (const group of portfolioData.skills.groups) {
    assert.ok(group.navLabel, `Missing navLabel on skills group ${group.id}`);
  }

  const support = read('src/pages/support/SupportPage.jsx');
  for (const [id, label] of [
    ['support-overview', 'Overview'],
    ['support-quick', 'Quick Support'],
    ['support-crypto', 'Crypto'],
    ['support-why', 'Why It Helps']
  ]) {
    assert.match(support, new RegExp(`id:\\s*'${id}',\\s*label:\\s*'${label}'`));
    assert.match(support, new RegExp(`id="${id}"`));
  }
  assert.match(support, /<BendingPageNav\s+sections=\{SUPPORT_SECTIONS\}/);
});

test('LegalPage wires BendingPageNav across Privacy, Terms, and Cookies with dynamic section IDs', () => {
  const legal = read('src/pages/legal/LegalPage.jsx');
  const privacy = read('src/pages/legal/privacy/PrivacyPage.jsx');
  const terms = read('src/pages/legal/terms/TermsPage.jsx');
  const cookies = read('src/pages/legal/cookies/CookiesPage.jsx');

  assert.match(privacy, /legalDocuments\.privacy/);
  assert.match(terms, /legalDocuments\.terms/);
  assert.match(cookies, /legalDocuments\.cookies/);
  assert.match(legal, /id=\{`legal-\$\{doc\.id\}-overview`\}/);
  assert.match(legal, /id=\{`legal-\$\{doc\.id\}-\$\{section\.num\}`\}/);
  assert.match(legal, /<BendingPageNav[\s\S]*key=\{doc\.id\}[\s\S]*sections=\{legalSections\}/);

  for (const docId of ['privacy', 'terms', 'cookies']) {
    const doc = legalDocuments[docId];
    assert.ok(doc?.sections?.length >= 5, `Expected sections in legalDocuments.${docId}`);
    for (const section of doc.sections) {
      assert.ok(section.navLabel, `Missing navLabel on ${docId} section ${section.num}`);
    }
  }
});
