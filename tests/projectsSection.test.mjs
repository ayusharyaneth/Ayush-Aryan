import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('ProjectsSection refines Work cards to match ShareModal minimal visual system without removing info', () => {
  const jsx = read('src/components/home/ProjectsSection.jsx');
  const css = read('src/components/home/ProjectsSection.css');

  assert.match(jsx, /id="work"/);
  assert.match(jsx, /onSelectProject\(project\)/);
  assert.match(jsx, /e\.key === 'Enter' \|\| e\.key === ' '/);
  assert.match(jsx, /getDistinctStackSummary/);
  assert.match(jsx, /project-card-eyebrow/);
  assert.match(jsx, /project-card-highlight/);
  assert.match(jsx, /project-card-tech/);
  assert.match(jsx, /onError=/);
  assert.doesNotMatch(jsx, /project-card-img-gradient/);
  assert.doesNotMatch(jsx, /project-card-pill-top/);
  assert.doesNotMatch(jsx, /project-card-metric-pill/);

  assert.match(css, /\.project-deck-card\s*\{[\s\S]*border-radius:\s*18px;[\s\S]*border:\s*1px solid var\(--border-line\);/);
  assert.match(css, /inset 0 1px 0/);
  assert.match(css, /\.project-card-image-box\s*\{[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(css, /\.project-list-thumb\s*\{[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(css, /\.project-deck-card:focus-visible/);
  assert.match(css, /@media\s*\(max-width:\s*900px\)/);
  assert.match(css, /@media\s*\(max-width:\s*600px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});
