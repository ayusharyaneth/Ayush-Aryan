import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import './CascadePageTransition.css';

const MOBILE_MEDIA_QUERY = '(max-width: 720px)';

const DEFAULT_GLASS_STROKE = ['var(--accent)'];

/**
 * CascadePageTransition (Adapted faithfully from supplied TSX reference)
 * Strictly mobile-only (<= 720px); swaps page content at peak covered state.
 */
export default function CascadePageTransition({
  trigger = 0,
  onViewSwap,
  className = '',
  panelClassName = '',
  columns = 14,
  colors = null,
  duration = 0.55,
  staggerDelay = 0.035,
  ease = [0.76, 0, 0.24, 1],
  direction = 'top',
  exitOpposite = true,
  mode = 'in-to-out',
  showLeadingStroke = true,
  showTrailingStroke = false,
  strokeWidth = 2,
  leadingStrokeColors = DEFAULT_GLASS_STROKE,
  trailingStrokeColors = DEFAULT_GLASS_STROKE,
  mobileOnly = true
}) {
  const shouldReduceMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(() => {
    if (!mobileOnly) return true;
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  });
  const [transitionState, setTransitionState] = useState('idle');
  const onViewSwapRef = useRef(onViewSwap);
  const swapDoneForTriggerRef = useRef(0);

  useEffect(() => {
    onViewSwapRef.current = onViewSwap;
  }, [onViewSwap]);

  // Monitor viewport breakpoint so resizing to desktop aborts curtain safely and flushes pending swap
  useEffect(() => {
    if (!mobileOnly || typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleMatchChange = () => {
      const matches = mql.matches;
      setIsMobile(matches);
      if (!matches) {
        if (trigger > 0 && swapDoneForTriggerRef.current !== trigger) {
          swapDoneForTriggerRef.current = trigger;
          onViewSwapRef.current?.();
        }
        setTransitionState('idle');
      }
    };
    handleMatchChange();

    if (mql.addEventListener) {
      mql.addEventListener('change', handleMatchChange);
      return () => mql.removeEventListener('change', handleMatchChange);
    }
    mql.addListener(handleMatchChange);
    return () => mql.removeListener(handleMatchChange);
  }, [mobileOnly, trigger]);

  useEffect(() => {
    if (trigger <= 0) return;

    if (!isMobile || shouldReduceMotion) {
      if (swapDoneForTriggerRef.current !== trigger) {
        swapDoneForTriggerRef.current = trigger;
        onViewSwapRef.current?.();
      }
      return;
    }

    const enterTimeout = setTimeout(() => setTransitionState('entering'), 0);

    const maxMultiplier = Math.floor((columns - 1) / 2);
    const maxStagger = maxMultiplier * staggerDelay;
    const totalAnimationTime = (duration + maxStagger) * 1000;

    const coverTimeout = setTimeout(() => {
      if (swapDoneForTriggerRef.current !== trigger) {
        swapDoneForTriggerRef.current = trigger;
        onViewSwapRef.current?.();
      }
      setTransitionState('covered');
    }, totalAnimationTime);

    const exitTimeout = setTimeout(() => {
      setTransitionState('exiting');
    }, totalAnimationTime + 200);

    const idleTimeout = setTimeout(() => {
      setTransitionState('idle');
    }, totalAnimationTime * 2 + 200);

    return () => {
      clearTimeout(enterTimeout);
      clearTimeout(coverTimeout);
      clearTimeout(exitTimeout);
      clearTimeout(idleTimeout);
    };
  }, [trigger, columns, duration, staggerDelay, isMobile, shouldReduceMotion]);

  if (!isMobile || shouldReduceMotion || transitionState === 'idle') {
    return null;
  }

  const isVertical = direction === 'top' || direction === 'bottom';
  const isOutToIn = mode === 'out-to-in';

  const getTransform = (state) => {
    if (isVertical) {
      const isEnterBottom = direction === 'bottom';
      if (state === 'enter') {
        return { y: isEnterBottom ? '100%' : '-100%', x: '0%' };
      }
      return exitOpposite
        ? { y: isEnterBottom ? '-100%' : '100%', x: '0%' }
        : { y: isEnterBottom ? '100%' : '-100%', x: '0%' };
    }

    const isEnterRight = direction === 'right';
    if (state === 'enter') {
      return { x: isEnterRight ? '100%' : '-100%', y: '0%' };
    }
    return exitOpposite
      ? { x: isEnterRight ? '-100%' : '100%', y: '0%' }
      : { x: isEnterRight ? '100%' : '-100%', y: '0%' };
  };

  const panels = Array.from({ length: columns }, (_, i) => i);
  const hasCustomColors = Array.isArray(colors) && colors.length > 0;
  const isCoveredOrEntering =
    transitionState === 'entering' || transitionState === 'covered';

  return (
    <div
      key={trigger}
      className={`cascade-page-transition ${isVertical ? 'is-vertical' : 'is-horizontal'} ${className}`.trim()}
      aria-hidden="true"
    >
      {panels.map((i) => {
        const centerIndex = (columns - 1) / 2;
        const distanceFromCenter = Math.abs(i - centerIndex);
        const minDistance = columns % 2 === 0 ? 0.5 : 0;
        const delayMultiplier = distanceFromCenter - minDistance;
        const maxMultiplier = Math.floor((columns - 1) / 2);
        const finalDelayMultiplier = isOutToIn
          ? maxMultiplier - delayMultiplier
          : delayMultiplier;

        const delay = Math.max(0, finalDelayMultiplier * staggerDelay);
        const customColor = hasCustomColors ? colors[i % colors.length] : null;

        const leadingColor =
          leadingStrokeColors && leadingStrokeColors.length > 0
            ? leadingStrokeColors[i % leadingStrokeColors.length]
            : null;

        const trailingColor =
          trailingStrokeColors && trailingStrokeColors.length > 0
            ? trailingStrokeColors[i % trailingStrokeColors.length]
            : null;

        const initialPos = getTransform('enter');
        const targetPos = isCoveredOrEntering
          ? { x: '0%', y: '0%' }
          : getTransform('exit');

        return (
          <motion.div
            key={i}
            initial={initialPos}
            animate={targetPos}
            transition={{
              duration,
              ease,
              delay
            }}
            className={`cascade-transition-panel ${!hasCustomColors ? 'cascade-glass-panel' : ''} ${isCoveredOrEntering ? 'is-blocking' : ''} ${panelClassName}`.trim()}
            style={{
              ...(customColor
                ? {
                    backgroundColor: customColor,
                    width: isVertical ? `calc(${100 / columns}% + 0.5px)` : '100%',
                    height: isVertical ? '100%' : `calc(${100 / columns}% + 0.5px)`,
                    marginLeft: isVertical && i > 0 ? '-0.2px' : '0px',
                    marginTop: !isVertical && i > 0 ? '-0.2px' : '0px'
                  }
                : {
                    width: isVertical ? `${100 / columns}%` : '100%',
                    height: isVertical ? '100%' : `${100 / columns}%`
                  })
            }}
          >
            {showLeadingStroke && leadingColor && (
              <div
                className={`cascade-transition-stroke cascade-stroke-leading is-${direction}`}
                style={{
                  backgroundColor: leadingColor,
                  ...(isVertical ? { height: strokeWidth } : { width: strokeWidth })
                }}
              />
            )}

            {showTrailingStroke && trailingColor && (
              <div
                className={`cascade-transition-stroke cascade-stroke-trailing is-${direction}`}
                style={{
                  backgroundColor: trailingColor,
                  ...(isVertical ? { height: strokeWidth } : { width: strokeWidth })
                }}
              />
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
