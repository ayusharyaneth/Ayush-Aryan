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

test('CaseStudyModal implements full-screen editorial layout, focus trap, scroll lock, and reduced motion', () => {
  const modal = read('src/components/overlays/CaseStudyModal.jsx');
  const css = read('src/components/overlays/CaseStudyModal.css');

  assert.match(modal, /role="dialog"/);
  assert.match(modal, /aria-modal="true"/);
  assert.match(modal, /aria-labelledby="case-study-title"/);
  assert.match(modal, /previousFocusRef/);
  assert.match(modal, /document\.body\.style\.overflow = 'hidden'/);
  assert.match(modal, /e\.key === 'Tab'/);
  assert.match(modal, /e\.key === 'Escape'/);
  assert.match(modal, /useReducedMotion/);
  assert.match(modal, /onError=/);
  assert.match(modal, /rel="noopener noreferrer"/);

  assert.match(css, /\.case-study-overlay\s*\{[\s\S]*position:\s*fixed;[\s\S]*inset:\s*0;/);
  assert.match(css, /\.case-study-visual\s*\{[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /@media\s*\(max-width:\s*480px\)/);
});
