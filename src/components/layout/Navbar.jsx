import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import {
  Sliders,
  X,
  Moon,
  Sun,
  Share2,
  Search
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo, cancelSmoothScroll } from '../../utils/smoothScroll';
import './Navbar.css';

// Continuous smoothstep curve mapping scrollY (6px -> 76px) to attached/floating progress [0..1]
function computeNavProgressTarget(scrollY) {
  const clamped = Math.min(1, Math.max(0, (scrollY - 6) / 70));
  return clamped * clamped * (3 - 2 * clamped);
}

export default function Navbar({
  theme,
  setTheme,
  font = 'sans',
  onShare,
  isShareOpen = false,
  onOpenCommand,
  onToggleSettings,
  isSettingsOpen,
  currentView = 'home',
  onNavigate
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [, setActiveSection] = useState('');
  const [hasMounted, setHasMounted] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const headerRef = useRef(null);
  const pillRef = useRef(null);
  const navRef = useRef(null);
  const logoDotAnchorRef = useRef(null);
  const navItemRefs = useRef({});
  const isClickScrollingRef = useRef(false);
  const scrollEndTimerRef = useRef(null);
  const navProgressRef = useRef({ current: 0, target: 0, rafId: 0, lastTime: 0 });

  // Dynamic indicator geometry state (Motion spring-driven dot-to-line morph)
  const [indicatorTarget, setIndicatorTarget] = useState({
    x: 0,
    y: 0,
    width: 7,
    height: 7,
    opacity: 0,
    isUnderline: false
  });

  // Enable fluid transitions after initial layout geometry has computed
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasMounted(true);
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  // Calculate indicator coordinates dynamically using actual DOM rects
  const updateIndicatorPosition = useCallback(() => {
    if (!pillRef.current) return;
    const pillRect = pillRef.current.getBoundingClientRect();
    const isMobileNavHidden = window.innerWidth <= 720;

    let targetElement = null;
    let isUnderline = false;

    const activeKey = currentView !== 'home' ? currentView : 'home';

    if (isMobileNavHidden) return;

    if (activeKey && navItemRefs.current[activeKey]) {
      targetElement = navItemRefs.current[activeKey];
      isUnderline = true;
    } else if (logoDotAnchorRef.current) {
      targetElement = logoDotAnchorRef.current;
      isUnderline = false;
    }

    if (!targetElement) return;

    const targetRect = targetElement.getBoundingClientRect();
    if (targetRect.width === 0 && targetRect.height === 0) return;

    let x, y, width, height;

    if (isUnderline) {
      // Underline directly beneath the active navigation item's text
      width = Math.round(targetRect.width);
      height = 2;
      x = Math.round(targetRect.left - pillRect.left);
      y = Math.round(targetRect.bottom - pillRect.top + 3);
    } else {
      // Small glowing blue dot beside "Ayush Aryan" logo
      width = 7;
      height = 7;
      x = Math.round(targetRect.left - pillRect.left);
      y = Math.round(targetRect.top - pillRect.top + (targetRect.height - 7) / 2);
    }

    setIndicatorTarget({
      x,
      y,
      width,
      height,
      opacity: 1,
      isUnderline
    });
  }, [currentView]);

  // Recalculate indicator position on section change, font change, or header morph
  useLayoutEffect(() => {
    const rafId = requestAnimationFrame(updateIndicatorPosition);
    const timer = setTimeout(updateIndicatorPosition, 360);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [updateIndicatorPosition, isScrolled, font]);

  // ResizeObserver, window resize, and webfont swap listeners keep coordinates accurate
  useEffect(() => {
    if (!pillRef.current) return;

    const ro = new ResizeObserver(() => {
      updateIndicatorPosition();
    });
    ro.observe(pillRef.current);
    if (navRef.current) {
      ro.observe(navRef.current);
    }

    const handleResize = () => {
      updateIndicatorPosition();
    };
    window.addEventListener('resize', handleResize, { passive: true });

    const fontSet = document.fonts;
    if (fontSet) {
      if (fontSet.ready) {
        fontSet.ready.then(updateIndicatorPosition);
      }
      fontSet.addEventListener?.('loadingdone', updateIndicatorPosition);
    }

    const rafId = requestAnimationFrame(() => {
      updateIndicatorPosition();
    });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      fontSet?.removeEventListener?.('loadingdone', updateIndicatorPosition);
      cancelAnimationFrame(rafId);
    };
  }, [updateIndicatorPosition]);

  // Active section detection & critically damped scroll-driven header morph
  useEffect(() => {
    let ticking = false;

    const applyNavProgress = (value) => {
      if (headerRef.current) {
        headerRef.current.style.setProperty('--nav-p', value.toFixed(4));
      }
    };

    const stepNavProgress = (now) => {
      const state = navProgressRef.current;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (reduceMotion) {
        state.current = state.target;
        state.rafId = 0;
        state.lastTime = 0;
        applyNavProgress(state.current);
        return;
      }

      const dt = state.lastTime
        ? Math.min((now - state.lastTime) / 1000, 0.05)
        : 1 / 60;
      state.lastTime = now;

      const diff = state.target - state.current;
      if (Math.abs(diff) <= 0.0008) {
        state.current = state.target;
        state.rafId = 0;
        state.lastTime = 0;
        applyNavProgress(state.current);
        return;
      }

      // Frame-rate-independent exponential smoothing; crisp return to attached state
      const speed = diff > 0 ? 14 : 18;
      const factor = 1 - Math.exp(-speed * dt);
      state.current += diff * factor;
      applyNavProgress(state.current);
      state.rafId = requestAnimationFrame(stepNavProgress);
    };

    const updateNavMotion = (scrollY, immediate = false) => {
      const nextTarget = computeNavProgressTarget(scrollY);
      const state = navProgressRef.current;
      state.target = nextTarget;

      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (immediate || reduceMotion) {
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        state.lastTime = 0;
        state.current = nextTarget;
        applyNavProgress(nextTarget);
        return;
      }

      if (!state.rafId && Math.abs(state.target - state.current) > 0.0008) {
        state.lastTime = performance.now();
        state.rafId = requestAnimationFrame(stepNavProgress);
      }
    };

    const updateScrollSpy = (immediateMotion = false) => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      updateNavMotion(scrollY, immediateMotion);

      // Header scrolled class maintains semantic state with hysteresis
      setIsScrolled((prev) => (prev ? scrollY > 14 : scrollY > 28));

      // Prevent fighting with smooth scroll when user clicked a nav link
      if (isClickScrollingRef.current) {
        ticking = false;
        return;
      }

      // Return to logo dot when effectively at the top of the page
      if (scrollY <= 90) {
        setActiveSection('');
        ticking = false;
        return;
      }

      // Ensure Contact section works reliably at bottom of page
      if (scrollY + windowHeight >= docHeight - 50) {
        setActiveSection('contact');
        ticking = false;
        return;
      }

      // Focus point roughly 33% from viewport top
      const focusPoint = windowHeight * 0.33;
      const sections = ['work', 'contact'];

      let detected = '';

      for (const id of sections) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= focusPoint && rect.bottom > focusPoint) {
          detected = id;
          break;
        }
      }

      if (!detected) {
        for (let i = sections.length - 1; i >= 0; i--) {
          const el = document.getElementById(sections[i]);
          if (el && el.getBoundingClientRect().top <= focusPoint) {
            detected = sections[i];
            break;
          }
        }
      }

      setActiveSection(detected);
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => updateScrollSpy(false));
      }
    };

    const handleScrollResize = () => {
      updateNavMotion(window.scrollY, true);
    };

    const handleUserScrollInterrupt = () => {
      if (isClickScrollingRef.current) {
        cancelSmoothScroll();
        isClickScrollingRef.current = false;
        clearTimeout(scrollEndTimerRef.current);
        handleScroll();
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScrollResize, { passive: true });
    window.addEventListener('wheel', handleUserScrollInterrupt, { passive: true });
    window.addEventListener('touchmove', handleUserScrollInterrupt, { passive: true });

    updateScrollSpy(true);

    const timerRef = scrollEndTimerRef;
    const progressState = navProgressRef.current;
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScrollResize);
      window.removeEventListener('wheel', handleUserScrollInterrupt);
      window.removeEventListener('touchmove', handleUserScrollInterrupt);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (progressState.rafId) cancelAnimationFrame(progressState.rafId);
      cancelSmoothScroll();
    };
  }, []);

  const toggleTheme = () => {
    sound.playToggle();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavClick = (e, targetId) => {
    e.preventDefault();
    sound.playClick();

    if (targetId === 'top') {
      if (currentView !== 'home') {
        onNavigate?.('home');
        return;
      }
      setActiveSection('');
      isClickScrollingRef.current = true;
      smoothScrollTo('top', {
        onComplete: () => {
          isClickScrollingRef.current = false;
          setActiveSection('');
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

    if (currentView === 'support') {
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

    // Lock scroll spy during smooth scroll to prevent intermediate indicator jumping
    isClickScrollingRef.current = true;

    smoothScrollTo(targetId, {
      onComplete: () => {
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
  };

  return (
    <header ref={headerRef} className={`navbar-header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="navbar-pill" ref={pillRef}>
        {/* Single Shared Animated Indicator (Dot-to-Line morphing driven by Framer Motion) */}
        <motion.div
          className={`navbar-indicator ${indicatorTarget.isUnderline ? 'is-underline' : 'is-dot'}`}
          initial={false}
          animate={{
            x: indicatorTarget.x,
            y: indicatorTarget.y,
            width: indicatorTarget.width,
            height: indicatorTarget.height,
            opacity: indicatorTarget.opacity,
            borderRadius: indicatorTarget.isUnderline ? '2px' : '9999px'
          }}
          transition={
            shouldReduceMotion || !hasMounted
              ? { duration: 0 }
              : {
                  type: 'spring',
                  stiffness: 280,
                  damping: 26,
                  mass: 0.65,
                  restDelta: 0.001
                }
          }
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none',
            backgroundColor: 'var(--accent)',
            zIndex: 10
          }}
          aria-hidden="true"
        />

        {/* Brand Monogram */}
        <a
          href="/"
          onClick={(e) => handleNavClick(e, 'top')}
          onMouseEnter={() => sound.playHover()}
          className="navbar-brand"
          title="Ayush Aryan Portfolio"
        >
          <span>Ayush</span>
          <span style={{ color: 'var(--accent)' }}>Aryan</span>
          {/* Spatial Anchor for the morphing indicator dot */}
          <span
            ref={logoDotAnchorRef}
            className="navbar-brand-dot-anchor"
            aria-hidden="true"
          />
        </a>

        {/* Section Navigation Links */}
        <nav ref={navRef} className="navbar-nav">
          <a
            href="/"
            onClick={(e) => handleNavClick(e, 'top')}
            onMouseEnter={() => sound.playHover()}
            className={`navbar-link ${currentView === 'home' ? 'active' : ''}`}
          >
            <span
              ref={(el) => (navItemRefs.current['home'] = el)}
              className="navbar-link-text"
            >
              Home
            </span>
          </a>
          <a
            href="/me"
            onClick={(e) => {
              e.preventDefault();
              sound.playClick();
              onNavigate?.('me');
            }}
            onMouseEnter={() => sound.playHover()}
            className={`navbar-link ${currentView === 'me' ? 'active' : ''}`}
          >
            <span
              ref={(el) => (navItemRefs.current['me'] = el)}
              className="navbar-link-text"
            >
              Me
            </span>
          </a>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              sound.playClick();
              onNavigate?.('about');
            }}
            onMouseEnter={() => sound.playHover()}
            className={`navbar-link ${currentView === 'about' ? 'active' : ''}`}
          >
            <span
              ref={(el) => (navItemRefs.current['about'] = el)}
              className="navbar-link-text"
            >
              About
            </span>
          </a>
          <a
            href="/skills"
            onClick={(e) => {
              e.preventDefault();
              sound.playClick();
              onNavigate?.('skills');
            }}
            onMouseEnter={() => sound.playHover()}
            className={`navbar-link ${currentView === 'skills' ? 'active' : ''}`}
          >
            <span
              ref={(el) => (navItemRefs.current['skills'] = el)}
              className="navbar-link-text"
            >
              Skills
            </span>
          </a>
          <a
            href="/support"
            onClick={(e) => {
              e.preventDefault();
              sound.playClick();
              onNavigate?.('support');
            }}
            onMouseEnter={() => sound.playHover()}
            className={`navbar-link ${currentView === 'support' ? 'active' : ''}`}
          >
            <span
              ref={(el) => (navItemRefs.current['support'] = el)}
              className="navbar-link-text"
            >
              Support
            </span>
          </a>
        </nav>

        {/* Right Control Cluster: Divider anchored cleanly beside action buttons */}
        <div className="navbar-controls">
          <div className="navbar-divider" />

          {/* Action Controls & Triggers */}
          <div className="navbar-actions">
          {/* Share Website Trigger */}
          <button
            type="button"
            data-share-trigger="true"
            onClick={() => {
              sound.playClick();
              onShare?.();
            }}
            onMouseEnter={() => sound.playHover()}
            className="btn-icon navbar-share-btn"
            style={{
              width: '32px',
              height: '32px',
              background: isShareOpen ? 'var(--accent-tint)' : 'var(--bg-muted)',
              borderColor: isShareOpen ? 'var(--accent-border)' : 'var(--border-secondary)',
              color: isShareOpen ? 'var(--accent)' : 'inherit'
            }}
            title={isShareOpen ? 'Close share menu' : 'Share website'}
            aria-label="Share website"
            aria-expanded={isShareOpen}
            aria-haspopup="dialog"
          >
            <Share2 size={15} />
          </button>

          {/* Search Trigger */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenCommand();
            }}
            onMouseEnter={() => sound.playHover()}
            className="btn-icon"
            style={{ width: '32px', height: '32px' }}
            title="Search (⌘K)"
            aria-label="Search"
          >
            <Search size={15} />
          </button>

          {/* Theme Quick Toggle */}
          <button
            onClick={toggleTheme}
            onMouseEnter={() => sound.playHover()}
            className="btn-icon theme-toggle-btn"
            style={{ width: '32px', height: '32px' }}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode (D)`}
            aria-label="Toggle color theme"
          >
            <span className={`theme-toggle-icon ${theme === 'dark' ? 'is-dark' : 'is-light'}`}>
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </span>
          </button>

          {/* Interface Customizer Modal Button */}
          <button
            type="button"
            data-settings-trigger="true"
            onClick={() => {
              sound.playClick();
              onToggleSettings();
            }}
            onMouseEnter={() => sound.playHover()}
            className="btn-icon"
            style={{
              width: '32px',
              height: '32px',
              background: isSettingsOpen ? 'var(--accent-tint)' : 'var(--bg-muted)',
              borderColor: isSettingsOpen ? 'var(--accent-border)' : 'var(--border-secondary)',
              color: isSettingsOpen ? 'var(--accent)' : 'inherit'
            }}
            title={isSettingsOpen ? 'Close interface customizer' : 'Open interface customizer'}
            aria-label={isSettingsOpen ? 'Close interface customizer' : 'Open interface customizer'}
            aria-expanded={isSettingsOpen}
          >
            <span
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '15px',
                height: '15px',
                pointerEvents: 'none'
              }}
              aria-hidden="true"
            >
              <motion.span
                initial={false}
                animate={
                  isSettingsOpen
                    ? { opacity: 0, rotate: shouldReduceMotion ? 0 : 90, scale: shouldReduceMotion ? 1 : 0.72 }
                    : { opacity: 1, rotate: 0, scale: 1 }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                }
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transformOrigin: 'center'
                }}
              >
                <Sliders size={15} />
              </motion.span>
              <motion.span
                initial={false}
                animate={
                  isSettingsOpen
                    ? { opacity: 1, rotate: 0, scale: 1 }
                    : { opacity: 0, rotate: shouldReduceMotion ? 0 : -90, scale: shouldReduceMotion ? 1 : 0.72 }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                }
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transformOrigin: 'center'
                }}
              >
                <X size={15} />
              </motion.span>
            </span>
          </button>
          </div>
        </div>
      </div>
    </header>
  );
}
