import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildContributionCalendar,
  extractRepoCreationsByDate,
  formatContributionDate,
  mapCountToIntensityLevel
} from '../src/services/githubActivity.js';

const root = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(root, relPath), 'utf8');

function generateDateSeries(startIso, daysCount, activeMap = {}) {
  const [y, m, d] = startIso.split('-').map(Number);
  const out = [];
  for (let i = 0; i < daysCount; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    const date = dt.toISOString().slice(0, 10);
    const count = activeMap[date] ?? 0;
    out.push({
      date,
      count,
      level: mapCountToIntensityLevel(count, 16)
    });
  }
  return out;
}

test('formatContributionDate handles year boundaries and leap day without timezone drift', () => {
  assert.equal(formatContributionDate('2025-12-31'), 'Dec 31, 2025');
  assert.equal(formatContributionDate('2026-01-01'), 'Jan 1, 2026');
  assert.equal(formatContributionDate('2024-02-29'), 'Feb 29, 2024');
});

test('mapCountToIntensityLevel maps zero and progressive counts consistently', () => {
  assert.equal(mapCountToIntensityLevel(0, 12), 0);
  assert.ok(mapCountToIntensityLevel(1, 12) >= 1);
  assert.equal(mapCountToIntensityLevel(12, 12), 4);
  assert.ok(mapCountToIntensityLevel(3, 12) <= mapCountToIntensityLevel(8, 12));
});

test('extractRepoCreationsByDate groups real repo creations and ignores forks', () => {
  const repos = [
    { name: 'Ayush-Aryan', created_at: '2026-10-11T04:33:25Z', fork: false },
    { name: 'DroidScan', created_at: '2026-10-24T06:26:38Z', fork: false },
    { name: 'ayusharyaneth', created_at: '2026-10-24T09:39:40Z', fork: false },
    { name: 'forked-repo', created_at: '2026-11-01T00:00:00Z', fork: true }
  ];

  const grouped = extractRepoCreationsByDate(repos);
  assert.deepEqual(grouped['2026-10-11'], ['Ayush-Aryan']);
  assert.deepEqual(grouped['2026-10-24'], ['DroidScan', 'ayusharyaneth']);
  assert.equal(grouped['2026-11-01'], undefined);
});

test('buildContributionCalendar aligns 12-month boundary, leap days, weekday rows, and month labels', () => {
  const series = generateDateSeries('2025-12-07', 366, {
    '2025-12-31': 3,
    '2026-01-01': 5,
    '2026-10-11': 7
  });
  const reposMap = { '2026-10-11': ['Ayush-Aryan'] };

  const cal = buildContributionCalendar(series, reposMap);
  assert.equal(cal.totalCommits, 15);
  assert.equal(cal.hasRepoEvents, true);
  assert.equal(cal.weeks.length, 53);
  for (const wk of cal.weeks) {
    assert.equal(wk.length, 7);
  }
  assert.equal(cal.monthLabels[0].label, 'Dec');
  assert.equal(cal.monthLabels[1].label, 'Jan');
  assert.equal(cal.monthLabels[cal.monthLabels.length - 1].label, 'Nov');

  // Leap year Feb 29, 2024 is a Thursday (row index 4 in Sunday=0..Saturday=6)
  const leapSeries = generateDateSeries('2024-02-01', 35, { '2024-02-29': 4 });
  const leapCal = buildContributionCalendar(leapSeries);
  const allLeapDays = leapCal.weeks.flatMap((wk, wIdx) =>
    wk.map((d, dIdx) => (d ? { ...d, wIdx, dIdx } : null)).filter(Boolean)
  );
  const feb29 = allLeapDays.find((d) => d.date === '2024-02-29');
  assert.ok(feb29, 'Expected Feb 29, 2024 in leap calendar');
  assert.equal(feb29.dIdx, 4);
  assert.equal(feb29.count, 4);
});

test('GithubHeatmap implements circular UI, real APIs, loading/error states, and dark/light accessibility', () => {
  const jsx = read('src/pages/home/GithubHeatmap.jsx');
  const css = read('src/pages/home/GithubHeatmap.css');

  // Uses real public APIs without hardcoded sample fallback data, starting Sep 6, 2026
  assert.match(jsx, /ACTIVITY_START_DATE = '2026-09-06'/);
  assert.match(jsx, /username = 'ayusharyaneth'/);
  assert.match(jsx, /github-contributions-api\.jogruber\.de\/v4\//);
  assert.match(jsx, /api\.github\.com\/users\//);
  assert.doesNotMatch(jsx, /githubContributions\.json/);
  assert.match(jsx, /status === 'loading'/);
  assert.match(jsx, /status === 'error'/);
  assert.match(jsx, /Retry/);

  // Filtering calendar by startDate ('2026-09-06') trims earlier days and keeps Sep..Dec labels
  const fullYear = generateDateSeries('2025-12-07', 366, {
    '2026-05-01': 99,
    '2026-10-11': 5,
    '2026-11-15': 3,
    '2026-12-07': 4
  });
  const sepCal = buildContributionCalendar(fullYear, {}, { startDate: '2026-09-06' });
  assert.equal(sepCal.effectiveStartDate, '2026-09-06');
  assert.equal(sepCal.totalCommits, 12);
  assert.deepEqual(
    sepCal.monthLabels.map((m) => m.label),
    ['Sep', 'Oct', 'Nov', 'Dec']
  );

  // Visual match to screenshot: circular cells, counts, real repo event marker, Less/More legend
  assert.match(jsx, /<circle/);
  assert.match(jsx, /github-day-count/);
  assert.match(jsx, /Less/);
  assert.match(jsx, /More/);
  assert.match(jsx, /New repo/);
  assert.match(jsx, /github-heatmap-tooltip/);

  // Theme, mobile horizontal container scroll, and reduced motion
  assert.match(css, /--gh-l0:\s*#161b22;/);
  assert.match(css, /\.theme-light \.github-contributions-card/);
  assert.match(css, /\.github-calendar-container[\s\S]*overflow-x:\s*auto;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);

  // Live Vercel CSP must allow GitHub API repo lookups and stale caches without reposFetched re-fetch
  const vercel = read('vercel.json');
  assert.match(vercel, /connect-src[^"]*https:\/\/github-contributions-api\.jogruber\.de[^"]*https:\/\/api\.github\.com/);
  assert.match(jsx, /reposFetched/);
});
