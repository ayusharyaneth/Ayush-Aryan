import React, { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence } from 'motion/react';
import Navbar from './layouts/Navbar';
import MobileBottomNav from './layouts/MobileBottomNav';
import Footer from './layouts/Footer';
import Toast from './components/Toast';
import DotGridSpotlight from './components/DotGridSpotlight';
import ScrollEdgeVignettes from './components/ScrollEdgeVignettes';
import HomePage from './pages/home/HomePage';
import SupportPage from './pages/support/SupportPage';
import AboutPage from './pages/about/AboutPage';
import SkillsPage from './pages/skills/SkillsPage';
import CurriculumVitaePage from './pages/curriculum-vitae/CurriculumVitaePage';
import PrivacyPage from './pages/legal/privacy/PrivacyPage';
import TermsPage from './pages/legal/terms/TermsPage';
import CookiesPage from './pages/legal/cookies/CookiesPage';
import NotFoundPage from './pages/not-found/NotFoundPage';
import SettingsBar from './features/customizer/SettingsBar';

// Secondary Modals & Drawers: Split into asynchronous chunks to keep initial bundle ultra-light
const CommandPalette = lazy(() => import('./features/command-palette/CommandPalette'));
const CaseStudyModal = lazy(() => import('./features/work/CaseStudyModal'));
const ShareModal = lazy(() => import('./features/share/ShareModal'));

import { portfolioData } from './data/portfolioData';
import { sound } from './utils/soundEffects';
import { haptic } from './utils/haptic';
import {
  resolveRoute,
  isStandaloneCvHost,
  shouldRedirectCvToExternalHost,
  CV_EXTERNAL_URL
} from './utils/routing';
import { initSmoothScroll, initAnchorScrollListener, smoothScrollTo, resizeSmoothScroll } from './utils/smoothScroll';

const ALLOWED_THEMES = ['dark', 'light'];
const ALLOWED_FONTS = ['geist', 'space', 'sora', 'bricolage'];
const ALLOWED_PALETTES = ['azure', 'violet', 'amber', 'rose', 'monochrome'];

export default function App() {
  // Theme & Appearance State (validated against allowlists)
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('portfolio-theme');
    return ALLOWED_THEMES.includes(saved) ? saved : 'dark';
  });
  const [font, setFont] = useState(() => {
    const saved = localStorage.getItem('portfolio-font');
    return ALLOWED_FONTS.includes(saved) ? saved : 'geist';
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

  const isCvHost =
    typeof window !== 'undefined' &&
    isStandaloneCvHost(window.location.hostname, window.location.search);

  // View Routing: 'home' | 'about' | 'skills' | 'curriculum-vitae' | 'support' | 'privacy' | 'terms' | 'cookies' | 'not-found'
  const [currentView, setCurrentView] = useState(() => {
    if (typeof window !== 'undefined') {
      return resolveRoute(window.location.pathname, window.location.hash, { isCvHost }).view;
    }
    return 'home';
  });
  const currentViewRef = useRef(currentView);

  // Synchronize smooth scroll engine dimensions and root view marker whenever view switches
  useEffect(() => {
    currentViewRef.current = currentView;
    document.documentElement.setAttribute('data-view', currentView);
    resizeSmoothScroll();
    const timer = setTimeout(() => {
      resizeSmoothScroll();
    }, 150);
    return () => clearTimeout(timer);
  }, [currentView]);

  // Handle standalone ayusharyan.cv root pathing and live ayusharyan.in -> ayusharyan.cv redirects
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isCvHost) {
      if (window.location.pathname !== '/') {
        window.history.replaceState(null, '', window.location.search ? `/${window.location.search}` : '/');
      }
      return;
    }

    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const cleanHash = window.location.hash.trim().toLowerCase();
    const isCvPathOrHash =
      cleanPath === '/curriculum-vitae' ||
      cleanPath === '/resume' ||
      cleanHash === '#curriculum-vitae' ||
      cleanHash === '#/curriculum-vitae' ||
      cleanHash === '#resume' ||
      cleanHash === '#/resume';

    if (shouldRedirectCvToExternalHost(window.location.hostname) && isCvPathOrHash) {
      window.location.replace(CV_EXTERNAL_URL);
      return;
    }

    if (cleanPath === '/resume' || cleanHash === '#resume' || cleanHash === '#/resume') {
      window.history.replaceState(null, '', '/curriculum-vitae');
    }
  }, [isCvHost]);

  const commitRouteTransition = useCallback((view, targetSection = '', pushHistory = true) => {
    const canonicalView = view === 'resume' ? 'curriculum-vitae' : view;

    if (
      canonicalView === 'curriculum-vitae' &&
      !isCvHost &&
      typeof window !== 'undefined' &&
      shouldRedirectCvToExternalHost(window.location.hostname)
    ) {
      window.location.assign(CV_EXTERNAL_URL);
      return;
    }

    if (isCvHost) {
      currentViewRef.current = 'curriculum-vitae';
      setCurrentView('curriculum-vitae');
      if (pushHistory && window.location.pathname !== '/') {
        window.history.pushState(null, '', window.location.search ? `/${window.location.search}` : '/');
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true });
      }
      return;
    }

    if (canonicalView === 'not-found') {
      currentViewRef.current = 'not-found';
      setCurrentView('not-found');
      if (pushHistory) {
        window.history.pushState(null, '', '/404');
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true });
      }
      return;
    }

    if (['support', 'about', 'skills', 'curriculum-vitae', 'privacy', 'terms', 'cookies'].includes(canonicalView)) {
      currentViewRef.current = canonicalView;
      setCurrentView(canonicalView);
      if (pushHistory) {
        window.history.pushState(null, '', `/${canonicalView}`);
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
  }, [isCvHost]);

  // Handle browser Back/Forward buttons and hash changes
  useEffect(() => {
    const handleLocationChange = () => {
      const { view: nextView, section: hashSection } = resolveRoute(
        window.location.pathname,
        window.location.hash,
        { isCvHost }
      );
      if (isCvHost) {
        commitRouteTransition('curriculum-vitae', '', false);
        return;
      }
      const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
      const cleanHash = window.location.hash.trim().toLowerCase();
      if (cleanPath === '/resume' || cleanHash === '#resume' || cleanHash === '#/resume') {
        window.history.replaceState(null, '', '/curriculum-vitae');
      }
      setIsCommandOpen(false);
      setIsShareOpen(false);
      setIsSettingsOpen(false);
      commitRouteTransition(nextView, hashSection, false);
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [commitRouteTransition, isCvHost]);

  const navigateTo = useCallback((view, targetSection = '') => {
    setIsCommandOpen(false);
    setIsShareOpen(false);
    setIsSettingsOpen(false);
    commitRouteTransition(view, targetSection, true);
  }, [commitRouteTransition]);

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

      // ⌘K or Ctrl+K -> Command Palette (disabled on standalone CV host)
      if (!isCvHost && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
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
  }, [handleCopyEmail, theme, showToast, handleThemeChange, isCvHost]);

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
      import('./features/command-palette/CommandPalette');
      import('./features/work/CaseStudyModal');
      import('./features/share/ShareModal');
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

  const handleOpenCommand = () => {
    setIsShareOpen(false);
    setIsSettingsOpen(false);
    setIsCommandOpen(true);
  };

  return (
    <div className="bg-schematic-grid" style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Interactive Dot Grid Spotlight Canvas (Chanh Dai) */}
      <DotGridSpotlight theme={theme} />

      {/* Subtle Adaptive Scroll Edge Vignettes (Top & Bottom Blur) */}
      <ScrollEdgeVignettes />

      {/* Sticky Navigation Bar (Desktop — omitted on standalone ayusharyan.cv host) */}
      {!isCvHost && (
        <Navbar
          theme={theme}
          setTheme={handleThemeChange}
          font={font}
          onShare={handleToggleShare}
          isShareOpen={isShareOpen}
          onOpenCommand={handleOpenCommand}
          onToggleSettings={() => {
            setIsShareOpen(false);
            setIsSettingsOpen((prev) => !prev);
          }}
          isSettingsOpen={isSettingsOpen}
          currentView={currentView}
          onNavigate={navigateTo}
        />
      )}

      {/* Mobile Bottom Navigation Pill & Expandable Menu (omitted on standalone ayusharyan.cv host) */}
      {!isCvHost && (
        <MobileBottomNav
          isCopiedActive={isCopiedActive}
          currentView={currentView}
          onNavigate={navigateTo}
          onOpenCommand={handleOpenCommand}
          theme={theme}
          setTheme={handleThemeChange}
        />
      )}

      {/* Header layout spacer so page flow begins naturally beneath fixed navbar on desktop */}
      {!isCvHost && (
        <div className="navbar-spacer" style={{ height: 'var(--header-height)' }} aria-hidden="true" />
      )}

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
            showToast={showToast}
            onNavigate={navigateTo}
          />
        ) : currentView === 'skills' ? (
          <SkillsPage
            skillsData={portfolioData.skills}
            onNavigate={navigateTo}
          />
        ) : currentView === 'curriculum-vitae' ? (
          <CurriculumVitaePage
            cvData={portfolioData.curriculumVitae}
            personal={portfolioData.personal}
            skillsData={portfolioData.skills}
            projects={portfolioData.projects}
            socials={portfolioData.socials}
            onCopyEmail={handleCopyEmail}
            showToast={showToast}
            onNavigate={navigateTo}
            isStandaloneCvHost={isCvHost}
            theme={theme}
            onToggleTheme={() => handleThemeChange((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        ) : currentView === 'privacy' ? (
          <PrivacyPage
            onNavigate={navigateTo}
            onCopyEmail={handleCopyEmail}
            showToast={showToast}
          />
        ) : currentView === 'terms' ? (
          <TermsPage
            onNavigate={navigateTo}
            onCopyEmail={handleCopyEmail}
            showToast={showToast}
          />
        ) : currentView === 'cookies' ? (
          <CookiesPage
            onNavigate={navigateTo}
            onCopyEmail={handleCopyEmail}
            showToast={showToast}
          />
        ) : currentView === 'not-found' ? (
          <NotFoundPage onNavigate={navigateTo} />
        ) : (
          <HomePage
            personal={portfolioData.personal}
            projects={portfolioData.projects}
            onCopyEmail={handleCopyEmail}
            onNavigateSupport={() => navigateTo('support')}
            onSelectProject={(project) => setSelectedCaseStudy(project)}
            showToast={showToast}
          />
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

      {/* Floating Interface Customizer Panel */}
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
