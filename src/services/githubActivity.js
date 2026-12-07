export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * Format YYYY-MM-DD cleanly into "MMM D, YYYY" without local timezone drift.
 */
export function formatContributionDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(year) || Number.isNaN(monthIdx) || Number.isNaN(day) || !MONTH_NAMES[monthIdx]) {
    return dateStr;
  }
  return `${MONTH_NAMES[monthIdx]} ${day}, ${year}`;
}

/**
 * Map a contribution count to intensity level (0..4) when API level is absent.
 */
export function mapCountToIntensityLevel(count, maxCount = 12) {
  if (!count || count <= 0) return 0;
  const safeMax = Math.max(4, maxCount);
  const ratio = count / safeMax;
  if (ratio <= 0.2) return 1;
  if (ratio <= 0.45) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/**
 * Group owned GitHub repositories by UTC creation date (YYYY-MM-DD).
 */
export function extractRepoCreationsByDate(repos = []) {
  if (!Array.isArray(repos)) return {};
  const map = {};
  for (const repo of repos) {
    if (!repo || !repo.created_at || !repo.name || repo.fork) continue;
    const dateKey = String(repo.created_at).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;
    if (!map[dateKey]) {
      map[dateKey] = [];
    }
    if (!map[dateKey].includes(repo.name)) {
      map[dateKey].push(repo.name);
    }
  }
  return map;
}

function toUtcDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  return new Date(Date.UTC(y, m - 1, d));
}

function toIsoDateStr(utcDate) {
  const yyyy = utcDate.getUTCFullYear();
  const mm = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Build a 7-row weekday calendar grid (Sunday=0..Saturday=6) aligned in UTC across
 * year boundaries and leap years, plus aligned month labels and real repo-creation events.
 */
export function buildContributionCalendar(
  rawContributions = [],
  repoCreationsByDate = {},
  { startDate = null } = {}
) {
  let validDays = Array.isArray(rawContributions)
    ? rawContributions.filter((d) => d && /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    : [];

  if (startDate) {
    validDays = validDays.filter((d) => d.date >= startDate);
  }

  if (!validDays.length) {
    return {
      weeks: [],
      monthLabels: [],
      totalCommits: 0,
      hasRepoEvents: false,
      effectiveStartDate: null,
      effectiveEndDate: null
    };
  }

  const sorted = [...validDays].sort((a, b) => a.date.localeCompare(b.date));
  const effectiveStartDate = sorted[0].date;
  const effectiveEndDate = sorted[sorted.length - 1].date;
  const maxObserved = sorted.reduce((m, d) => Math.max(m, d.count || 0), 0);

  const firstUtc = toUtcDate(sorted[0].date);
  const startDayOfWeek = firstUtc.getUTCDay(); // 0 (Sun) .. 6 (Sat)

  const padded = [];
  for (let i = startDayOfWeek; i > 0; i--) {
    const padUtc = new Date(firstUtc);
    padUtc.setUTCDate(padUtc.getUTCDate() - i);
    const iso = toIsoDateStr(padUtc);
    padded.push({
      date: iso,
      count: 0,
      level: 0,
      inRange: false,
      createdRepos: []
    });
  }

  let hasRepoEvents = false;
  let totalCommits = 0;

  for (const day of sorted) {
    const count = Math.max(0, Number(day.count) || 0);
    const level =
      typeof day.level === 'number' && day.level >= 0 && day.level <= 4
        ? day.level
        : mapCountToIntensityLevel(count, maxObserved);
    const createdRepos = repoCreationsByDate[day.date] || [];
    if (createdRepos.length > 0) hasRepoEvents = true;
    totalCommits += count;

    padded.push({
      date: day.date,
      count,
      level,
      inRange: true,
      createdRepos
    });
  }

  const weekColumns = [];
  for (let i = 0; i < padded.length; i += 7) {
    const chunk = padded.slice(i, i + 7);
    while (chunk.length < 7) {
      chunk.push(null);
    }
    weekColumns.push(chunk);
  }

  // Place each month label at the first week whose starting in-range day enters that YYYY-MM
  const rawMonthLabels = [];
  let lastMonthKey = '';
  weekColumns.forEach((week, wIdx) => {
    const firstInRangeDay = week.find((day) => day && day.inRange);
    if (!firstInRangeDay) return;

    const monthKey = firstInRangeDay.date.slice(0, 7);
    if (monthKey !== lastMonthKey) {
      const mIdx = parseInt(firstInRangeDay.date.split('-')[1], 10) - 1;
      rawMonthLabels.push({
        weekIndex: wIdx,
        label: MONTH_NAMES[mIdx],
        monthKey
      });
      lastMonthKey = monthKey;
    }
  });

  // Prevent leading or trailing 1-week collisions across year rollovers (e.g. Dec..Nov)
  // while keeping distinct active months like Dec at the end of a Sep–Dec range.
  const filteredMonthLabels = rawMonthLabels.filter((item, idx) => {
    if (idx === 0 && rawMonthLabels[1] && rawMonthLabels[1].weekIndex - item.weekIndex < 2) {
      return false;
    }
    if (
      idx === rawMonthLabels.length - 1 &&
      idx > 0 &&
      item.label === rawMonthLabels[0].label &&
      weekColumns.length - item.weekIndex < 2
    ) {
      return false;
    }
    return true;
  });

  return {
    weeks: weekColumns,
    monthLabels: filteredMonthLabels,
    totalCommits,
    hasRepoEvents,
    effectiveStartDate,
    effectiveEndDate
  };
}
