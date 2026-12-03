import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { portfolioData } from '../src/data/portfolioData.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('All portfolio projects contain complete case-study data and existing visual assets', () => {
  assert.ok(portfolioData.projects.length >= 3);
  for (const project of portfolioData.projects) {
    assert.ok(project.id && project.title && project.tagline, `Missing identity fields on ${project.id}`);
    assert.ok(project.description && project.metrics, `Missing summary/metrics on ${project.id}`);
    assert.ok(project.caseStudy?.problem && project.caseStudy?.solution && project.caseStudy?.outcome, `Missing caseStudy on ${project.id}`);
    assert.ok(Array.isArray(project.technologies) && project.technologies.length > 0, `Missing technologies on ${project.id}`);
    assert.ok(project.githubUrl, `Missing githubUrl on ${project.id}`);
    const assetPath = path.join(root, 'public', project.image.replace(/^\//, ''));
    assert.ok(fs.existsSync(assetPath), `Missing visual asset ${project.image} for ${project.id}`);
  }
});

test('CaseStudyModal implements compact centered popup card, highlights, stack, blur portal, and accessibility', () => {
  const modal = read('src/components/overlays/CaseStudyModal.jsx');
  const css = read('src/components/overlays/CaseStudyModal.css');
  const app = read('src/App.jsx');

  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /aria-labelledby="case-study-title"/);
  assert.match(modal, /createPortal/);
  assert.match(modal, /useIsPresent/);
  assert.match(modal, /previousFocusRef/);
  assert.match(modal, /scrollBodyRef/);
  assert.match(modal, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(modal, /e\.key === 'Tab'/);
  assert.match(modal, /e\.key === 'Escape'/);
  assert.match(modal, /onClick=\{handleClose\}/);
  assert.match(modal, /onClick=\{\(e\) => e\.stopPropagation\(\)\}/);
  assert.match(modal, /useReducedMotion/);
  assert.match(modal, /case-study-eyebrow-num/);
  assert.match(modal, /case-study-outcome/);
  assert.match(modal, /case-study-actions-bar/);
  assert.doesNotMatch(modal, /case-study-highlights-list/);
  assert.doesNotMatch(modal, /Built With/);
  assert.doesNotMatch(modal, /Why I Built It/);
  assert.doesNotMatch(modal, /How It Works/);
  assert.doesNotMatch(modal, /case-study-visual/);
  assert.match(modal, /rel="noopener noreferrer"/);

  assert.match(app, /<AnimatePresence>[\s\S]*<CaseStudyModal/);

  assert.match(css, /\.case-study-root\s*\{[\s\S]*position:\s*fixed;[\s\S]*inset:\s*0;[\s\S]*z-index:\s*1050;/);
  assert.match(css, /\.case-study-viewport\s*\{[\s\S]*align-items:\s*center;[\s\S]*justify-content:\s*center;/);
  assert.match(css, /\.case-study-card\s*\{[\s\S]*max-width:\s*500px;[\s\S]*border-radius:\s*20px;/);
  assert.match(css, /\.case-study-popup-body\s*\{[\s\S]*overflow-y:\s*auto;/);
  assert.doesNotMatch(css, /\.case-study-visual/);
  assert.match(css, /@media\s*\(max-width:\s*560px\)/);
  assert.match(css, /@media\s*\(max-width:\s*420px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
