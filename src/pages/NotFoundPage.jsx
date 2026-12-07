import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { sound } from '../utils/soundEffects';
import { haptic } from '../utils/haptic';
import './NotFoundPage.css';

const DIGITS = ['4', '0', '4'];
const HOVER_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

// Shared optical parameters: soft magnetic attraction with smooth Gaussian decay
const MAGNETIC_SIGMA = 135;
const MAGNETIC_GAIN = 0.145;
const MAGNETIC_MAX_SHIFT = 14;
const SPOTLIGHT_RADIUS = 175;

const MAGNETIC_SPRING = { stiffness: 320, damping: 24, mass: 0.45 };
const SPOTLIGHT_SPRING = { stiffness: 460, damping: 36, mass: 0.3 };
const OPACITY_SPRING = { stiffness: 260, damping: 28 };

function computeMagneticOffset(dx, dy) {
  const distSq = dx * dx + dy * dy;
  const falloff = Math.exp(-distSq / (2 * MAGNETIC_SIGMA * MAGNETIC_SIGMA));
  const rawX = dx * MAGNETIC_GAIN * falloff;
  const rawY = dy * MAGNETIC_GAIN * falloff;
  const mag = Math.hypot(rawX, rawY);
  if (mag > MAGNETIC_MAX_SHIFT && mag > 0) {
    const scale = MAGNETIC_MAX_SHIFT / mag;
    return { x: rawX * scale, y: rawY * scale };
  }
  return { x: rawX, y: rawY };
}

export default function NotFoundPage({ onNavigate }) {
  const shouldReduceMotion = useReducedMotion();
  const [canHover, setCanHover] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(HOVER_POINTER_QUERY).matches;
  });

  const stageRef = useRef(null);
  const digitRefs = useRef([]);
  const digitCentersRef = useRef([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 }
  ]);

  // Unified stage-space pointer coordinates & smoothed spotlight
  const pointerX = useMotionValue(-999);
  const pointerY = useMotionValue(-999);
  const spotX = useSpring(pointerX, SPOTLIGHT_SPRING);
  const spotY = useSpring(pointerY, SPOTLIGHT_SPRING);
  const spotOpacity = useSpring(0, OPACITY_SPRING);

  // Per-digit magnetic MotionValues shared cleanly across BOTH base and spotlight layers
  const targetX0 = useMotionValue(0);
  const targetY0 = useMotionValue(0);
  const targetX1 = useMotionValue(0);
  const targetY1 = useMotionValue(0);
  const targetX2 = useMotionValue(0);
  const targetY2 = useMotionValue(0);

  const springX0 = useSpring(targetX0, MAGNETIC_SPRING);
  const springY0 = useSpring(targetY0, MAGNETIC_SPRING);
  const springX1 = useSpring(targetX1, MAGNETIC_SPRING);
  const springY1 = useSpring(targetY1, MAGNETIC_SPRING);
  const springX2 = useSpring(targetX2, MAGNETIC_SPRING);
  const springY2 = useSpring(targetY2, MAGNETIC_SPRING);

  const digitBindings = useMemo(
    () => [
      { tx: targetX0, ty: targetY0, sx: springX0, sy: springY0 },
      { tx: targetX1, ty: targetY1, sx: springX1, sy: springY1 },
      { tx: targetX2, ty: targetY2, sx: springX2, sy: springY2 }
    ],
    [
      targetX0,
      targetY0,
      springX0,
      springY0,
      targetX1,
      targetY1,
      springX1,
      springY1,
      targetX2,
      targetY2,
      springX2,
      springY2
    ]
  );

  const spotlightMask = useMotionTemplate`radial-gradient(${SPOTLIGHT_RADIUS}px circle at ${spotX}px ${spotY}px, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.85) 38%, rgba(0, 0, 0, 0) 100%)`;
  const spotlightHalo = useMotionTemplate`radial-gradient(${SPOTLIGHT_RADIUS + 65}px circle at ${spotX}px ${spotY}px, rgba(var(--accent-rgb), 0.16) 0%, rgba(var(--accent-rgb), 0.04) 48%, transparent 74%)`;

  const isInteractive = canHover && !shouldReduceMotion;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const prevTitle = document.title;
    document.title = 'Ayush Aryan // 404 Page Not Found';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Dynamically track pointer capability (hybrid devices switching mouse <-> touch)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(HOVER_POINTER_QUERY);
    const syncCapability = () => setCanHover(mql.matches);
    syncCapability();

    if (mql.addEventListener) {
      mql.addEventListener('change', syncCapability);
      return () => mql.removeEventListener('change', syncCapability);
    }
    mql.addListener(syncCapability);
    return () => mql.removeListener(syncCapability);
  }, []);

  // Keep cached resting digit centers synchronized across resize & font changes
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const measureCenters = () => {
      const stageRect = stageEl.getBoundingClientRect();
      digitCentersRef.current = DIGITS.map((_, idx) => {
        const el = digitRefs.current[idx];
        const binding = digitBindings[idx];
        if (!el) return { x: 0, y: 0 };
        const rect = el.getBoundingClientRect();
        return {
          x: rect.left - stageRect.left + rect.width / 2 - binding.sx.get(),
          y: rect.top - stageRect.top + rect.height / 2 - binding.sy.get()
        };
      });
    };

    measureCenters();

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measureCenters);
      resizeObserver.observe(stageEl);
    }
    window.addEventListener('resize', measureCenters, { passive: true });
    document.fonts?.ready?.then?.(measureCenters);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measureCenters);
    };
  }, [digitBindings]);

  // Reset springs cleanly whenever interactivity turns off
  useEffect(() => {
    if (isInteractive) return;
    spotOpacity.set(0);
    for (const binding of digitBindings) {
      binding.tx.set(0);
      binding.ty.set(0);
    }
  }, [isInteractive, spotOpacity, digitBindings]);

  const applyPointerToStage = (clientX, clientY, isEntry = false) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const rect = stageEl.getBoundingClientRect();
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;

    if (isEntry && spotOpacity.get() < 0.05) {
      pointerX.jump(relX);
      pointerY.jump(relY);
      spotX.jump(relX);
      spotY.jump(relY);
    } else {
      pointerX.set(relX);
      pointerY.set(relY);
    }

    spotOpacity.set(1);

    const centers = digitCentersRef.current;
    for (let i = 0; i < centers.length; i++) {
      const { x: cx, y: cy } = centers[i];
      const offset = computeMagneticOffset(relX - cx, relY - cy);
      digitBindings[i].tx.set(offset.x);
      digitBindings[i].ty.set(offset.y);
    }
  };

  const handlePointerEnter = (e) => {
    if (!isInteractive || e.pointerType === 'touch') return;
    applyPointerToStage(e.clientX, e.clientY, true);
  };

  const handlePointerMove = (e) => {
    if (!isInteractive || e.pointerType === 'touch') return;
    applyPointerToStage(e.clientX, e.clientY, false);
  };

  const handlePointerLeave = () => {
    if (!isInteractive) return;
    spotOpacity.set(0);
    for (const binding of digitBindings) {
      binding.tx.set(0);
      binding.ty.set(0);
    }
  };

  const handleGoHome = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    haptic(25);
    sound.playClick();
    onNavigate?.('home');
  };

  const handleExploreWork = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    haptic(25);
    sound.playClick();
    onNavigate?.('home', 'work');
  };

  return (
    <section className="not-found-page" aria-labelledby="not-found-title">
      <div className="container not-found-inner">
        <div className="not-found-eyebrow">
          <span className="not-found-status-dot" aria-hidden="true" />
          <span>ERR_404 · Route Not Found</span>
        </div>

        {/* Combined Spotlight + Magnetic Interactive 404 Stage */}
        <div
          ref={stageRef}
          className={`not-found-code-stage ${isInteractive ? 'is-interactive' : 'is-static'}`}
          role="img"
          aria-label="404"
          onPointerEnter={isInteractive ? handlePointerEnter : undefined}
          onPointerMove={isInteractive ? handlePointerMove : undefined}
          onPointerLeave={isInteractive ? handlePointerLeave : undefined}
        >
          {/* Ambient radial light aura tracked by same spotlight springs */}
          {isInteractive && (
            <motion.div
              className="not-found-spotlight-halo"
              aria-hidden="true"
              style={{
                opacity: spotOpacity,
                background: spotlightHalo
              }}
            />
          )}

          {/* Layer 1: Subdued base typography (or clean static contrast on touch / reduced motion) */}
          <div className="not-found-code-layer is-base" aria-hidden="true">
            {DIGITS.map((digit, idx) => (
              <motion.span
                key={`base-${idx}`}
                ref={(el) => {
                  digitRefs.current[idx] = el;
                }}
                className="not-found-digit"
                style={
                  isInteractive
                    ? { x: digitBindings[idx].sx, y: digitBindings[idx].sy }
                    : undefined
                }
              >
                {digit}
              </motion.span>
            ))}
          </div>

          {/* Layer 2: Spotlight-revealed bright numerals bound to IDENTICAL per-digit MotionValues */}
          {isInteractive && (
            <motion.div
              className="not-found-code-layer is-lit"
              aria-hidden="true"
              style={{
                opacity: spotOpacity,
                maskImage: spotlightMask,
                WebkitMaskImage: spotlightMask
              }}
            >
              {DIGITS.map((digit, idx) => (
                <motion.span
                  key={`lit-${idx}`}
                  className="not-found-digit is-lit"
                  style={{ x: digitBindings[idx].sx, y: digitBindings[idx].sy }}
                >
                  {digit}
                </motion.span>
              ))}
            </motion.div>
          )}
        </div>

        <h1 id="not-found-title" className="not-found-heading">
          Page Not Found
        </h1>

        <p className="not-found-description">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>

        <div className="not-found-actions">
          <a href="/" className="btn-primary not-found-action-btn" onClick={handleGoHome}>
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </a>
          <a href="/#work" className="btn-secondary not-found-action-btn" onClick={handleExploreWork}>
            <span>Explore Work</span>
            <ArrowRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
