import React, { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import Navbar from './components/layout/Navbar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import HeroSection from './components/home/HeroSection';
import BendingPageNav from './components/common/BendingPageNav';
import ProjectsSection from './components/home/ProjectsSection';
// import ExperienceSection from './components/home/ExperienceSection';
// import TheCollection from './components/home/TheCollection';
import ContactSection from './components/home/ContactSection';
import Footer from './components/layout/Footer';
import Toast from './components/overlays/Toast';
import DotGridSpotlight from './components/common/DotGridSpotlight';
import ScrollEdgeVignettes from './components/common/ScrollEdgeVignettes';
import CascadePageTransition from './components/common/CascadePageTransition';
import GithubHeatmap from './components/home/GithubHeatmap';
import { ScrollReveal } from './components/common/ScrollReveal';
import SupportPage from './pages/SupportPage';
import AboutPage from './pages/AboutPage';
import MePage from './pages/MePage';
import SkillsPage from './pages/SkillsPage';
import LegalPage from './pages/LegalPage';
import SettingsBar from './components/customizer/SettingsBar';
import { legalDocuments } from './data/legalData';

// Secondary Modals & Drawers: Split into asynchronous chunks to keep initial bundle ultra-light
const CommandPalette = lazy(() => import('./components/overlays/CommandPalette'));
const CaseStudyModal = lazy(() => import('./components/overlays/CaseStudyModal'));
const ShareModal = lazy(() => import('./components/overlays/ShareModal'));

import { portfolioData } from './data/portfolioData';
import { sound } from './utils/soundEffects';
import { haptic } from './utils/haptic';
import { initSmoothScroll, initAnchorScrollListener, smoothScrollTo, resizeSmoothScroll } from './utils/smoothScroll';

const ALLOWED_THEMES = ['dark', 'light'];
const ALLOWED_FONTS = ['sans', 'serif', 'mono'];
const ALLOWED_PALETTES = ['azure', 'violet', 'amber', 'rose', 'monochrome'];

export default function App() {
  // Theme & Appearance State (validated against allowlists)
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('portfolio-theme');
    return ALLOWED_THEMES.includes(saved) ? saved : 'dark';
  });
  const [font, setFont] = useState(() => {
    const saved = localStorage.getItem('portfolio-font');
    return ALLOWED_FONTS.includes(saved) ? saved : 'sans';
  });
  const [palette, setPalette] = useState(() => {
    let saved = localStorage.getItem('portfolio-palette');
    if (saved === 'emerald') saved = 'azure';
    return ALLOWED_PALETTES.includes(saved) ? saved : 'azure';
  });
  const [soundMuted, setSoundMuted] = useState(() => sound.isMuted());

  // Modal & Drawer State
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [selectedCaseStudy, setSelectedCaseStudy] = useState(null);
  const [toast, setToast] = useState(null);
  const [isCopiedActive, setIsCopiedActive] = useState(false);
  const copiedTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const themeRef = useRef(theme);
  const themeTransitionSeqRef = useRef(0);
  const activeViewTransitionRef = useRef(null);

  // View Routing: 'home' | 'about' | 'skills' | 'support' | 'privacy' | 'terms' | 'cookies'
  const [currentView, setCurrentView] = useState(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      for (const route of ['support', 'about', 'me', 'skills', 'privacy', 'terms', 'cookies']) {
        if (path === `/${route}` || hash === `#${route}` || hash === `#/${route}`) {
          return route;
        }
      }
    }
    return 'home';
  });
  const currentViewRef = useRef(currentView);
  const [cascadeTrigger, setCascadeTrigger] = useState(0);
  const pendingRouteRef = useRef(null);

  // Synchronize smooth scroll engine dimensions whenever view switches
  useEffect(() => {
    currentViewRef.current = currentView;
    resizeSmoothScroll();
    const timer = setTimeout(() => {
      resizeSmoothScroll();
    }, 150);
    return () => clearTimeout(timer);
  }, [currentView]);

  const commitRouteTransition = useCallback((view, targetSection = '', pushHistory = true) => {
    if (['support', 'about', 'me', 'skills', 'privacy', 'terms', 'cookies'].includes(view)) {
      currentViewRef.current = view;
      setCurrentView(view);
      if (pushHistory) {
        window.history.pushState(null, '', `/${view}`);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true });
      }
      return;
    }

    // Navigating to 'home'
    const cleanSection = targetSection && targetSection !== 'top' ? targetSection.replace(/^#/, '') : '';
    const newUrl = cleanSection ? `/#${cleanSection}` : '/';
    if (pushHistory) {
      window.history.pushState(null, '', newUrl);
    }

    currentViewRef.current = 'home';
    setCurrentView('home');

    if (cleanSection) {
      // Synchronize dimensions and smoothly glide to destination element
      requestAnimationFrame(() => {
        resizeSmoothScroll();
        smoothScrollTo(cleanSection, {
          onComplete: () => {
            if (window.history && window.history.replaceState) {
              window.history.replaceState(null, '', `/#${cleanSection}`);
            }
          }
        });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true });
      }
    }
  }, []);

  const shouldAnimateMobileRouteSwitch = useCallback((nextView) => {
    if (nextView === currentViewRef.current) return false;
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    const isMobile = window.matchMedia('(max-width: 720px)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return isMobile && !reduceMotion;
  }, []);

  const handleCascadeViewSwap = useCallback(() => {
    const pending = pendingRouteRef.current;
    pendingRouteRef.current = null;
    if (pending) {
      commitRouteTransition(pending.view, pending.targetSection, pending.pushHistory);
    }
  }, [commitRouteTransition]);

  // Handle browser Back/Forward buttons and hash changes
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const matchedRoute = ['support', 'about', 'me', 'skills', 'privacy', 'terms', 'cookies'].find(
        (route) => path === `/${route}` || hash === `#${route}` || hash === `#/${route}`
      );
      const nextView = matchedRoute || 'home';
      const hashSection =
        !matchedRoute && hash && hash !== '#' && hash !== '#top'
          ? hash.replace(/^#/, '')
          : '';

      if (shouldAnimateMobileRouteSwitch(nextView)) {
        setIsCommandOpen(false);
        setIsShareOpen(false);
        setIsSettingsOpen(false);
        pendingRouteRef.current = { view: nextView, targetSection: hashSection, pushHistory: false };
        setCascadeTrigger((prev) => prev + 1);
      } else {
        pendingRouteRef.current = null;
        commitRouteTransition(nextView, hashSection, false);
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [commitRouteTransition, shouldAnimateMobileRouteSwitch]);

  const navigateTo = useCallback((view, targetSection = '') => {
    setIsCommandOpen(false);
    setIsShareOpen(false);
    setIsSettingsOpen(false);

    if (shouldAnimateMobileRouteSwitch(view)) {
      pendingRouteRef.current = { view, targetSection, pushHistory: true };
      setCascadeTrigger((prev) => prev + 1);
      return;
    }

    pendingRouteRef.current = null;
    commitRouteTransition(view, targetSection, true);
  }, [commitRouteTransition, shouldAnimateMobileRouteSwitch]);

  // Clean up copied, toast timers & active transition attributes on unmount
  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      document.documentElement.removeAttribute('data-theme-transition');
    };
  }, []);

  // Sync Theme, Font, and Palette to Document Element
  useEffect(() => {
    themeRef.current = theme;
    const html = document.documentElement;
    html.className = `theme-${theme} font-${font} palette-${palette}`;
    html.style.colorScheme = theme === 'dark' ? 'dark' : 'light';

    localStorage.setItem('portfolio-theme', theme);
    localStorage.setItem('portfolio-font', font);
    localStorage.setItem('portfolio-palette', palette);
  }, [theme, font, palette]);

  // Unified Theme Switcher with top-to-bottom View Transition reveal + graceful fallback
  const handleThemeChange = useCallback((nextTheme) => {
    const currentTheme = themeRef.current;
    const targetTheme = typeof nextTheme === 'function' ? nextTheme(currentTheme) : nextTheme;
    if (!ALLOWED_THEMES.includes(targetTheme) || targetTheme === currentTheme) {
      return;
    }

    themeRef.current = targetTheme;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const supportsViewTransition =
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function';

    if (prefersReducedMotion || !supportsViewTransition) {
      setTheme(targetTheme);
      return;
    }

    const seq = ++themeTransitionSeqRef.current;
    const html = document.documentElement;

    try {
      activeViewTransitionRef.current?.skipTransition?.();
    } catch {
      // Safe guard if prior transition already settled
    }

    const applyThemeSynchronously = () => {
      html.setAttribute('data-theme-transition', 'active');
      html.classList.remove('theme-dark', 'theme-light');
      html.classList.add(`theme-${targetTheme}`);
      html.style.colorScheme = targetTheme === 'dark' ? 'dark' : 'light';
      flushSync(() => {
        setTheme(targetTheme);
      });
    };

    try {
      const transition = document.startViewTransition(applyThemeSynchronously);
      activeViewTransitionRef.current = transition;
      const clearSnapshotLock = () => {
        if (themeTransitionSeqRef.current === seq) {
          html.removeAttribute('data-theme-transition');
        }
      };
      transition.ready?.finally(clearSnapshotLock);
      transition.finished.finally(() => {
        clearSnapshotLock();
        if (themeTransitionSeqRef.current === seq && activeViewTransitionRef.current === transition) {
          activeViewTransitionRef.current = null;
        }
      });
    } catch {
      html.removeAttribute('data-theme-transition');
      setTheme(targetTheme);
    }
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const handleCopyEmail = useCallback((targetEmail) => {
    const emailToCopy =
      typeof targetEmail === 'string' && targetEmail
        ? targetEmail
        : portfolioData.personal.chanhCard?.email || portfolioData.personal.email;
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(emailToCopy);
      }
    } catch {
      // handled
    }
    haptic(45);
    sound.playSuccess();
    showToast('Copied', 'copy');

    // Notify mobile dock of active copy action
    setIsCopiedActive(true);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => {
      setIsCopiedActive(false);
    }, 2200);
  }, [showToast]);

  const handleToggleShare = useCallback(() => {
    setIsSettingsOpen(false);
    setIsShareOpen((prev) => !prev);
  }, []);

  const handleCloseShare = useCallback(() => {
    setIsShareOpen(false);
  }, []);

  // Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if user is currently typing in an input or textarea
      const tag = e.target.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) {
        return;
      }

      // ⌘K or Ctrl+K -> Command Palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sound.playClick();
        setIsShareOpen(false);
        setIsSettingsOpen(false);
        setIsCommandOpen((prev) => !prev);
      }

      // 'c' or 'C' -> Copy Email
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyEmail();
      }

      // 'd' or 'D' -> Toggle Dark / Light Theme (with circle blur top left transition)
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        sound.playToggle();
        handleThemeChange((prev) => (prev === 'dark' ? 'light' : 'dark'));
        showToast(`Theme switched to ${theme === 'dark' ? 'light' : 'dark'} mode`);
      }

      // 'm' or 'M' -> Toggle Sound Mute
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        const isMuted = sound.toggleMute();
        setSoundMuted(isMuted);
        showToast(isMuted ? 'Interface audio muted' : 'Interface audio enabled');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCopyEmail, theme, showToast, handleThemeChange]);

  // Initialize Lenis Smooth Scrolling (ossium.in inertial scroll engine)
  useEffect(() => {
    const cleanup = initSmoothScroll();
    return () => cleanup?.();
  }, []);

  // Pause Lenis smooth scroll while blocking modal dialogs are open
  useEffect(() => {
    const isModalOpen = Boolean(selectedCaseStudy) || isCommandOpen || isShareOpen || isSettingsOpen;
    if (isModalOpen) {
      window.lenis?.stop();
    } else {
      window.lenis?.start();
    }
  }, [selectedCaseStudy, isCommandOpen, isShareOpen, isSettingsOpen]);

  // Global Anchor Smooth Scroll Interceptor
  useEffect(() => {
    const unbind = initAnchorScrollListener();
    return () => unbind();
  }, []);

  // Idle prefetch overlay modals for instant response on user interaction
  useEffect(() => {
    const prefetchModals = () => {
      import('./components/overlays/CommandPalette');
      import('./components/overlays/CaseStudyModal');
      import('./components/overlays/ShareModal');
    };
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        const id = window.requestIdleCallback(prefetchModals, { timeout: 3000 });
        return () => window.cancelIdleCallback(id);
      } else {
        const timer = setTimeout(prefetchModals, 2000);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  return (
    <div className="bg-schematic-grid" style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Interactive Dot Grid Spotlight Canvas (Chanh Dai) */}
      <DotGridSpotlight theme={theme} />

      {/* Subtle Adaptive Scroll Edge Vignettes (Top & Bottom Blur) */}
      <ScrollEdgeVignettes />

      {/* Mobile-Only Staggered Curtain Page Transition Overlay (<= 720px) */}
      <CascadePageTransition
        trigger={cascadeTrigger}
        onViewSwap={handleCascadeViewSwap}
        mobileOnly
      />

      {/* Sticky Navigation Bar (Desktop) */}
      <Navbar
        theme={theme}
        setTheme={handleThemeChange}
        font={font}
        onShare={handleToggleShare}
        isShareOpen={isShareOpen}
        onOpenCommand={() => {
          setIsShareOpen(false);
          setIsSettingsOpen(false);
          setIsCommandOpen(true);
        }}
        onToggleSettings={() => {
          setIsShareOpen(false);
          setIsSettingsOpen((prev) => !prev);
        }}
        isSettingsOpen={isSettingsOpen}
        currentView={currentView}
        onNavigate={navigateTo}
      />

      {/* Mobile Bottom Navigation Pill & Expandable Menu (srbh.site reference) */}
      <MobileBottomNav
        isCopiedActive={isCopiedActive}
        currentView={currentView}
        onNavigate={navigateTo}
      />

      {/* Header layout spacer so page flow begins naturally beneath fixed navbar on desktop */}
      <div className="navbar-spacer" style={{ height: 'var(--header-height)' }} aria-hidden="true" />

      {/* Floating Interface Customizer Panel */}
      <AnimatePresence>
        {isSettingsOpen && (
          <SettingsBar
            key="settings-bar"
            theme={theme}
            setTheme={handleThemeChange}
            font={font}
            setFont={setFont}
            palette={palette}
            setPalette={setPalette}
            soundMuted={soundMuted}
            setSoundMuted={setSoundMuted}
            isOpen={isSettingsOpen}
            setIsOpen={setIsSettingsOpen}
          />
        )}
      </AnimatePresence>

      {/* Main Content Assembly */}
      <main style={{ position: 'relative', zIndex: 1 }}>
        {currentView === 'support' ? (
          <SupportPage
            supportData={portfolioData.support}
            showToast={showToast}
            onNavigate={navigateTo}
          />
        ) : currentView === 'about' ? (
          <AboutPage
            aboutData={portfolioData.about}
            personal={portfolioData.personal}
            onCopyEmail={handleCopyEmail}
            onNavigate={navigateTo}
          />
        ) : currentView === 'me' ? (
          <MePage
            aboutData={portfolioData.about}
            personal={portfolioData.personal}
            onCopyEmail={handleCopyEmail}
            onNavigate={navigateTo}
          />
        ) : currentView === 'skills' ? (
          <SkillsPage
            skillsData={portfolioData.skills}
            onNavigate={navigateTo}
          />
        ) : legalDocuments[currentView] ? (
          <LegalPage
            doc={legalDocuments[currentView]}
            onNavigate={navigateTo}
            onCopyEmail={handleCopyEmail}
            showToast={showToast}
          />
        ) : (
          <>
            {/* Desktop-only Bending Line Section Navigation */}
            <BendingPageNav />

            {/* Hero Section */}
            <HeroSection
              personal={portfolioData.personal}
              onCopyEmail={handleCopyEmail}
              onNavigateSupport={() => navigateTo('support')}
            />

            {/* Open Source Activity (GitHub Heatmap) */}
            <section id="activity" style={{ paddingTop: '4px', paddingBottom: '24px' }}>
              <div className="container">
                <ScrollReveal variant="fade-up" distance={18} duration={0.65}>
                  <GithubHeatmap />
                </ScrollReveal>
              </div>
            </section>

            {/* Featured Projects Section */}
            <ProjectsSection
              projects={portfolioData.projects}
              onSelectProject={(project) => setSelectedCaseStudy(project)}
            />

            {/* Experience Timeline (hidden)
            <ExperienceSection experience={portfolioData.experience} />
            */}

            {/* The Collection: Security Research, Milestones & Writing (hidden)
            <TheCollection collection={portfolioData.theCollection} />
            */}

            {/* Contact CTA (Editorial Headline & Graphic Stickers) */}
            <ContactSection
              personal={portfolioData.personal}
              onCopyEmail={handleCopyEmail}
              showToast={showToast}
            />
          </>
        )}
      </main>

      {/* Footer & Signature (Only shown on Home view) */}
      {currentView === 'home' && (
        <Footer
          personal={portfolioData.personal}
          currentView={currentView}
          onNavigate={navigateTo}
        />
      )}

      {/* Secondary Modals & Overlays Wrapped in Suspense */}
      <Suspense fallback={null}>
        {isCommandOpen && (
          <CommandPalette
            isOpen={isCommandOpen}
            setIsOpen={setIsCommandOpen}
            onCopyEmail={handleCopyEmail}
            theme={theme}
            setTheme={handleThemeChange}
            soundMuted={soundMuted}
            setSoundMuted={setSoundMuted}
            projects={portfolioData.projects}
            onOpenCaseStudy={(project) => setSelectedCaseStudy(project)}
            onNavigate={navigateTo}
          />
        )}

        <AnimatePresence>
          {selectedCaseStudy && (
            <CaseStudyModal
              key={selectedCaseStudy.id || selectedCaseStudy.title}
              project={selectedCaseStudy}
              onClose={() => setSelectedCaseStudy(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isShareOpen && (
            <ShareModal
              key="share-modal"
              isOpen={isShareOpen}
              onClose={handleCloseShare}
              personal={portfolioData.personal}
              showToast={showToast}
            />
          )}
        </AnimatePresence>
      </Suspense>

      {/* Instant Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
