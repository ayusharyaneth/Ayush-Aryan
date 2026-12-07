export const FOLIO_PLAY = 'folio:play';
export const FOLIO_IDLE_MS = 200;

export const DEFAULT_BLUR = 4;
export const DEFAULT_PERSPECTIVE = 1000;
export const DEFAULT_RETURN_MS = 520;

const TILT_PEAK = 16;
const MIN_PERSPECTIVE = 1000;
const VEL_REF = 2.4;
const WHEEL_REF = 110;
const WHEEL_VEL_REF = 1.1;
const WHEEL_GESTURE_GAP_MS = 150;
const WHEEL_SCROLL_LOCK_MS = 64;
const END_SLACK_PX = 8;
const SPRING_IN = { stiffness: 72, damping: 22 };
const SPRING_OUT = { stiffness: 42, damping: 18 };

function createSpring(onChange) {
  let current = 0;
  let target = 0;
  let velocity = 0;
  let raf = 0;
  let lastTime = 0;
  let stiffness = SPRING_IN.stiffness;
  let damping = SPRING_IN.damping;

  function integrate(dt) {
    const accel = -stiffness * (current - target) - damping * velocity;
    velocity += accel * dt;
    current += velocity * dt;
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    let remaining = Math.min((now - lastTime) / 1000, 0.048);
    lastTime = now;
    const step = 1 / 60;
    while (remaining > 0) {
      integrate(Math.min(step, remaining));
      remaining -= step;
    }
    const settled = Math.abs(current - target) < 0.03 && Math.abs(velocity) < 0.03;
    if (settled) {
      current = target;
      velocity = 0;
      raf = 0;
      lastTime = 0;
      onChange(current);
      return;
    }
    onChange(current);
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (!raf) {
      lastTime = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  return {
    set(value) {
      target = value;
      if (value === 0) {
        stiffness = SPRING_OUT.stiffness;
        damping = SPRING_OUT.damping;
      } else {
        stiffness = SPRING_IN.stiffness;
        damping = SPRING_IN.damping;
      }
      if (Math.abs(current - target) < 0.03 && Math.abs(velocity) < 0.03) {
        current = target;
        velocity = 0;
        onChange(current);
        return;
      }
      start();
    },
    get() {
      return current;
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

function isWindow(scroller) {
  return scroller === window;
}

function readScrollTop(scroller) {
  return isWindow(scroller)
    ? window.scrollY || document.documentElement.scrollTop || 0
    : scroller.scrollTop;
}

function viewHeightOf(scroller) {
  return isWindow(scroller) ? window.innerHeight : scroller.clientHeight;
}

function maxScroll(scroller) {
  if (isWindow(scroller)) {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  return Math.max(0, scroller.scrollHeight - scroller.clientHeight);
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

function clampSigned(n) {
  return Math.max(-1, Math.min(1, n));
}

function remainingScroll(scroller) {
  return Math.max(0, maxScroll(scroller) - readScrollTop(scroller));
}

function endFade(scroller) {
  const left = remainingScroll(scroller);
  if (left <= END_SLACK_PX) return 0;
  const zone = Math.max(96, viewHeightOf(scroller) * 0.4);
  return clamp01((left - END_SLACK_PX) / zone);
}

function startFade(scroller) {
  const top = readScrollTop(scroller);
  if (top <= END_SLACK_PX) return 0;
  const zone = Math.max(96, viewHeightOf(scroller) * 0.4);
  return clamp01((top - END_SLACK_PX) / zone);
}

/** Map scroll delta to a signed -1..1 lean. Positive = scrolling down. */
export function leanFromDelta(deltaPx, ref = WHEEL_REF) {
  return clampSigned(deltaPx / ref);
}

function tiltAngle(impulse, peak = TILT_PEAK) {
  const mag = Math.min(1, Math.abs(impulse));
  const floorDeg = Math.min(5, peak * 0.35);
  const deg = mag * mag * (peak - floorDeg) + mag * floorDeg;
  return deg * Math.sign(impulse || 1);
}

function hingeY(scroller, plane, tilt) {
  const vh = viewHeightOf(scroller);
  const localViewTop = readScrollTop(scroller) - plane.offsetTop;
  if (Math.abs(tilt) < 0.35) return localViewTop + vh * 0.5;
  return tilt > 0 ? localViewTop + vh : localViewTop;
}

function ensureBlurVeil(plane) {
  let veil = plane.querySelector("[data-slot='folio-blur-veil']");
  if (!veil) {
    if (getComputedStyle(plane).position === 'static') {
      plane.style.position = 'relative';
      plane.dataset.folioPositioned = '';
    }
    veil = document.createElement('div');
    veil.dataset.slot = 'folio-blur-veil';
    veil.setAttribute('aria-hidden', 'true');
    plane.appendChild(veil);
  }
  return veil;
}

export function applyFolioFrame(
  plane,
  tilt,
  options = {},
  reducedMotion = false,
  originY,
  veilBounds = null
) {
  const blur = Math.max(0, options.blur ?? DEFAULT_BLUR);
  const perspective = Math.max(MIN_PERSPECTIVE, options.perspective ?? DEFAULT_PERSPECTIVE);
  const peak = options.peak ?? TILT_PEAK;
  const angle = reducedMotion ? 0 : tilt;
  const amount = Math.min(1, Math.abs(angle) / Math.max(1, peak));
  const blurPx = reducedMotion ? 0 : amount * blur;

  if (Math.abs(angle) < 0.02) {
    plane.style.transform = '';
    plane.style.transformOrigin = '';
    plane.style.backfaceVisibility = '';
    plane.style.filter = '';
    plane.style.willChange = 'auto';
    const existingVeil = plane.querySelector("[data-slot='folio-blur-veil']");
    if (existingVeil) existingVeil.style.display = 'none';
    return;
  }

  plane.style.transformOrigin =
    originY !== undefined
      ? `50% ${originY.toFixed(1)}px`
      : Math.abs(angle) < 0.35
        ? '50% 50%'
        : angle > 0
          ? '50% 100%'
          : '50% 0%';
  plane.style.backfaceVisibility = 'hidden';
  plane.style.transform = `perspective(${perspective}px) rotateX(${angle}deg)`;
  plane.style.filter = 'none';

  const veil = ensureBlurVeil(plane);
  if (blurPx < 0.08) {
    veil.style.cssText = 'display:none';
  } else {
    const ramp =
      angle >= 0
        ? 'linear-gradient(to top, transparent 0%, transparent 40%, black 100%)'
        : 'linear-gradient(to bottom, transparent 0%, transparent 40%, black 100%)';
    const posStyles = veilBounds
      ? [
          `top:${Math.max(0, veilBounds.top).toFixed(1)}px`,
          'left:0',
          'right:0',
          `height:${Math.max(0, veilBounds.height).toFixed(1)}px`
        ]
      : ['inset:0'];

    veil.style.cssText = [
      'pointer-events:none',
      'position:absolute',
      ...posStyles,
      'z-index:2',
      `backdrop-filter:blur(${blurPx.toFixed(2)}px)`,
      `-webkit-backdrop-filter:blur(${blurPx.toFixed(2)}px)`,
      `mask-image:${ramp}`,
      `-webkit-mask-image:${ramp}`
    ].join(';');
  }

  plane.style.willChange = Math.abs(angle) > 0.08 ? 'transform' : 'auto';
}

export function createFolio(options) {
  const runtime = {
    blur: options.blur,
    perspective: options.perspective,
    returnMs: options.returnMs
  };

  let reduced = false;
  let playing = false;
  let destroyed = false;
  let lastTop = readScrollTop(options.scroller);
  let lastTime = performance.now();
  let lastWheelAt = 0;
  let wheelVel = 0;
  let impulse = 0;
  let gate = 1;
  let gateFrom = 1;
  let gateTarget = 1;
  let gateT0 = 0;
  let gateRaf = 0;
  let idleTimer = null;

  const getPeak = () => TILT_PEAK;

  const paint = (tilt) => {
    const localViewTop = Math.max(0, readScrollTop(options.scroller) - options.plane.offsetTop);
    const vh = viewHeightOf(options.scroller);
    const veilBounds = isWindow(options.scroller) ? { top: localViewTop, height: vh } : null;

    applyFolioFrame(
      options.plane,
      tilt,
      { ...runtime, peak: getPeak() },
      reduced,
      hingeY(options.scroller, options.plane, tilt),
      veilBounds
    );
  };

  const spring = createSpring(paint);

  const mobileMql = window.matchMedia?.('(max-width: 720px)');
  const touchMql = window.matchMedia?.('(hover: none) and (pointer: coarse)');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const applyReduce = () => {
    const mobileDisabled = Boolean(
      isWindow(options.scroller) && (mobileMql?.matches || touchMql?.matches)
    );
    reduced = (media.matches || mobileDisabled) && !playing;
    if (reduced) {
      impulse = 0;
      gate = 1;
      spring.set(0);
      paint(0);
    }
  };
  applyReduce();
  media.addEventListener('change', applyReduce);
  mobileMql?.addEventListener?.('change', applyReduce);
  touchMql?.addEventListener?.('change', applyReduce);

  function getReturnMs() {
    return Math.max(0, runtime.returnMs ?? DEFAULT_RETURN_MS);
  }

  function sampleGate(now = performance.now()) {
    const ms = getReturnMs();
    if (ms <= 0) {
      gate = gateTarget;
      return gate;
    }
    const t = Math.min(1, (now - gateT0) / ms);
    const e = t * t * (3 - 2 * t);
    gate = gateFrom + (gateTarget - gateFrom) * e;
    return gate;
  }

  function goGate(to) {
    if (to === 0) {
      gate = 0;
      gateFrom = 0;
      gateTarget = 0;
      if (gateRaf) cancelAnimationFrame(gateRaf);
      gateRaf = 0;
      return;
    }
    if (gateTarget !== 1) {
      gateFrom = sampleGate();
      gateTarget = 1;
      gateT0 = performance.now();
    }
    if (gate >= 0.999) {
      gate = 1;
      if (gateRaf) cancelAnimationFrame(gateRaf);
      gateRaf = 0;
      return;
    }
    if (gateRaf) return;
    const tick = (now) => {
      sampleGate(now);
      applyLean();
      if (gateTarget === 1 && gate < 0.999) {
        gateRaf = requestAnimationFrame(tick);
      } else {
        if (gateTarget === 1) gate = 1;
        gateRaf = 0;
      }
    };
    gateRaf = requestAnimationFrame(tick);
  }

  function applyLean(leavingEdge = false) {
    if (reduced) {
      spring.set(0);
      return;
    }
    const peak = getPeak();
    if (playing) {
      spring.set(tiltAngle(impulse || 1, peak));
      return;
    }
    const down = impulse >= 0;
    const fade = leavingEdge
      ? 1
      : down
        ? endFade(options.scroller)
        : startFade(options.scroller);
    if (fade <= 0.02) {
      goGate(0);
      impulse = 0;
      spring.set(0);
      return;
    }
    goGate(1);
    const g = sampleGate();
    spring.set(tiltAngle(impulse * fade * g, peak));
  }

  function lean(amount, leavingEdge = false) {
    if (reduced) return;
    const next = clampSigned(amount);
    const nextSign = Math.sign(next);
    const prevSign = Math.sign(impulse);
    if (nextSign !== 0 && prevSign !== 0 && nextSign !== prevSign) {
      impulse = next;
    } else {
      const dir = nextSign || prevSign || 1;
      const mag = Math.max(
        Math.abs(next),
        Math.abs(impulse) * 0.62 + Math.abs(next) * 0.38
      );
      impulse = mag * dir;
    }
    applyLean(leavingEdge);
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      impulse = 0;
      if (!playing) spring.set(0);
    }, FOLIO_IDLE_MS);
  }

  const onWheel = (event) => {
    if (playing || reduced) return;
    if (
      event.target instanceof Element &&
      event.target.closest('[role="dialog"], [data-lenis-prevent], [data-lenis-prevent-wheel]')
    ) {
      return;
    }
    const dy =
      event.deltaMode === 1
        ? event.deltaY * 16
        : event.deltaMode === 2
          ? event.deltaY * viewHeightOf(options.scroller)
          : event.deltaY;
    if (!dy) return;

    const now = performance.now();
    const gap = now - lastWheelAt;
    const speed = dy / Math.min(50, Math.max(8, gap));
    wheelVel = gap > WHEEL_GESTURE_GAP_MS ? speed : wheelVel * 0.6 + speed * 0.4;
    lastWheelAt = now;

    const atEnd = endFade(options.scroller) <= 0.02;
    const atStart = startFade(options.scroller) <= 0.02;
    const leavingEnd = atEnd && dy < 0;
    const leavingStart = atStart && dy > 0;
    if ((atEnd && !leavingEnd) || (atStart && !leavingStart)) {
      goGate(0);
      impulse = 0;
      spring.set(0);
      return;
    }
    lean(clampSigned(wheelVel / WHEEL_VEL_REF), leavingEnd || leavingStart);
  };

  const onScroll = () => {
    const now = performance.now();
    const top = readScrollTop(options.scroller);
    const dt = Math.max(8, now - lastTime);
    const vel = (top - lastTop) / dt;
    lastTop = top;
    lastTime = now;
    if (playing) {
      applyLean();
      return;
    }
    const atEnd = endFade(options.scroller) <= 0.02;
    const atStart = startFade(options.scroller) <= 0.02;
    if (atEnd && vel >= 0) {
      goGate(0);
      impulse = 0;
      spring.set(0);
      return;
    }
    if (atStart && vel <= 0) {
      goGate(0);
      impulse = 0;
      spring.set(0);
      return;
    }
    if (now - lastWheelAt < WHEEL_SCROLL_LOCK_MS) {
      applyLean(atEnd || atStart);
      return;
    }
    lean(clampSigned(vel / VEL_REF), (atEnd && vel < 0) || (atStart && vel > 0));
  };

  const wheelTarget = isWindow(options.scroller) ? window : options.scroller;
  wheelTarget.addEventListener('wheel', onWheel, { passive: true });
  options.scroller.addEventListener('scroll', onScroll, { passive: true });
  const onResize = () => paint(spring.get());
  window.addEventListener('resize', onResize, { passive: true });

  paint(0);

  return {
    setOptions(next) {
      if (next.blur !== undefined) runtime.blur = next.blur;
      if (next.perspective !== undefined) runtime.perspective = next.perspective;
      if (next.returnMs !== undefined) runtime.returnMs = next.returnMs;
      paint(spring.get());
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      playing = false;
      if (idleTimer) clearTimeout(idleTimer);
      if (gateRaf) cancelAnimationFrame(gateRaf);
      spring.destroy();
      options.plane.querySelector("[data-slot='folio-blur-veil']")?.remove();
      media.removeEventListener('change', applyReduce);
      mobileMql?.removeEventListener?.('change', applyReduce);
      touchMql?.removeEventListener?.('change', applyReduce);
      wheelTarget.removeEventListener('wheel', onWheel);
      options.scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      options.plane.style.transform = '';
      options.plane.style.filter = '';
      options.plane.style.willChange = '';
      options.plane.style.backfaceVisibility = '';
      options.plane.style.transformOrigin = '';
      if ('folioPositioned' in options.plane.dataset) {
        options.plane.style.position = '';
        delete options.plane.dataset.folioPositioned;
      }
    }
  };
}
