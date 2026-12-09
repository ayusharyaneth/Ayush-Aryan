import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('ProjectsSection refines Work cards to match ShareModal minimal visual system without removing info', () => {
  const jsx = read('src/features/work/ProjectsSection.jsx');
  const css = read('src/features/work/ProjectsSection.css');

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

test('MobileExpandableProjects implements mobile-only Aceternity Expandable Cards list and preserves desktop Work', () => {
  const projectsJsx = read('src/features/work/ProjectsSection.jsx');
  const projectsCss = read('src/features/work/ProjectsSection.css');
  const mobileJsx = read('src/features/work/MobileExpandableProjects.jsx');
  const mobileCss = read('src/features/work/MobileExpandableProjects.css');

  // Strict <= 720px mobile-only boundary; desktop Grid/List & styles preserved intact
  assert.match(projectsJsx, /MOBILE_WORK_MEDIA_QUERY = '\(max-width: 720px\)'/);
  assert.match(projectsJsx, /isMobile \? \(\s*<MobileExpandableProjects projects=\{displayProjects\} \/>/);
  assert.match(projectsJsx, /!isMobile &&/);
  assert.doesNotMatch(projectsCss, /mobile-expand/);

  assert.match(mobileCss, /@media \(min-width: 721px\)\s*\{[\s\S]*display:\s*none\s*!important;/);
  assert.match(mobileCss, /@media \(max-width: 720px\)/);

  // Aceternity UI pattern: vertical list + LayoutGroup + single AnimatePresence + aspect-locked layoutId + Escape/X close + scroll lock
  assert.match(mobileJsx, /LayoutGroup/);
  assert.match(mobileJsx, /AnimatePresence/);
  assert.match(mobileJsx, /layoutId=/);
  assert.match(mobileJsx, /<ul className="mobile-expand-list"/);
  assert.match(mobileJsx, /createPortal/);
  assert.match(mobileJsx, /backdropPressRef/);
  assert.match(mobileJsx, /event\.key === 'Escape'/);
  assert.match(mobileJsx, /aria-label="Close expanded project card"/);
  assert.match(mobileJsx, /window\.lenis\?\.stop\(\)/);
  assert.match(mobileJsx, /preventScroll:\s*true/);
  assert.match(mobileJsx, /useReducedMotion/);
  assert.match(mobileJsx, /popstate/);

  // Editorial collapsed row & calm project-detail sheet (no FLIP text distortion or tag pill clutter)
  assert.match(mobileJsx, /mobile-expand-row-meta/);
  assert.match(mobileJsx, /mobile-expand-detail-topbar/);
  assert.doesNotMatch(mobileJsx, /activeProject\.dateLabel/);
  assert.match(mobileJsx, /mobile-expand-detail-stack/);
  assert.match(mobileJsx, /activeStackLine = getCompactStackSummary/);
  assert.match(mobileJsx, /mobile-expand-header-actions[\s\S]*Preview[\s\S]*Source/);
  assert.doesNotMatch(mobileJsx, /Visit Project/);
  assert.match(mobileJsx, /getCompactStackSummary/);
  assert.doesNotMatch(mobileJsx, /mobile-work-title-/);
  assert.doesNotMatch(mobileJsx, /mobile-work-cta-/);
  assert.match(mobileCss, /\.mobile-expand-row-thumb[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(mobileCss, /\.mobile-expand-modal-media[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(mobileCss, /touch-action:\s*none;/);
});

test('DesktopHoverImageList defaults desktop Work to vertical list with spring cursor-following preview and zero mobile impact', () => {
  const projectsJsx = read('src/features/work/ProjectsSection.jsx');
  const desktopJsx = read('src/features/work/DesktopHoverImageList.jsx');
  const desktopCss = read('src/features/work/DesktopHoverImageList.css');

  // Defaults to vertical hover-image list on desktop while keeping mobile untouched
  assert.match(projectsJsx, /const \[viewMode, setViewMode\] = useState\('list'\);/);
  assert.match(projectsJsx, /<DesktopHoverImageList/);
  assert.match(desktopCss, /@media \(max-width: 720px\)\s*\{[\s\S]*display:\s*none\s*!important;/);
  assert.match(desktopCss, /@media \(min-width: 721px\)/);

  // Aceternity + ObsidianUI mechanics via Motion without extra animation deps
  assert.match(desktopJsx, /useMotionValue/);
  assert.match(desktopJsx, /useSpring/);
  assert.match(desktopJsx, /useVelocity/);
  assert.match(desktopJsx, /useTransform/);
  assert.match(desktopJsx, /AnimatePresence/);
  assert.match(desktopJsx, /e\.pointerType && e\.pointerType !== 'mouse'/);
  assert.match(desktopJsx, /desktop-hover-preview-reel/);
  assert.match(desktopJsx, /onSelectProject\?\.\(project\)/);
  assert.match(desktopJsx, /useReducedMotion/);

  // Floating preview never intercepts clicks or causes horizontal scroll, and renders coordinated project info
  assert.match(desktopJsx, /desktop-hover-row-stack/);
  assert.match(desktopJsx, /desktop-hover-preview-details/);
  assert.match(desktopJsx, /desktop-hover-preview-title/);
  assert.match(desktopJsx, /desktop-hover-preview-tagline/);
  assert.match(desktopJsx, /desktop-hover-preview-footer/);
  assert.doesNotMatch(desktopJsx, /desktop-hover-preview-date/);
  assert.match(desktopJsx, /desktop-hover-preview-fallback/);
  assert.match(desktopCss, /\.desktop-hover-preview-card\s*\{[\s\S]*pointer-events:\s*none;/);
  assert.match(desktopCss, /\.desktop-hover-preview-stage\s*\{[\s\S]*aspect-ratio:\s*2\s*\/\s*1;/);
  assert.match(desktopCss, /\.theme-light \.desktop-hover-preview-card/);
  assert.match(desktopCss, /@media \(prefers-reduced-motion: reduce\)/);
});

test('Selected Work projects list Ayush Portfolio first above DroidScan for desktop and mobile views', async () => {
  const { portfolioData } = await import('../src/data/portfolioData.js');
  const ids = portfolioData.projects.map((p) => p.id);
  const portfolioIndex = ids.indexOf('ayush-portfolio');
  const droidscanIndex = ids.indexOf('droidscan');

  assert.notEqual(portfolioIndex, -1);
  assert.notEqual(droidscanIndex, -1);
  assert.ok(portfolioIndex < droidscanIndex);
  assert.equal(portfolioData.projects[0].eyebrow, '01 / Personal Website');
  assert.equal(portfolioData.projects[1].eyebrow, '02 / Telegram Security Bot');
});
