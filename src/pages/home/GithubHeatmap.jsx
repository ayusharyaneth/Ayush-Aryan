import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GithubIcon, ExternalLinkIcon } from '../../components/Icons';
import { sound } from '../../utils/soundEffects';
import {
  buildContributionCalendar,
  extractRepoCreationsByDate,
  formatContributionDate
} from '../../services/githubActivity';
import './GithubHeatmap.css';

const ACTIVITY_START_DATE = '2026-09-06';
const CACHE_TTL_MS = 15 * 60 * 1000;
const CELL_SIZE = 13;
const CELL_GAP = 2;
const CELL_STEP = CELL_SIZE + CELL_GAP;
const CELL_RADIUS = 6.2;
const MONTH_ROW_HEIGHT = 18;
const LEVELS = [0, 1, 2, 3, 4];

function readCachedActivity(cacheKey) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.contributions) && parsed.contributions.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage corruption cleanly
  }
  return null;
}

async function fetchGithubActivityPayload(username, signal) {
  const [contribRes, reposRes] = await Promise.all([
    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=last`, {
      signal
    }),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner`,
      { signal }
    ).catch(() => null)
  ]);

  if (!contribRes.ok) {
    throw new Error(`Contributions API returned ${contribRes.status}`);
  }

  const contribJson = await contribRes.json();
  if (!Array.isArray(contribJson?.contributions) || !contribJson.contributions.length) {
    throw new Error('Empty GitHub contributions payload');
  }

  let reposByDate = {};
  const reposFetched = Boolean(reposRes && reposRes.ok);
  if (reposFetched) {
    try {
      const reposJson = await reposRes.json();
      reposByDate = extractRepoCreationsByDate(reposJson);
    } catch {
      reposByDate = {};
    }
  }

  return {
    contributions: contribJson.contributions,
    total: contribJson.total || null,
    reposByDate,
    reposFetched,
    fetchedAt: Date.now()
  };
}

export default function GithubHeatmap({
  username = 'ayusharyaneth',
  profileUrl = 'https://github.com/ayusharyaneth/',
  startDate = ACTIVITY_START_DATE,
  style = {}
}) {
  const cacheKey = `github_contrib_${username}`;
  const initialCache = readCachedActivity(cacheKey);

  const cardRef = useRef(null);
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);

  const [activity, setActivity] = useState(initialCache);
  const [status, setStatus] = useState(initialCache ? 'ready' : 'loading');
  const [reloadTick, setReloadTick] = useState(0);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [tooltipPos, setTooltipPos] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const cached = readCachedActivity(cacheKey);
    const isFresh =
      cached?.fetchedAt &&
      Date.now() - cached.fetchedAt < CACHE_TTL_MS &&
      cached.contributions.length >= 300 &&
      Boolean(cached.reposFetched);

    if (isFresh && reloadTick === 0) {
      return undefined;
    }

    fetchGithubActivityPayload(username, controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        setActivity(payload);
        setStatus('ready');
        try {
          localStorage.setItem(cacheKey, JSON.stringify(payload));
        } catch {
          // Ignore storage quota restrictions
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
      });

    return () => {
      controller.abort();
    };
  }, [username, cacheKey, reloadTick]);

  const { weeks, monthLabels, totalCommits, hasRepoEvents, effectiveStartDate } = useMemo(
    () => buildContributionCalendar(activity?.contributions, activity?.reposByDate || {}, { startDate }),
    [activity, startDate]
  );

  const isPartialWindow = weeks.length > 0 && weeks.length < 52;
  const rangeSummary =
    isPartialWindow && effectiveStartDate
      ? `since ${formatContributionDate(effectiveStartDate)}`
      : 'in the last 12 months';

  // Automatically align horizontal scroll on narrow mobile screens to the most recent month
  useEffect(() => {
    if (status !== 'ready' || !containerRef.current) return;
    const el = containerRef.current;
    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    }
  }, [status, weeks.length]);

  // Dismiss tooltip when tapping outside the card on touch devices
  useEffect(() => {
    if (!hoveredCell) return;

    const handleOutside = (e) => {
      if (cardRef.current && !cardRef.current.contains(e.target)) {
        setHoveredCell(null);
        setTooltipPos(null);
      }
    };

    document.addEventListener('pointerdown', handleOutside, { passive: true });
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [hoveredCell]);

  const lastMonthLabel = monthLabels[monthLabels.length - 1];
  const trailingLabelPad =
    lastMonthLabel && weeks.length - lastMonthLabel.weekIndex <= 2 ? 18 : 0;
  const totalWidth = Math.max(208, weeks.length * CELL_STEP - CELL_GAP + trailingLabelPad);
  const totalHeight = MONTH_ROW_HEIGHT + 7 * CELL_STEP - CELL_GAP;
  const svgMaxWidth = `${Math.round(totalWidth * 1.45)}px`;
  const svgMinWidth = `${Math.min(660, Math.round(totalWidth * 1.25))}px`;

  const showCellTooltip = useCallback((targetEl, day) => {
    if (!day || !day.inRange || !cardRef.current || !targetEl) return;
    const cellRect = targetEl.getBoundingClientRect();
    const cardRect = cardRef.current.getBoundingClientRect();

    setHoveredCell({
      ...day,
      formattedDate: formatContributionDate(day.date),
      cellCenterX: cellRect.left - cardRect.left + cellRect.width / 2,
      cellTopY: cellRect.top - cardRect.top
    });
  }, []);

  const clearCellTooltip = useCallback(() => {
    setHoveredCell(null);
    setTooltipPos(null);
  }, []);

  useLayoutEffect(() => {
    if (!hoveredCell || !cardRef.current || !tooltipRef.current) {
      setTooltipPos(null);
      return;
    }

    const cardRect = cardRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const tooltipWidth = tooltipRect.width || 190;
    const halfWidth = tooltipWidth / 2;

    const minCenter = halfWidth + 12;
    const maxCenter = Math.max(minCenter, cardRect.width - halfWidth - 12);
    const clampedCenter = Math.max(minCenter, Math.min(hoveredCell.cellCenterX, maxCenter));

    const maxArrowShift = Math.max(0, halfWidth - 12);
    const rawArrowOffset = hoveredCell.cellCenterX - clampedCenter;
    const arrowOffset = Math.max(-maxArrowShift, Math.min(rawArrowOffset, maxArrowShift));

    setTooltipPos({
      left: clampedCenter,
      top: Math.max(40, hoveredCell.cellTopY - 8),
      arrowOffset
    });
  }, [hoveredCell]);

  const renderCellSummary = (cell) => {
    const baseText =
      cell.count === 0
        ? 'No contributions'
        : `${cell.count} contribution${cell.count > 1 ? 's' : ''}`;
    const repoNote = cell.createdRepos?.length
      ? ` · New repo: ${cell.createdRepos.join(', ')}`
      : '';
    return { baseText, repoNote };
  };

  return (
    <div className="github-contributions-card" ref={cardRef} style={style}>
      {/* Compact Header */}
      <div className="github-contributions-header">
        <div className="github-contributions-title-group">
          <div className="github-icon-badge" aria-hidden="true">
            <GithubIcon size={17} />
          </div>

          <div>
            <div className="github-contributions-title">
              <span>GitHub Activity</span>
              {status === 'ready' && (
                <span className="github-live-badge">
                  <span className="github-live-dot" />
                  Live
                </span>
              )}
            </div>

            <div className="github-contributions-subtitle" aria-live="polite">
              {status === 'loading' ? (
                <span>Loading GitHub activity…</span>
              ) : status === 'error' ? (
                <span>Unable to load GitHub activity</span>
              ) : hoveredCell ? (
                <span>
                  <strong>{renderCellSummary(hoveredCell).baseText}</strong> on{' '}
                  {hoveredCell.formattedDate}
                  {hoveredCell.createdRepos?.length ? (
                    <span className="github-subtitle-repo">
                      {' '}
                      · New repo: {hoveredCell.createdRepos.join(', ')}
                    </span>
                  ) : null}
                </span>
              ) : (
                <span>
                  <strong>{totalCommits.toLocaleString()} contributions</strong> {rangeSummary}
                </span>
              )}
            </div>
          </div>
        </div>

        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="github-profile-link"
          title={`View @${username} on GitHub`}
          onMouseEnter={() => sound.playHover()}
          onClick={() => sound.playClick()}
        >
          <GithubIcon size={13} />
          <span>@{username}</span>
          <ExternalLinkIcon size={12} style={{ opacity: 0.65 }} />
        </a>
      </div>

      {/* State 1: Loading Skeleton */}
      {status === 'loading' && (
        <div className="github-state-loading" role="status" aria-busy="true">
          <div className="github-skeleton-grid" aria-hidden="true" />
        </div>
      )}

      {/* State 2: Clean Error / Unavailable Fallback (Zero fabricated fallback data) */}
      {status === 'error' && (
        <div className="github-state-error" role="alert">
          <p className="github-error-text">
            GitHub contribution data is temporarily unavailable.
          </p>
          <button
            type="button"
            className="github-retry-btn"
            onClick={() => {
              sound.playClick();
              setStatus('loading');
              setReloadTick((tick) => tick + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* State 3: Circular Contribution Calendar */}
      {status === 'ready' && weeks.length > 0 && (
        <>
          <div
            className="github-calendar-container"
            ref={containerRef}
            onScroll={clearCellTooltip}
          >
            <svg
              className="github-calendar-svg"
              viewBox={`0 0 ${totalWidth} ${totalHeight}`}
              style={{
                '--gh-svg-max-width': svgMaxWidth,
                '--gh-svg-min-width': svgMinWidth
              }}
              role="img"
              aria-label={`GitHub contributions for @${username}: ${totalCommits} contributions ${rangeSummary}`}
            >
              <g className="github-month-labels">
                {monthLabels.map(({ label, weekIndex, monthKey }) => (
                  <text
                    key={`${monthKey}-${weekIndex}`}
                    x={weekIndex * CELL_STEP}
                    y={10}
                    className="github-month-text"
                  >
                    {label}
                  </text>
                ))}
              </g>

              <g className="github-cells">
                {weeks.map((week, wIdx) =>
                  week.map((day, dIdx) => {
                    if (!day || !day.inRange) return null;

                    const cx = wIdx * CELL_STEP + CELL_SIZE / 2;
                    const cy = MONTH_ROW_HEIGHT + dIdx * CELL_STEP + CELL_SIZE / 2;
                    const hasRepoCreated = day.createdRepos?.length > 0;
                    const { baseText, repoNote } = renderCellSummary(day);
                    const cellAria = `${baseText} on ${formatContributionDate(day.date)}${repoNote}`;
                    const isSelected = hoveredCell?.date === day.date;

                    return (
                      <g
                        key={day.date}
                        className={`github-day-group ${isSelected ? 'is-active' : ''}`}
                        tabIndex={0}
                        role="button"
                        aria-label={cellAria}
                        data-date={day.date}
                        data-count={day.count}
                        data-level={day.level}
                        onMouseEnter={(e) => showCellTooltip(e.currentTarget, day)}
                        onMouseLeave={clearCellTooltip}
                        onFocus={(e) => showCellTooltip(e.currentTarget, day)}
                        onBlur={clearCellTooltip}
                        onClick={(e) => {
                          if (isSelected) {
                            clearCellTooltip();
                          } else {
                            showCellTooltip(e.currentTarget, day);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (isSelected) clearCellTooltip();
                            else showCellTooltip(e.currentTarget, day);
                          }
                        }}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={CELL_RADIUS}
                          className={`github-day-circle is-level-${day.level} ${hasRepoCreated ? 'is-repo-event' : ''}`}
                        />

                        {hasRepoCreated ? (
                          <text
                            x={cx}
                            y={cy + 0.4}
                            className="github-day-event-icon"
                            textAnchor="middle"
                            dominantBaseline="central"
                            aria-hidden="true"
                          >
                            💥
                          </text>
                        ) : day.count > 0 ? (
                          <text
                            x={cx}
                            y={cy + 0.3}
                            className={`github-day-count is-level-${day.level}`}
                            textAnchor="middle"
                            dominantBaseline="central"
                            aria-hidden="true"
                          >
                            {day.count > 99 ? '99+' : day.count}
                          </text>
                        ) : null}
                      </g>
                    );
                  })
                )}
              </g>
            </svg>
          </div>

          {/* Centered Bottom Legend matching Reference Screenshot */}
          <div className="github-legend-bar" aria-label="Contribution intensity legend">
            <div className="github-legend-scale">
              <span className="github-legend-label">Less</span>
              <span className="github-legend-dots" aria-hidden="true">
                {LEVELS.map((lvl) => (
                  <span key={lvl} className={`github-legend-dot is-level-${lvl}`} />
                ))}
              </span>
              <span className="github-legend-label">More</span>
            </div>

            {hasRepoEvents && (
              <div className="github-legend-event">
                <span aria-hidden="true">💥</span>
                <span>New repo</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Viewport-Safe Interactive Tooltip */}
      {hoveredCell && (
        <div
          ref={tooltipRef}
          className="github-heatmap-tooltip"
          style={{
            left: tooltipPos ? `${tooltipPos.left}px` : `${hoveredCell.cellCenterX}px`,
            top: tooltipPos ? `${tooltipPos.top}px` : `${hoveredCell.cellTopY - 8}px`,
            opacity: tooltipPos ? 1 : 0,
            visibility: tooltipPos ? 'visible' : 'hidden'
          }}
        >
          <div className="github-heatmap-tooltip-bubble">
            <strong>{renderCellSummary(hoveredCell).baseText}</strong> on{' '}
            {hoveredCell.formattedDate}
            {hoveredCell.createdRepos?.length ? (
              <span className="github-tooltip-repo">
                {' '}
                · 💥 New repo: {hoveredCell.createdRepos.join(', ')}
              </span>
            ) : null}
          </div>
          <div
            className="github-heatmap-tooltip-arrow"
            style={{
              transform: tooltipPos ? `translateX(${tooltipPos.arrowOffset}px)` : 'none'
            }}
          />
        </div>
      )}
    </div>
  );
}
