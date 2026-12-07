import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ChevronUp,
  ArrowUpRight,
  Search
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { portfolioData } from '../../data/portfolioData';
import { legalDocuments } from '../../data/legalData';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll } from '../../utils/smoothScroll';
import ThemeToggleButton from '../common/ThemeToggleButton';
import './MobileBottomNav.css';

const MOBILE_MEDIA_QUERY = '(max-width: 720px)';
const MOBILE_TOP_CLEARANCE = 64; // Account for floating mobile top bar + margin
const BOUNDARY_HYSTERESIS_PX = 14;
const PROGRESS_RADIUS = 11;
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;

const NAV_ITEMS = [
  { id: 'top', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'support', label: 'Support' }
];

const HOME_SECTIONS = [
  { id: 'top', label: 'Home' },
  { id: 'activity', label: 'Activity' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' }
];

const ABOUT_SECTIONS = [
  { id: 'about-overview', label: 'About' },
  { id: 'about-story', label: 'Story' },
  { id: 'about-beyond-academics', label: 'Beyond Academics' },
  { id: 'about-approach', label: 'Approach' },
  { id: 'about-current-focus', label: 'Current Focus' },
  { id: 'about-connect', label: 'Connect' }
];

const SUPPORT_SECTIONS = [
  { id: 'support-overview', label: 'Support' },
  { id: 'support-quick', label: 'Quick Support' },
  { id: 'support-crypto', label: 'Crypto' },
  { id: 'support-why', label: 'Why It Helps' }
];

const LEGAL_OVERVIEW_LABELS = {
  privacy: 'Privacy',
  terms: 'Terms',
  cookies: 'Cookies'
};

function getSectionsForView(view) {
  if (view === 'about') return ABOUT_SECTIONS;
  if (view === 'support') return SUPPORT_SECTIONS;
  if (view === 'skills') {
    const groups = portfolioData?.skills?.groups || [];
    return [
      { id: 'skills-overview', label: 'Skills' },
      ...groups.map((group) => ({
        id: `skills-${group.id}`,
        label: group.navLabel || group.label
      })),
      { id: 'skills-evidence', label: 'In Practice' }
    ];
  }

  const legalDoc = legalDocuments?.[view];
  if (legalDoc) {
    return [
      {
        id: `legal-${legalDoc.id}-overview`,
        label: LEGAL_OVERVIEW_LABELS[view] || legalDoc.title || 'Overview'
      },
      ...(legalDoc.sections || []).map((section) => ({
        id: `legal-${legalDoc.id}-${section.num}`,
        label: section.navLabel || section.heading
      }))
    ];
  }

  return HOME_SECTIONS;
}

function detectMobileActiveSection(sections, currentActiveId, { useHysteresis = false } = {}) {
  const fallbackId = sections[0]?.id || 'top';
  if (typeof window === 'undefined' || typeof document === 'undefined' || !sections.length) {
    return fallbackId;
  }

  const mountedSections = sections.filter((section) => document.getElementById(section.id));
  if (!mountedSections.length) return fallbackId;

  const scrollY = window.scrollY || window.pageYOffset || 0;
  const winHeight = window.innerHeight || document.documentElement.clientHeight || 0;
  const docHeight = document.documentElement.scrollHeight || 0;

  if (scrollY <= 48) {
    return mountedSections[0].id;
  }

  const lastSection = mountedSections[mountedSections.length - 1];
  if (docHeight > 0 && scrollY + winHeight >= docHeight - 24 && lastSection) {
    const lastEl = document.getElementById(lastSection.id);
    if (lastEl && lastEl.getBoundingClientRect().top <= winHeight * 0.85) {
      return lastSection.id;
    }
  }

  const focalY = MOBILE_TOP_CLEARANCE + Math.min(180, Math.round(winHeight * 0.24));
  let candidateId = null;

  for (let i = mountedSections.length - 1; i >= 0; i--) {
    const section = mountedSections[i];
    const el = document.getElementById(section.id);
    if (!el) continue;

    const rect = el.getBoundingClientRect();
    if (rect.top <= focalY && rect.bottom > MOBILE_TOP_CLEARANCE + 8) {
      candidateId = section.id;
      break;
    }
  }

  if (!candidateId) {
    let minDistance = Infinity;
    for (const section of mountedSections) {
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

  if (!candidateId) return currentActiveId || mountedSections[0].id;

  if (useHysteresis && candidateId !== currentActiveId) {
    const currentEl = document.getElementById(currentActiveId);
    const candidateEl = document.getElementById(candidateId);
    if (currentEl && candidateEl) {
      const currentRect = currentEl.getBoundingClientRect();
      const candidateRect = candidateEl.getBoundingClientRect();
      const nearBoundary = Math.abs(candidateRect.top - focalY) < BOUNDARY_HYSTERESIS_PX;
      const currentStillVisible =
        currentRect.bottom > MOBILE_TOP_CLEARANCE + 24 && currentRect.top < focalY;
      if (nearBoundary && currentStillVisible) {
        return currentActiveId;
      }
    }
  }

  return candidateId;
}

export default function MobileBottomNav({
  isCopiedActive = false,
  currentView = 'home',
  onNavigate,
  onOpenCommand,
  theme = 'dark',
  setTheme
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  });
  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('top');

  const isClickScrollingRef = useRef(false);
  const scrollEndTimerRef = useRef(null);
  const clickSeqRef = useRef(0);
  const menuContainerRef = useRef(null);
  const progressBarRef = useRef(null);

  const viewSections = useMemo(() => getSectionsForView(currentView), [currentView]);
  const firstSectionId = viewSections[0]?.id || 'top';

  // Ensure activeSection always belongs to the active view cleanly without stale labels on route swap
  const resolvedActiveSection = viewSections.some((section) => section.id === activeSection)
    ? activeSection
    : firstSectionId;

  const activeSectionRef = useRef(resolvedActiveSection);
  const sectionsRef = useRef(viewSections);

  useEffect(() => {
    activeSectionRef.current = resolvedActiveSection;
  }, [resolvedActiveSection]);

  useEffect(() => {
    sectionsRef.current = viewSections;
  }, [viewSections]);

  // Menu active page strictly reflects route state rather than scroll spy section
  const activePageId = currentView === 'home' ? 'top' : currentView;
  const activeItem =
    viewSections.find((item) => item.id === resolvedActiveSection) || viewSections[0] || NAV_ITEMS[0];
  const isAtTop = resolvedActiveSection === firstSectionId;
  const isMenuOpen = isMobile && isOpen && !isCopiedActive;

  // Keep mobile-only observers and DOM strictly inactive on desktop viewports
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const updateMatch = () => {
      setIsMobile(mql.matches);
      if (!mql.matches) {
        setIsOpen(false);
      }
    };
    updateMatch();

    if (mql.addEventListener) {
      mql.addEventListener('change', updateMatch);
      return () => mql.removeEventListener('change', updateMatch);
    }
    mql.addListener(updateMatch);
    return () => mql.removeListener(updateMatch);
  }, []);

  // Scroll-aware active section tracking (IntersectionObserver + rAF progress sync)
  useEffect(() => {
    if (!isMobile || typeof window === 'undefined') return;

    let rafId = null;

    const updateProgressRing = () => {
      if (!progressBarRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const windowHeight = window.innerHeight || 0;
      const docHeight = document.documentElement.scrollHeight || 0;
      const maxScroll = Math.max(1, docHeight - windowHeight);
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBarRef.current.style.strokeDashoffset = String(
        PROGRESS_CIRCUMFERENCE - progress * PROGRESS_CIRCUMFERENCE
      );
    };

    const syncMobileState = (useHysteresis = true) => {
      updateProgressRing();
      if (isClickScrollingRef.current) return;

      const nextId = detectMobileActiveSection(
        sectionsRef.current,
        activeSectionRef.current,
        { useHysteresis }
      );
      if (nextId !== activeSectionRef.current) {
        setActiveSection(nextId);
      }
    };

    const scheduleSync = (useHysteresis = true) => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        syncMobileState(useHysteresis);
      });
    };

    let io = null;
    const observeMountedSections = () => {
      io?.disconnect();
      const elements = sectionsRef.current
        .map((section) => document.getElementById(section.id))
        .filter(Boolean);
      if (!elements.length) return;

      io = new IntersectionObserver(
        () => {
          scheduleSync(true);
        },
        {
          rootMargin: `-${MOBILE_TOP_CLEARANCE}px 0px -30% 0px`,
          threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
        }
      );

      for (const el of elements) {
        io.observe(el);
      }
    };

    observeMountedSections();

    const mainEl = document.querySelector('main');
    const mutationObserver =
      mainEl && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            observeMountedSections();
            scheduleSync(false);
          })
        : null;

    if (mutationObserver && mainEl) {
      mutationObserver.observe(mainEl, { childList: true, subtree: true });
    }

    const handleScroll = () => scheduleSync(true);
    const handleResize = () => scheduleSync(false);
    const handleRouteSync = () => {
      setIsOpen(false);
      isClickScrollingRef.current = false;
      scheduleSync(false);
    };

    const handleUserInterrupt = () => {
      if (isClickScrollingRef.current) {
        clickSeqRef.current += 1;
        cancelSmoothScroll();
        isClickScrollingRef.current = false;
        if (scrollEndTimerRef.current) {
          clearTimeout(scrollEndTimerRef.current);
          scrollEndTimerRef.current = null;
        }
        scheduleSync(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('hashchange', handleRouteSync, { passive: true });
    window.addEventListener('popstate', handleRouteSync, { passive: true });
    window.addEventListener('touchmove', handleUserInterrupt, { passive: true });
    window.addEventListener('wheel', handleUserInterrupt, { passive: true });

    // Sync immediately after mount/view swap and once fonts/layout settle
    scheduleSync(false);
    const settleTimer = setTimeout(() => scheduleSync(false), 180);

    const timerRef = scrollEndTimerRef;
    return () => {
      io?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('hashchange', handleRouteSync);
      window.removeEventListener('popstate', handleRouteSync);
      window.removeEventListener('touchmove', handleUserInterrupt);
      window.removeEventListener('wheel', handleUserInterrupt);
      clearTimeout(settleTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isMobile, currentView]);

  // Dismiss menu on outside tap or Escape
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleOutsideClick = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // Navigation menu selection handler
  const handleSelectSection = useCallback((targetId) => {
    sound.playClick();
    setIsOpen(false);

    if (targetId === 'support' || targetId === 'about' || targetId === 'skills') {
      isClickScrollingRef.current = false;
      if (scrollEndTimerRef.current) {
        clearTimeout(scrollEndTimerRef.current);
        scrollEndTimerRef.current = null;
      }
      onNavigate?.(targetId);
      return;
    }

    if (targetId === 'top' || targetId === 'home') {
      if (currentView !== 'home') {
        isClickScrollingRef.current = false;
        onNavigate?.('home');
        return;
      }
      setActiveSection('top');
      isClickScrollingRef.current = true;
      const seq = ++clickSeqRef.current;
      smoothScrollTo('top', {
        onComplete: () => {
          if (clickSeqRef.current !== seq) return;
          isClickScrollingRef.current = false;
          setActiveSection('top');
        },
        onInterrupt: () => {
          isClickScrollingRef.current = false;
        }
      });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return;
    }

    if (currentView !== 'home') {
      setActiveSection(targetId);
      isClickScrollingRef.current = true;
      clearTimeout(scrollEndTimerRef.current);
      scrollEndTimerRef.current = setTimeout(() => {
        isClickScrollingRef.current = false;
      }, 1400);

      onNavigate?.('home', targetId);
      return;
    }

    setActiveSection(targetId);
    isClickScrollingRef.current = true;
    const seq = ++clickSeqRef.current;

    smoothScrollTo(targetId, {
      onComplete: () => {
        if (clickSeqRef.current !== seq) return;
        isClickScrollingRef.current = false;
        setActiveSection(targetId);
      },
      onInterrupt: () => {
        isClickScrollingRef.current = false;
      }
    });

    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', `#${targetId}`);
    }
  }, [currentView, onNavigate]);

  // Scroll to top button handler (scrolls to top of active route cleanly)
  const handleScrollToTop = useCallback(() => {
    sound.playClick();
    setIsOpen(false);
    isClickScrollingRef.current = true;
    const seq = ++clickSeqRef.current;
    setActiveSection(firstSectionId);

    smoothScrollTo('top', {
      onComplete: () => {
        if (clickSeqRef.current !== seq) return;
        isClickScrollingRef.current = false;
        setActiveSection(firstSectionId);
      },
      onInterrupt: () => {
        isClickScrollingRef.current = false;
      }
    });

    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [firstSectionId]);

  // Toggle expandable menu
  const handleToggleMenu = useCallback(() => {
    sound.playClick();
    setIsOpen((prev) => !prev);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme?.((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  const handleOpenSearch = useCallback(() => {
    sound.playClick();
    setIsOpen(false);
    onOpenCommand?.();
  }, [onOpenCommand]);

  if (!isMobile) return null;

  return (
    <>
      {/* Backdrop overlay when menu is open */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            key="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mobile-nav-backdrop"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Floating Bottom Dock Container */}
      <nav
        className="mobile-bottom-nav-root"
        aria-label="Mobile Bottom Navigation"
        ref={menuContainerRef}
      >
        {/* Expandable Menu Panel (Centered directly above pill) */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              id="mobile-nav-panel"
              key="mobile-nav-panel"
              initial={{ opacity: 0, x: '-50%', y: 16, scale: 0.88, filter: 'blur(10px)' }}
              animate={{ opacity: 1, x: '-50%', y: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: '-50%', y: 16, scale: 0.88, filter: 'blur(10px)' }}
              transition={{ type: 'spring', stiffness: 450, damping: 26, mass: 0.9 }}
              style={{ left: '50%', transformOrigin: 'bottom center' }}
              className="mobile-nav-menu-panel"
              role="menu"
            >
              <div className="mobile-nav-menu-header">
                <span className="mobile-nav-menu-header-label">Navigation</span>
                <span className="mobile-nav-menu-header-dot" />
              </div>

              {NAV_ITEMS.map((item) => {
                const isActive = activePageId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectSection(item.id)}
                    onMouseEnter={() => sound.playHover()}
                    className={`mobile-nav-menu-item ${isActive ? 'active' : ''}`}
                    role="menuitem"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <div className="mobile-nav-menu-item-left">
                      {isActive ? (
                        <span className="mobile-nav-item-active-dot" />
                      ) : (
                        <span className="mobile-nav-item-inactive-bullet" />
                      )}
                      <span>{item.label}</span>
                    </div>

                    {item.hasArrow && (
                      <span className="mobile-nav-menu-item-badge">
                        <ArrowUpRight size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dock Navigation Row: Selector Pill | Search | Scroll-to-Top | Theme Toggle */}
        <div className="mobile-dock-row">
          <div className="mobile-nav-pill-wrapper">
            <div className="mobile-nav-pill">
              {/* Section Name & Menu Trigger */}
              <button
                type="button"
                onClick={handleToggleMenu}
                onMouseEnter={() => sound.playHover()}
                className="mobile-nav-trigger-btn"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-nav-panel"
                aria-label={`Current section: ${activeItem.label}. Tap to open navigation menu.`}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={activeItem.label}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, filter: 'blur(4px)' }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 28, mass: 0.8 }
                    }
                    className="mobile-nav-section-title"
                  >
                    {activeItem.label}
                  </motion.span>
                </AnimatePresence>

                <ChevronUp
                  size={14}
                  className={`mobile-nav-chevron ${isMenuOpen ? 'open' : ''}`}
                />
              </button>
            </div>
          </div>

          {/* Mobile Search Dock Button (between selector and scroll-to-top) */}
          <button
            type="button"
            onClick={handleOpenSearch}
            onMouseEnter={() => sound.playHover()}
            className="mobile-dock-btn mobile-search-btn"
            aria-label="Search"
            title="Search"
          >
            <Search size={15} />
          </button>

          {/* Standalone Scroll Progress / Scroll To Top Dock Button */}
          <button
            type="button"
            onClick={handleScrollToTop}
            onMouseEnter={() => sound.playHover()}
            className="mobile-dock-btn mobile-nav-progress-btn"
            aria-label="Scroll to top"
            title="Scroll to top"
          >
            <svg className="mobile-progress-svg" viewBox="0 0 32 32" aria-hidden="true">
              <circle
                cx="16"
                cy="16"
                r={PROGRESS_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="mobile-progress-track"
              />
              <circle
                ref={progressBarRef}
                cx="16"
                cy="16"
                r={PROGRESS_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="mobile-progress-bar"
                style={{
                  strokeDasharray: PROGRESS_CIRCUMFERENCE,
                  strokeDashoffset: PROGRESS_CIRCUMFERENCE
                }}
              />
            </svg>

            {/* Center Indicator Icon: Dash if at top, Chevron-up if scrolled */}
            <span className="mobile-progress-icon" aria-hidden="true">
              {isAtTop ? (
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              ) : (
                <ChevronUp size={12} strokeWidth={2.8} />
              )}
            </span>
          </button>

          <ThemeToggleButton
            theme={theme}
            onToggle={handleToggleTheme}
            className="mobile-dock-btn theme-toggle-btn mobile-theme-toggle-btn"
            iconSize={15}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          />
        </div>
      </nav>
    </>
  );
}
