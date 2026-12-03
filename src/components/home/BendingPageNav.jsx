import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'motion/react';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll, getHeaderOffset } from '../../utils/smoothScroll';
import './BendingPageNav.css';

const HOME_SECTIONS = [
  { id: 'top', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' }
];

const DESKTOP_MEDIA_QUERY = '(min-width: 1200px)';

// Compact rail & label alignment geometry (button centers match cy = RAIL_PAD + index * ITEM_STEP)
const ITEM_STEP = 32;
const RAIL_PAD = 20;
const SVG_WIDTH = 14;
const SVG_HEIGHT = RAIL_PAD * 2 + (HOME_SECTIONS.length - 1) * ITEM_STEP; // 136px
const BASE_X = 10;
const MAX_BEND_X = -4; // Subtle 4px leftward bow toward the active label
const BEND_HALF_SPAN = 11.5; // 23px active arc framed cleanly inside the 32px row
const SHOULDER_TANGENT = BEND_HALF_SPAN * 0.34;
const APEX_TANGENT = BEND_HALF_SPAN * 0.36;
const RAIL_START_Y = 4;
const RAIL_END_Y = SVG_HEIGHT - 4;
const BOUNDARY_HYSTERESIS_PX = 10;

function getSectionY(sectionId) {
  const index = Math.max(
    0,
    HOME_SECTIONS.findIndex((section) => section.id === sectionId)
  );
  return RAIL_PAD + index * ITEM_STEP;
}

function buildFullRailPath([cy, bendFactor]) {
  const y0 = cy - BEND_HALF_SPAN;
  const y1 = cy + BEND_HALF_SPAN;
  const peakX = BASE_X + MAX_BEND_X * bendFactor;

  return (
    `M ${BASE_X} ${RAIL_START_Y} ` +
    `L ${BASE_X} ${y0.toFixed(2)} ` +
    `C ${BASE_X} ${(y0 + SHOULDER_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${(cy - APEX_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${cy.toFixed(2)} ` +
    `C ${peakX.toFixed(2)} ${(cy + APEX_TANGENT).toFixed(2)}, ${BASE_X} ${(y1 - SHOULDER_TANGENT).toFixed(2)}, ${BASE_X} ${y1.toFixed(2)} ` +
    `L ${BASE_X} ${RAIL_END_Y}`
  );
}

function buildActiveBendPath([cy, bendFactor]) {
  const y0 = cy - BEND_HALF_SPAN;
  const y1 = cy + BEND_HALF_SPAN;
  const peakX = BASE_X + MAX_BEND_X * bendFactor;

  return (
    `M ${BASE_X} ${y0.toFixed(2)} ` +
    `C ${BASE_X} ${(y0 + SHOULDER_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${(cy - APEX_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${cy.toFixed(2)} ` +
    `C ${peakX.toFixed(2)} ${(cy + APEX_TANGENT).toFixed(2)}, ${BASE_X} ${(y1 - SHOULDER_TANGENT).toFixed(2)}, ${BASE_X} ${y1.toFixed(2)}`
  );
}

function detectActiveSection(currentActiveId = 'top', { useHysteresis = false } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'top';
  }

  const scrollY = window.scrollY || window.pageYOffset || 0;
  const winHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  const docHeight = document.documentElement.scrollHeight || 0;

  if (scrollY <= 40) {
    return 'top';
  }

  if (docHeight > 0 && scrollY + winHeight >= docHeight - 48) {
    return 'contact';
  }

  const headerOffset = getHeaderOffset();
  const focalY = headerOffset + Math.min(200, Math.round(winHeight * 0.24));

  // Walk sections bottom-to-top to find the deepest visible section occupying the reading anchor
  let candidateId = null;
  for (let i = HOME_SECTIONS.length - 1; i >= 0; i--) {
    const section = HOME_SECTIONS[i];
    const el = document.getElementById(section.id);
    if (!el) continue;

    const rect = el.getBoundingClientRect();
    if (rect.top <= focalY && rect.bottom > headerOffset + 12) {
      candidateId = section.id;
      break;
    }
  }

  if (!candidateId) {
    let minDistance = Infinity;
    for (const section of HOME_SECTIONS) {
      const el = document.getElementById(section.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const distance = Math.abs(rect.top - focalY);
      if (distance < minDistance) {
        minDistance = distance;
        candidateId = section.id;
      }
    }
  }

  if (!candidateId) return currentActiveId;

  // Hysteresis prevents rapid toggling when paused right on a section boundary
  if (useHysteresis && candidateId !== currentActiveId) {
    const currentEl = document.getElementById(currentActiveId);
    const candidateEl = document.getElementById(candidateId);
    if (currentEl && candidateEl) {
      const currentRect = currentEl.getBoundingClientRect();
      const candidateRect = candidateEl.getBoundingClientRect();
      const nearBoundary = Math.abs(candidateRect.top - focalY) < BOUNDARY_HYSTERESIS_PX;
      const currentStillVisible = currentRect.bottom > headerOffset + 32 && currentRect.top < focalY;
      if (nearBoundary && currentStillVisible) {
        return currentActiveId;
      }
    }
  }

  return candidateId;
}

export default function BendingPageNav() {
  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [activeId, setActiveId] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return 'top';
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      ? detectActiveSection('top', { useHysteresis: false })
      : 'top';
  });

  const activeIdRef = useRef(activeId);
  const hasMountedRef = useRef(false);
  const isClickScrollingRef = useRef(false);
  const clickLockTimerRef = useRef(null);
  const clickSeqRef = useRef(0);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const targetY = getSectionY(activeId);

  // Critically-damped travel spring + flatten-then-bend arrival choreography
  const targetYMV = useMotionValue(targetY);
  const rawY = useMotionValue(targetY);
  const smoothY = useSpring(rawY, {
    stiffness: 260,
    damping: 29,
    mass: 0.72
  });
  const activeY = shouldReduceMotion ? rawY : smoothY;

  // Flatten the bend while traveling between items, then bow outward smoothly on arrival
  const desiredBend = useTransform([activeY, targetYMV], ([cy, ty]) => {
    const dist = Math.abs(ty - cy);
    if (dist >= 8) return 0;
    return 1 - dist / 8;
  });
  const smoothBend = useSpring(desiredBend, {
    stiffness: 340,
    damping: 28,
    mass: 0.5
  });
  const staticBend = useMotionValue(1);
  const activeBend = shouldReduceMotion ? staticBend : smoothBend;

  const fullRailPath = useTransform([activeY, activeBend], buildFullRailPath);
  const activeBendPath = useTransform([activeY, activeBend], buildActiveBendPath);

  useLayoutEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      targetYMV.jump(targetY);
      rawY.jump(targetY);
      smoothY.jump(targetY);
      return;
    }
    targetYMV.set(targetY);
    rawY.set(targetY);
  }, [targetY, targetYMV, rawY, smoothY]);

  // Track wide desktop viewport so observer/listeners stay inactive on mobile & tablet
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const updateMatch = () => setIsDesktop(mql.matches);
    updateMatch();

    if (mql.addEventListener) {
      mql.addEventListener('change', updateMatch);
      return () => mql.removeEventListener('change', updateMatch);
    }
    mql.addListener(updateMatch);
    return () => mql.removeListener(updateMatch);
  }, []);

  // Scroll-aware active section tracking (IntersectionObserver + rAF scroll sync)
  useEffect(() => {
    if (!isDesktop || typeof window === 'undefined') return;

    const sectionElements = HOME_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!sectionElements.length) return;

    let rafId = null;

    const syncActiveSection = (useHysteresis = true) => {
      if (isClickScrollingRef.current) return;
      const nextId = detectActiveSection(activeIdRef.current, { useHysteresis });
      if (nextId !== activeIdRef.current) {
        setActiveId(nextId);
      }
    };

    const scheduleSync = (useHysteresis = true) => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        syncActiveSection(useHysteresis);
      });
    };

    const headerOffset = getHeaderOffset();
    const observer = new IntersectionObserver(
      () => {
        scheduleSync(true);
      },
      {
        rootMargin: `-${headerOffset}px 0px -30% 0px`,
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
      }
    );

    for (const el of sectionElements) {
      observer.observe(el);
    }

    const handleScroll = () => scheduleSync(true);
    const handleHashOrResize = () => scheduleSync(false);

    const handleUserInterrupt = () => {
      if (isClickScrollingRef.current) {
        clickSeqRef.current += 1;
        cancelSmoothScroll();
        isClickScrollingRef.current = false;
        if (clickLockTimerRef.current) {
          clearTimeout(clickLockTimerRef.current);
          clickLockTimerRef.current = null;
        }
        scheduleSync(false);
      }
    };

    const handleKeyInterrupt = (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        handleUserInterrupt();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleHashOrResize, { passive: true });
    window.addEventListener('hashchange', handleHashOrResize, { passive: true });
    window.addEventListener('popstate', handleHashOrResize, { passive: true });
    window.addEventListener('wheel', handleUserInterrupt, { passive: true });
    window.addEventListener('touchmove', handleUserInterrupt, { passive: true });
    window.addEventListener('keydown', handleKeyInterrupt, { passive: true });

    // Initial sync after mount in case layout/hash shifted scroll position
    scheduleSync(false);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleHashOrResize);
      window.removeEventListener('hashchange', handleHashOrResize);
      window.removeEventListener('popstate', handleHashOrResize);
      window.removeEventListener('wheel', handleUserInterrupt);
      window.removeEventListener('touchmove', handleUserInterrupt);
      window.removeEventListener('keydown', handleKeyInterrupt);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (clickLockTimerRef.current) clearTimeout(clickLockTimerRef.current);
    };
  }, [isDesktop]);

  const handleSelectSection = useCallback((sectionId) => {
    sound.playClick();
    setActiveId(sectionId);
    isClickScrollingRef.current = true;
    const seq = ++clickSeqRef.current;

    if (clickLockTimerRef.current) {
      clearTimeout(clickLockTimerRef.current);
    }
    clickLockTimerRef.current = setTimeout(() => {
      if (clickSeqRef.current !== seq) return;
      isClickScrollingRef.current = false;
      clickLockTimerRef.current = null;
      const settledId = detectActiveSection(sectionId, { useHysteresis: false });
      setActiveId((prev) => (prev === settledId ? prev : settledId));
    }, 1250);

    smoothScrollTo(sectionId, {
      onComplete: () => {
        if (clickSeqRef.current !== seq) return;
        isClickScrollingRef.current = false;
        if (clickLockTimerRef.current) {
          clearTimeout(clickLockTimerRef.current);
          clickLockTimerRef.current = null;
        }
        setActiveId(sectionId);
      },
      onInterrupt: () => {
        if (clickSeqRef.current !== seq) return;
        isClickScrollingRef.current = false;
        if (clickLockTimerRef.current) {
          clearTimeout(clickLockTimerRef.current);
          clickLockTimerRef.current = null;
        }
      }
    });
  }, []);

  if (!isDesktop) return null;

  return (
    <nav className="bending-page-nav" aria-label="Page sections">
      <div className="bending-page-nav-inner">
        <ul className="bending-page-nav-list">
          {HOME_SECTIONS.map((section) => {
            const isActive = activeId === section.id;
            return (
              <li key={section.id} className="bending-page-nav-item">
                <button
                  type="button"
                  className={`bending-page-nav-link ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  onMouseEnter={() => sound.playHover()}
                  onClick={() => handleSelectSection(section.id)}
                >
                  {section.label}
                </button>
              </li>
            );
          })}
        </ul>

        <svg
          className="bending-page-nav-rail"
          width={SVG_WIDTH}
          height={SVG_HEIGHT}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            className="bending-rail-base"
            d={fullRailPath}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <motion.path
            className="bending-rail-active"
            d={activeBendPath}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </nav>
  );
}
