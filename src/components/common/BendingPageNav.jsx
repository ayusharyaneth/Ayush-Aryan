import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useMotionValue, useTransform, useReducedMotion } from 'motion/react';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll, getHeaderOffset } from '../../utils/smoothScroll';
import './BendingPageNav.css';

const DEFAULT_HOME_SECTIONS = [
  { id: 'top', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' }
];

const DESKTOP_MEDIA_QUERY = '(min-width: 1200px)';

// Balanced rail & label alignment geometry (button centers match cy = RAIL_PAD + index * ITEM_STEP)
const ITEM_STEP = 30;
const RAIL_PAD = 18;
const SVG_WIDTH = 10;
const BASE_X = 7.2;
const MAX_BEND_X = -4.2; // Subtle 4.2px leftward bow toward the active label
const BEND_HALF_SPAN = 11; // 22px active arc framed cleanly inside the 30px row
const SHOULDER_TANGENT = BEND_HALF_SPAN * 0.34;
const APEX_TANGENT = BEND_HALF_SPAN * 0.36;
const RAIL_START_Y = 3;
const BOUNDARY_HYSTERESIS_PX = 10;

function getSectionY(sections, sectionId) {
  const index = Math.max(
    0,
    sections.findIndex((section) => section.id === sectionId)
  );
  return RAIL_PAD + index * ITEM_STEP;
}

function buildFullRailPath([cy, bendFactor, railEndY]) {
  const y0 = cy - BEND_HALF_SPAN;
  const y1 = cy + BEND_HALF_SPAN;
  const peakX = BASE_X + MAX_BEND_X * bendFactor;

  return (
    `M ${BASE_X} ${RAIL_START_Y} ` +
    `L ${BASE_X} ${y0.toFixed(2)} ` +
    `C ${BASE_X} ${(y0 + SHOULDER_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${(cy - APEX_TANGENT).toFixed(2)}, ${peakX.toFixed(2)} ${cy.toFixed(2)} ` +
    `C ${peakX.toFixed(2)} ${(cy + APEX_TANGENT).toFixed(2)}, ${BASE_X} ${(y1 - SHOULDER_TANGENT).toFixed(2)}, ${BASE_X} ${y1.toFixed(2)} ` +
    `L ${BASE_X} ${railEndY}`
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

function detectActiveSection(sections, currentActiveId, { useHysteresis = false } = {}) {
  const fallbackId = sections[0]?.id || 'top';
  if (typeof window === 'undefined' || typeof document === 'undefined' || !sections.length) {
    return fallbackId;
  }

  const scrollY = window.scrollY || window.pageYOffset || 0;
  const winHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  const docHeight = document.documentElement.scrollHeight || 0;

  if (scrollY <= 40) {
    return fallbackId;
  }

  const lastSection = sections[sections.length - 1];
  if (docHeight > 0 && scrollY + winHeight >= docHeight - 16 && lastSection) {
    const lastEl = document.getElementById(lastSection.id);
    if (lastEl && lastEl.getBoundingClientRect().top <= winHeight * 0.78) {
      return lastSection.id;
    }
  }

  const headerOffset = getHeaderOffset();
  const focalY = headerOffset + Math.min(200, Math.round(winHeight * 0.24));

  // Walk sections bottom-to-top to find the deepest visible section occupying the reading anchor
  let candidateId = null;
  for (let i = sections.length - 1; i >= 0; i--) {
    const section = sections[i];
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
    for (const section of sections) {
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

  if (!candidateId) return currentActiveId || fallbackId;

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

export default function BendingPageNav({
  sections = DEFAULT_HOME_SECTIONS,
  ariaLabel = 'Page sections'
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [activeId, setActiveId] = useState(() => {
    const fallback = sections[0]?.id || 'top';
    if (typeof window === 'undefined' || !window.matchMedia) return fallback;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      ? detectActiveSection(sections, fallback, { useHysteresis: false })
      : fallback;
  });

  const resolvedActiveId = sections.some((s) => s.id === activeId)
    ? activeId
    : sections[0]?.id || '';

  const svgHeight = RAIL_PAD * 2 + Math.max(0, sections.length - 1) * ITEM_STEP;
  const railEndY = svgHeight - 3;

  const activeIdRef = useRef(resolvedActiveId);
  const sectionsRef = useRef(sections);
  const hasMountedRef = useRef(false);
  const isClickScrollingRef = useRef(false);
  const clickLockTimerRef = useRef(null);
  const clickSeqRef = useRef(0);

  const initialY = getSectionY(sections, resolvedActiveId);
  const cy = useMotionValue(initialY);
  const bend = useMotionValue(1);
  const railEndYMV = useMotionValue(railEndY);
  const targetYRef = useRef(initialY);
  const yAnimRef = useRef(null);
  const bendAnimRef = useRef(null);
  const bendPhaseRef = useRef('rest');

  const fullRailPath = useTransform([cy, bend, railEndYMV], buildFullRailPath);
  const activeBendPath = useTransform([cy, bend], buildActiveBendPath);

  useEffect(() => {
    activeIdRef.current = resolvedActiveId;
  }, [resolvedActiveId]);

  useEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);

  useEffect(() => {
    return () => {
      yAnimRef.current?.stop();
      bendAnimRef.current?.stop();
    };
  }, []);

  const targetY = getSectionY(sections, resolvedActiveId);

  // Two-phase flatten-slide-bloom choreography matching reference video
  useLayoutEffect(() => {
    railEndYMV.set(railEndY);

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      targetYRef.current = targetY;
      cy.jump(targetY);
      bend.jump(1);
      bendPhaseRef.current = 'rest';
      return;
    }

    if (shouldReduceMotion) {
      yAnimRef.current?.stop();
      bendAnimRef.current?.stop();
      targetYRef.current = targetY;
      cy.jump(targetY);
      bend.jump(1);
      bendPhaseRef.current = 'rest';
      return;
    }

    targetYRef.current = targetY;
    const travelDist = Math.abs(targetY - cy.get());

    const startBloom = () => {
      if (bendPhaseRef.current === 'blooming' || bendPhaseRef.current === 'rest') return;
      bendPhaseRef.current = 'blooming';
      bendAnimRef.current?.stop();
      bendAnimRef.current = animate(bend, 1, {
        type: 'spring',
        stiffness: 280,
        damping: 24,
        mass: 0.55,
        onComplete: () => {
          if (bendPhaseRef.current === 'blooming') {
            bendPhaseRef.current = 'rest';
          }
        }
      });
    };

    if (travelDist < 0.5) {
      if (bendPhaseRef.current !== 'rest' && bend.get() < 0.99) {
        startBloom();
      }
      return;
    }

    if (bendPhaseRef.current !== 'flattening') {
      bendPhaseRef.current = 'flattening';
      bendAnimRef.current?.stop();
      bendAnimRef.current = animate(bend, 0, {
        duration: 0.095,
        ease: [0.4, 0, 0.2, 1]
      });
    }

    const bloomThreshold = Math.min(5, Math.max(2.5, travelDist * 0.22));
    yAnimRef.current = animate(cy, targetY, {
      type: 'spring',
      stiffness: 230,
      damping: 28,
      mass: 0.72,
      onUpdate: (latestY) => {
        if (
          bendPhaseRef.current === 'flattening' &&
          Math.abs(targetYRef.current - latestY) <= bloomThreshold
        ) {
          startBloom();
        }
      },
      onComplete: () => {
        if (Math.abs(targetYRef.current - cy.get()) <= 0.5) {
          startBloom();
        }
      }
    });
  }, [targetY, railEndY, shouldReduceMotion, cy, bend, railEndYMV]);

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
    if (!isDesktop || typeof window === 'undefined' || sections.length < 2) return;

    const sectionElements = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!sectionElements.length) return;

    let rafId = null;

    const syncActiveSection = (useHysteresis = true) => {
      if (isClickScrollingRef.current) return;
      const nextId = detectActiveSection(sectionsRef.current, activeIdRef.current, { useHysteresis });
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
  }, [isDesktop, sections]);

  const handleSelectSection = useCallback((sectionId) => {
    sound.playClick();
    setActiveId(sectionId);
    isClickScrollingRef.current = true;
    const seq = ++clickSeqRef.current;

    const firstId = sectionsRef.current[0]?.id;
    const isTopSection = sectionId === 'top' || sectionId === firstId;
    const scrollTarget = isTopSection ? 'top' : sectionId;

    if (window.history && window.history.replaceState) {
      const nextUrl = isTopSection ? window.location.pathname : `#${sectionId}`;
      window.history.replaceState(null, '', nextUrl);
    }

    if (clickLockTimerRef.current) {
      clearTimeout(clickLockTimerRef.current);
    }
    clickLockTimerRef.current = setTimeout(() => {
      if (clickSeqRef.current !== seq) return;
      isClickScrollingRef.current = false;
      clickLockTimerRef.current = null;
      const settledId = detectActiveSection(sectionsRef.current, sectionId, { useHysteresis: false });
      setActiveId((prev) => (prev === settledId ? prev : settledId));
    }, 1250);

    smoothScrollTo(scrollTarget, {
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

  if (!isDesktop || sections.length < 2) return null;

  const navContent = (
    <nav className="bending-page-nav" aria-label={ariaLabel}>
      <div className="bending-page-nav-inner">
        <ul className="bending-page-nav-list">
          {sections.map((section) => {
            const isActive = resolvedActiveId === section.id;
            return (
              <li key={section.id} className="bending-page-nav-item">
                <button
                  type="button"
                  className={`bending-page-nav-link ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'location' : undefined}
                  title={section.label}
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
          height={svgHeight}
          viewBox={`0 0 ${SVG_WIDTH} ${svgHeight}`}
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            className="bending-rail-base"
            d={fullRailPath}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <motion.path
            className="bending-rail-active"
            d={activeBendPath}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </nav>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(navContent, document.body)
    : navContent;
}
