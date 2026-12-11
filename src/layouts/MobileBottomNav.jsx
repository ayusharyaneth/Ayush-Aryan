import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback, useId } from 'react';
import {
  ChevronUp,
  ArrowUpRight,
  Search
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { portfolioData } from '../data/portfolioData';
import { legalDocuments } from '../data/legalData';
import { sound } from '../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll } from '../utils/smoothScroll';
import {
  NECK_GOOEY,
  buildUpwardNeckGeometry,
  clamp,
  lerp,
  stepSpring
} from '../utils/liquidNeckPhysics';
import ThemeToggleButton from '../components/ThemeToggleButton';
import './MobileBottomNav.css';

const MOBILE_MEDIA_QUERY = '(max-width: 720px)';
const MOBILE_TOP_CLEARANCE = 64; // Account for floating mobile top bar + margin
const BOUNDARY_HYSTERESIS_PX = 14;
const PROGRESS_RADIUS = 11;
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS;
const NECK_PANEL_GAP = 12;
const NECK_STAGE_PAD = 18;

const NAV_ITEMS = [
  { id: 'top', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'curriculum-vitae', label: 'Curriculum Vitae' },
  { id: 'support', label: 'Support' }
];

const LEGAL_NAV_ITEMS = [
  { id: 'top', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'terms', label: 'Terms' },
  { id: 'cookies', label: 'Cookies' }
];

const LEGAL_VIEW_IDS = new Set(['privacy', 'terms', 'cookies']);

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

const CURRICULUM_VITAE_SECTIONS = [
  { id: 'cv-overview', label: 'Curriculum Vitae' },
  { id: 'cv-summary', label: 'Summary' },
  { id: 'cv-education', label: 'Education' },
  { id: 'cv-skills', label: 'Skills' },
  { id: 'cv-experience', label: 'Experience' },
  { id: 'cv-currently-working', label: 'Working On' },
  { id: 'cv-projects', label: 'Projects' },
  { id: 'cv-contact', label: 'Contact' }
];

const LEGAL_OVERVIEW_LABELS = {
  privacy: 'Privacy',
  terms: 'Terms',
  cookies: 'Cookies'
};

function getSectionsForView(view) {
  if (view === 'about') return ABOUT_SECTIONS;
  if (view === 'support') return SUPPORT_SECTIONS;
  if (view === 'curriculum-vitae') return CURRICULUM_VITAE_SECTIONS;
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
  const [isClosingVisual, setIsClosingVisual] = useState(false);
  const [activeSection, setActiveSection] = useState('top');

  const rawId = useId();
  const clipId = `mobile-neck-clip-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const isClickScrollingRef = useRef(false);
  const scrollEndTimerRef = useRef(null);
  const clickSeqRef = useRef(0);
  const menuContainerRef = useRef(null);
  const progressBarRef = useRef(null);
  const pillRef = useRef(null);
  const triggerBtnRef = useRef(null);
  const panelRef = useRef(null);
  const neckStageRef = useRef(null);
  const clipPathRef = useRef(null);
  const outlineSvgRef = useRef(null);
  const rimPathRef = useRef(null);
  const openedViaKeyRef = useRef(false);
  const neckStateRef = useRef({
    open: { x: 0, v: 0 },
    bridge: { x: 0, v: 0 },
    recoil: { x: 0, v: 0 },
    pushed: false,
    snapped: false,
    wasJoined: false,
    reveal: 0,
    out: 0,
    rec: [],
    recT: 0,
    rewind: null
  });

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
  const menuItems = LEGAL_VIEW_IDS.has(currentView) ? LEGAL_NAV_ITEMS : NAV_ITEMS;
  const activeItem =
    viewSections.find((item) => item.id === resolvedActiveSection) || viewSections[0] || NAV_ITEMS[0];
  const isAtTop = resolvedActiveSection === firstSectionId;
  const isMenuOpen = isMobile && isOpen && !isCopiedActive;
  const isPanelMounted = isMobile && !isCopiedActive && (isMenuOpen || (isClosingVisual && !shouldReduceMotion));

  const closeMenu = useCallback(() => {
    if (!shouldReduceMotion && isMenuOpen) {
      setIsClosingVisual(true);
    }
    setIsOpen(false);
  }, [isMenuOpen, shouldReduceMotion]);

  // Keep mobile-only observers and DOM strictly inactive on desktop viewports
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const updateMatch = () => {
      setIsMobile(mql.matches);
      if (!mql.matches) {
        setIsClosingVisual(false);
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
        closeMenu();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeMenu();
        requestAnimationFrame(() => {
          triggerBtnRef.current?.focus({ preventScroll: true });
        });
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
  }, [isMenuOpen, closeMenu]);

  // Move focus cleanly into menu if opened via keyboard
  useEffect(() => {
    if (!isMenuOpen || !openedViaKeyRef.current || !panelRef.current) return;
    openedViaKeyRef.current = false;
    const rafId = requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector('[role="menuitem"][aria-current="page"]') ||
        panelRef.current?.querySelector('[role="menuitem"]');
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(rafId);
  }, [isMenuOpen, isPanelMounted]);

  // Liquid Glass "Opening on a neck" upward spring physics & rewind engine
  useLayoutEffect(() => {
    if (!isMobile || !isPanelMounted) return;

    const pillEl = pillRef.current;
    const panelEl = panelRef.current;
    const stageEl = neckStageRef.current;
    const clipEl = clipPathRef.current;
    const outlineEl = outlineSvgRef.current;
    const rimEl = rimPathRef.current;
    const triggerEl = triggerBtnRef.current;

    if (!pillEl || !panelEl || !stageEl || !clipEl || !outlineEl || !rimEl) return;

    if (shouldReduceMotion) {
      panelEl.style.setProperty('--glass-items', '99');
      panelEl.style.setProperty('--glass-out', '1');
      panelEl.style.setProperty('--glass-gap', '0');
      panelEl.style.setProperty('--glass-fade', '0.01');
      panelEl.style.clipPath = '';
      if (triggerEl) triggerEl.style.transform = '';
      return;
    }

    const totalStaggerRows = NAV_ITEMS.length + 1; // 4 items + header
    const shownThreshold = totalStaggerRows * NECK_GOOEY.itemsGap + NECK_GOOEY.itemsFade;
    const dims = {
      pillW: pillEl.offsetWidth || 110,
      pillH: pillEl.offsetHeight || 44,
      menuW: panelEl.offsetWidth || 192,
      menuH: panelEl.offsetHeight || 204
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (pillRef.current && panelRef.current) {
              dims.pillW = pillRef.current.offsetWidth || dims.pillW;
              dims.pillH = pillRef.current.offsetHeight || dims.pillH;
              dims.menuW = panelRef.current.offsetWidth || dims.menuW;
              dims.menuH = panelRef.current.offsetHeight || dims.menuH;
            }
          })
        : null;
    ro?.observe(pillEl);
    ro?.observe(panelEl);

    const s = neckStateRef.current;
    const goal = isMenuOpen ? 1 : 0;

    if (goal === 0 && s.rewind === null && s.rec.length > 1 && s.open.x > 0.004) {
      let i = s.rec.length - 1;
      const rested = (f) =>
        f.open >= 0.995 && f.bridge <= 0.02 && f.reveal >= shownThreshold;
      while (i > 0 && rested(s.rec[i])) i -= 1;
      s.rewind = s.rec[Math.min(i + 1, s.rec.length - 1)].t;
    } else if (goal === 1 && s.rewind !== null) {
      const at = s.rewind;
      s.rec = s.rec.filter((f) => f.t <= at);
      s.recT = at;
      s.rewind = null;
      s.open.v = 0;
      s.bridge.v = 0;
      s.recoil.v = 0;
      s.pushed = s.open.x > 0.02;
    }

    const paintFrame = () => {
      const geo = buildUpwardNeckGeometry({
        pillWidth: dims.pillW,
        pillHeight: dims.pillH,
        pillRadius: 16,
        menuWidth: dims.menuW,
        menuHeight: dims.menuH,
        menuRadius: 18,
        gap: NECK_PANEL_GAP,
        pad: NECK_STAGE_PAD,
        openX: s.open.x,
        bridgeX: s.bridge.x,
        recoilX: s.recoil.x
      });

      const wStr = `${geo.boxWidth}px`;
      const hStr = `${geo.boxHeight}px`;
      if (stageEl.style.width !== wStr) stageEl.style.width = wStr;
      if (stageEl.style.height !== hStr) stageEl.style.height = hStr;
      const vb = `0 0 ${geo.boxWidth} ${geo.boxHeight}`;
      if (outlineEl.getAttribute('viewBox') !== vb) outlineEl.setAttribute('viewBox', vb);

      clipEl.setAttribute('d', geo.path);
      rimEl.setAttribute('d', geo.path);

      if (triggerEl) {
        const yPx = Math.abs(geo.trigger.offsetY) > 0.05 ? `${geo.trigger.offsetY.toFixed(2)}px` : '0px';
        triggerEl.style.transform = yPx === '0px' ? '' : `translate3d(0, ${yPx}, 0)`;
      }

      const insetTop = Math.max(0, geo.menu.top - geo.menu.restTop);
      const insetRight = Math.max(0, geo.menu.restLeft + dims.menuW - (geo.menu.left + geo.menu.width));
      const insetBottom = Math.max(0, geo.menu.restTop + dims.menuH - (geo.menu.top + geo.menu.height));
      const insetLeft = Math.max(0, geo.menu.left - geo.menu.restLeft);
      const isSettledOpen = goal === 1 && s.open.x >= 0.996 && s.bridge.x <= 0.01 && Math.abs(s.recoil.x) <= 0.01;
      const clipStr =
        !isSettledOpen && (insetTop > 0.25 || insetRight > 0.25 || insetBottom > 0.25 || insetLeft > 0.25)
          ? `inset(${insetTop.toFixed(1)}px ${insetRight.toFixed(1)}px ${insetBottom.toFixed(1)}px ${insetLeft.toFixed(1)}px round ${geo.menu.radius.toFixed(1)}px)`
          : '';

      panelEl.style.clipPath = clipStr;
      panelEl.style.WebkitClipPath = clipStr;
      panelEl.style.setProperty('--glass-items', Math.min(s.reveal, shownThreshold).toFixed(3));
      panelEl.style.setProperty('--glass-out', clamp(s.out).toFixed(3));
      panelEl.style.setProperty('--glass-gap', String(NECK_GOOEY.itemsGap));
      panelEl.style.setProperty('--glass-fade', String(NECK_GOOEY.itemsFade));

      return geo;
    };

    let rafId = null;
    let lastNow = performance.now();

    const stepFrame = (now) => {
      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), 0.05);
      lastNow = now;
      let moving = false;

      if (s.rewind !== null) {
        s.rewind -= dt * (NECK_GOOEY.closeSpeed / NECK_GOOEY.openSpeed);
        s.out = Math.max(0, s.out - dt / NECK_GOOEY.listOutDuration);
        if (s.rewind <= 0) {
          s.rewind = null;
          s.rec = [];
          s.open = { x: 0, v: 0 };
          s.bridge = { x: 0, v: 0 };
          s.recoil = { x: 0, v: 0 };
          s.pushed = false;
          s.snapped = false;
          s.wasJoined = false;
          s.reveal = 0;
          s.out = 0;
          paintFrame();
          if (triggerEl) triggerEl.style.transform = '';
          setIsClosingVisual(false);
          return;
        }
        let j = s.rec.length - 2;
        while (j > 0 && s.rec[j].t > s.rewind) j -= 1;
        const f0 = s.rec[j];
        const f1 = s.rec[j + 1];
        const u = clamp((s.rewind - f0.t) / Math.max(f1.t - f0.t, 1e-4));
        s.open.x = lerp(f0.open, f1.open, u);
        s.bridge.x = lerp(f0.bridge, f1.bridge, u);
        s.recoil.x = lerp(f0.rc, f1.rc, u);
        s.reveal = lerp(f0.reveal, f1.reveal, u);
        s.open.v = s.bridge.v = s.recoil.v = 0;
        s.snapped = f0.snapped;
        moving = true;
      } else {
        const m1 = stepSpring(
          s.open,
          goal,
          { omega: goal ? NECK_GOOEY.openSpeed : NECK_GOOEY.closeSpeed, zeta: goal ? NECK_GOOEY.openDamping : 0.72 },
          dt
        );
        const attached = goal ? s.open.x < NECK_GOOEY.detachAt : true;
        const m2 = stepSpring(
          s.bridge,
          attached ? 1 : 0,
          { omega: attached || !goal ? NECK_GOOEY.attachOmega : s.snapped ? NECK_GOOEY.letGoOmega : NECK_GOOEY.snapSpeed, zeta: 1 },
          dt
        );

        if (goal && !s.pushed && s.open.x > 0.02) {
          s.pushed = true;
          s.recoil.v += NECK_GOOEY.kick * 0.45;
        }
        if (!goal) {
          s.pushed = false;
          s.snapped = false;
        }

        const m3 = stepSpring(
          s.recoil,
          0,
          { omega: NECK_GOOEY.recoilOmega, zeta: NECK_GOOEY.recoilDamping },
          dt
        );

        if (goal) {
          s.out = 1;
          if (s.open.x >= NECK_GOOEY.itemsAt) {
            s.reveal = Math.min(s.reveal + dt, 99);
          }
        } else {
          s.out = Math.max(0, s.out - dt / NECK_GOOEY.listOutDuration);
          if (s.out <= 0) s.reveal = 0;
        }

        const stillArriving = goal ? s.reveal < shownThreshold : s.out > 0;
        moving = m1 || m2 || m3 || stillArriving;
      }

      const geo = paintFrame();
      if (s.rewind === null && goal === 1) {
        if (s.wasJoined && !geo.joined && !s.snapped) {
          s.snapped = true;
          s.recoil.v += NECK_GOOEY.kick;
        }
        s.wasJoined = geo.joined;
        if (moving && s.rec.length < 1500) {
          s.recT += dt;
          s.rec.push({
            t: s.recT,
            open: s.open.x,
            bridge: s.bridge.x,
            rc: s.recoil.x,
            reveal: s.reveal,
            snapped: s.snapped
          });
        }
      }

      if (goal === 0 && s.rewind === null && s.open.x <= 0.002) {
        s.open = { x: 0, v: 0 };
        s.bridge = { x: 0, v: 0 };
        s.recoil = { x: 0, v: 0 };
        s.rec = [];
        s.reveal = 0;
        s.out = 0;
        if (triggerEl) triggerEl.style.transform = '';
        setIsClosingVisual(false);
        return;
      }

      if (moving) {
        rafId = requestAnimationFrame(stepFrame);
      }
    };

    paintFrame();
    rafId = requestAnimationFrame(stepFrame);

    return () => {
      ro?.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isMobile, isPanelMounted, isMenuOpen, shouldReduceMotion]);

  // Navigation menu selection handler
  const handleSelectSection = useCallback((targetId) => {
    sound.playClick();
    closeMenu();

    if (
      targetId === 'support' ||
      targetId === 'about' ||
      targetId === 'skills' ||
      targetId === 'curriculum-vitae' ||
      targetId === 'privacy' ||
      targetId === 'terms' ||
      targetId === 'cookies'
    ) {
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
  }, [currentView, onNavigate, closeMenu]);

  // Scroll to top button handler (scrolls to top of active route cleanly)
  const handleScrollToTop = useCallback(() => {
    sound.playClick();
    closeMenu();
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
  }, [firstSectionId, closeMenu]);

  // Toggle expandable menu
  const handleToggleMenu = useCallback((e) => {
    sound.playClick();
    if (isMenuOpen) {
      closeMenu();
      return;
    }
    if (e?.detail === 0) {
      openedViaKeyRef.current = true;
    }
    setIsClosingVisual(false);
    setIsOpen(true);
  }, [isMenuOpen, closeMenu]);

  const handleMenuKeyDown = useCallback((e) => {
    const items = panelRef.current ? Array.from(panelRef.current.querySelectorAll('[role="menuitem"]')) : [];
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme?.((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  const handleOpenSearch = useCallback(() => {
    sound.playClick();
    closeMenu();
    onOpenCommand?.();
  }, [onOpenCommand, closeMenu]);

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
            onClick={closeMenu}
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
        {/* Dock Navigation Row: Selector Pill (with upward Liquid Neck Menu) | Search | Scroll-to-Top | Theme Toggle */}
        <div className="mobile-dock-row">
          <div className="mobile-nav-pill-wrapper">
            {isPanelMounted && !shouldReduceMotion && (
              <div ref={neckStageRef} className="mobile-neck-stage" aria-hidden="true">
                <svg className="mobile-neck-defs" width="0" height="0">
                  <defs>
                    <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                      <path ref={clipPathRef} />
                    </clipPath>
                  </defs>
                </svg>
                <div
                  className="mobile-neck-glass-fill"
                  style={{ clipPath: `url(#${clipId})`, WebkitClipPath: `url(#${clipId})` }}
                />
                <svg ref={outlineSvgRef} className="mobile-neck-outline">
                  <path ref={rimPathRef} className="mobile-neck-rim" />
                </svg>
              </div>
            )}

            {isPanelMounted && (
              <div
                id="mobile-nav-panel"
                ref={panelRef}
                className={`mobile-nav-menu-panel ${shouldReduceMotion ? 'is-reduced-motion' : ''}`}
                style={{ pointerEvents: isMenuOpen ? 'auto' : 'none' }}
                role="menu"
                aria-label="Pages"
                data-lenis-prevent
                onKeyDown={handleMenuKeyDown}
              >
                <div
                  className="mobile-nav-menu-header"
                  style={{ '--glass-i': menuItems.length }}
                >
                  <span className="mobile-nav-menu-header-label">Navigation</span>
                  <span className="mobile-nav-menu-header-dot" />
                </div>

                {menuItems.map((item, idx) => {
                  const isActive = activePageId === item.id;
                  const upwardOrder = menuItems.length - 1 - idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSection(item.id)}
                      onMouseEnter={() => sound.playHover()}
                      style={{ '--glass-i': upwardOrder }}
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
              </div>
            )}

            <div
              ref={pillRef}
              className={`mobile-nav-pill ${isPanelMounted && !shouldReduceMotion ? 'is-neck-active' : ''}`}
            >
              {/* Section Name & Menu Trigger */}
              <button
                ref={triggerBtnRef}
                type="button"
                onClick={handleToggleMenu}
                onMouseEnter={() => sound.playHover()}
                className="mobile-nav-trigger-btn"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-nav-panel"
                aria-haspopup="menu"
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
