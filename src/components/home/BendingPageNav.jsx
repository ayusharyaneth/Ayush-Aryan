import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  useReducedMotion
} from 'motion/react';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll } from '../../utils/smoothScroll';
import './BendingPageNav.css';

const HOME_SECTIONS = [
  { id: 'top', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' }
];

const DESKTOP_MEDIA_QUERY = '(min-width: 1200px)';

// Compact rail & button alignment geometry (button centers match cy = RAIL_PAD + index * ITEM_STEP)
const ITEM_STEP = 32;
const RAIL_PAD = 20;
const SVG_WIDTH = 16;
const SVG_HEIGHT = RAIL_PAD * 2 + (HOME_SECTIONS.length - 1) * ITEM_STEP; // 136px
const BASE_X = 11;
const MAX_BEND_X = -4.5; // Subtle 4.5px leftward bow toward the active label
const BEND_HALF_SPAN = 12; // Tight 24px arc matching the reference curve height
const BEZIER_TANGENT = BEND_HALF_SPAN * 0.56;
const RAIL_START_Y = 4;
const RAIL_END_Y = SVG_HEIGHT - 4;

function buildFullRailPath([cy, bendFactor]) {
  const y0 = cy - BEND_HALF_SPAN;
  const y1 = cy + BEND_HALF_SPAN;
  const peakX = BASE_X + MAX_BEND_X * bendFactor;
  const c = BEZIER_TANGENT;

  return (
    `M ${BASE_X} ${RAIL_START_Y} ` +
    `L ${BASE_X} ${y0.toFixed(2)} ` +
    `C ${BASE_X} ${(y0 + c).toFixed(2)}, ${peakX.toFixed(2)} ${(cy - c).toFixed(2)}, ${peakX.toFixed(2)} ${cy.toFixed(2)} ` +
    `C ${peakX.toFixed(2)} ${(cy + c).toFixed(2)}, ${BASE_X} ${(y1 - c).toFixed(2)}, ${BASE_X} ${y1.toFixed(2)} ` +
    `L ${BASE_X} ${RAIL_END_Y}`
  );
}

function buildActiveBendPath([cy, bendFactor]) {
  const y0 = cy - BEND_HALF_SPAN;
  const y1 = cy + BEND_HALF_SPAN;
  const peakX = BASE_X + MAX_BEND_X * bendFactor;
  const c = BEZIER_TANGENT;

  return (
    `M ${BASE_X} ${y0.toFixed(2)} ` +
    `C ${BASE_X} ${(y0 + c).toFixed(2)}, ${peakX.toFixed(2)} ${(cy - c).toFixed(2)}, ${peakX.toFixed(2)} ${cy.toFixed(2)} ` +
    `C ${peakX.toFixed(2)} ${(cy + c).toFixed(2)}, ${BASE_X} ${(y1 - c).toFixed(2)}, ${BASE_X} ${y1.toFixed(2)}`
  );
}

export default function BendingPageNav() {
  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
  });
  const [activeId, setActiveId] = useState('top');

  const isClickScrollingRef = useRef(false);
  const clickLockTimerRef = useRef(null);
  const clickSeqRef = useRef(0);

  const activeIndex = Math.max(
    0,
    HOME_SECTIONS.findIndex((section) => section.id === activeId)
  );
  const targetY = RAIL_PAD + activeIndex * ITEM_STEP;

  // Vertical position spring + velocity-driven flattening while traveling between items
  const rawY = useMotionValue(targetY);
  const smoothY = useSpring(rawY, {
    stiffness: 260,
    damping: 29,
    mass: 0.72
  });
  const activeY = shouldReduceMotion ? rawY : smoothY;

  const yVelocity = useVelocity(smoothY);
  const rawBendFactor = useTransform(
    yVelocity,
    [-320, -25, 0, 25, 320],
    [0.05, 1, 1, 1, 0.05]
  );
  const smoothBendFactor = useSpring(rawBendFactor, {
    stiffness: 340,
    damping: 28,
    mass: 0.5
  });
  const staticBendFactor = useMotionValue(1);
  const activeBendFactor = shouldReduceMotion ? staticBendFactor : smoothBendFactor;

  const fullRailPath = useTransform([activeY, activeBendFactor], buildFullRailPath);
  const activeBendPath = useTransform([activeY, activeBendFactor], buildActiveBendPath);

  useEffect(() => {
    rawY.set(targetY);
  }, [targetY, rawY]);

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

  // Active section detection via IntersectionObserver + top/bottom boundary guards
  useEffect(() => {
    if (!isDesktop || typeof window === 'undefined') return;

    const sectionElements = HOME_SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!sectionElements.length) return;

    const visibleMap = new Map();
    let rafId = null;

    const resolveActiveSection = () => {
      if (isClickScrollingRef.current) return;

      const scrollY = window.scrollY || window.pageYOffset || 0;
      const winHeight = window.innerHeight || document.documentElement.clientHeight || 0;
      const docHeight = document.documentElement.scrollHeight || 0;

      if (scrollY <= 40) {
        setActiveId('top');
        return;
      }

      if (docHeight > 0 && scrollY + winHeight >= docHeight - 50) {
        setActiveId('contact');
        return;
      }

      let bestId = null;
      let bestOverlapHeight = 0;

      for (const section of HOME_SECTIONS) {
        const entry = visibleMap.get(section.id);
        if (entry && entry.isIntersecting && entry.intersectionHeight >= bestOverlapHeight) {
          bestOverlapHeight = entry.intersectionHeight;
          bestId = section.id;
        }
      }

      if (bestId) {
        setActiveId(bestId);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleMap.set(entry.target.id, {
            isIntersecting: entry.isIntersecting,
            intersectionHeight: entry.intersectionRect.height
          });
        }
        resolveActiveSection();
      },
      {
        rootMargin: '-15% 0px -35% 0px',
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
      }
    );

    for (const el of sectionElements) {
      observer.observe(el);
    }

    const handleScrollBoundary = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        resolveActiveSection();
      });
    };

    const handleUserInterrupt = () => {
      if (isClickScrollingRef.current) {
        clickSeqRef.current += 1;
        cancelSmoothScroll();
        isClickScrollingRef.current = false;
        if (clickLockTimerRef.current) {
          clearTimeout(clickLockTimerRef.current);
          clickLockTimerRef.current = null;
        }
        handleScrollBoundary();
      }
    };

    window.addEventListener('scroll', handleScrollBoundary, { passive: true });
    window.addEventListener('wheel', handleUserInterrupt, { passive: true });

    resolveActiveSection();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollBoundary);
      window.removeEventListener('wheel', handleUserInterrupt);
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
