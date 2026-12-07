import React, { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_BLUR,
  DEFAULT_PERSPECTIVE,
  DEFAULT_RETURN_MS,
  createFolio
} from '../../utils/folioEngine';

const MOBILE_MEDIA_QUERY = '(max-width: 720px)';
const COARSE_TOUCH_QUERY = '(hover: none) and (pointer: coarse)';

function isMobileOrTouchViewport() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.matchMedia(MOBILE_MEDIA_QUERY).matches ||
    window.matchMedia(COARSE_TOUCH_QUERY).matches
  );
}

/**
 * Folio (23rd.dev): Tilts page content proportionally in 3D perspective while scrolling
 * on desktop viewports, and springs cleanly back flat once scrolling becomes idle.
 * Disabled on mobile/touch viewports to preserve 1:1 native touch scroll smoothness.
 */
export default function Folio({
  className = '',
  children,
  blur = DEFAULT_BLUR,
  perspective = DEFAULT_PERSPECTIVE,
  returnMs = DEFAULT_RETURN_MS,
  windowScroll = false,
  contentSelector = '[data-folio-page]',
  label = 'Tilting page',
  demoId
}) {
  const scrollerRef = useRef(null);
  const planeRef = useRef(null);
  const instanceRef = useRef(null);
  const initialOptionsRef = useRef({ blur, perspective, returnMs });
  const [isMobileOrTouch, setIsMobileOrTouch] = useState(isMobileOrTouchViewport);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mobileMql = window.matchMedia(MOBILE_MEDIA_QUERY);
    const touchMql = window.matchMedia(COARSE_TOUCH_QUERY);
    const syncViewport = () => setIsMobileOrTouch(mobileMql.matches || touchMql.matches);
    syncViewport();

    if (mobileMql.addEventListener && touchMql.addEventListener) {
      mobileMql.addEventListener('change', syncViewport);
      touchMql.addEventListener('change', syncViewport);
      return () => {
        mobileMql.removeEventListener('change', syncViewport);
        touchMql.removeEventListener('change', syncViewport);
      };
    }
    mobileMql.addListener?.(syncViewport);
    touchMql.addListener?.(syncViewport);
    return () => {
      mobileMql.removeListener?.(syncViewport);
      touchMql.removeListener?.(syncViewport);
    };
  }, []);

  useEffect(() => {
    if (windowScroll && isMobileOrTouch) {
      instanceRef.current?.destroy();
      instanceRef.current = null;
      return undefined;
    }

    const scroller = windowScroll ? window : scrollerRef.current;
    const plane = windowScroll ? document.querySelector(contentSelector) : planeRef.current;
    if (!scroller || !plane) return undefined;

    const opts = initialOptionsRef.current;
    instanceRef.current = createFolio({
      plane,
      scroller,
      demoId,
      blur: opts.blur,
      perspective: opts.perspective,
      returnMs: opts.returnMs
    });

    return () => {
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [windowScroll, contentSelector, demoId, isMobileOrTouch]);

  useEffect(() => {
    initialOptionsRef.current = { blur, perspective, returnMs };
    instanceRef.current?.setOptions({ blur, perspective, returnMs });
  }, [blur, perspective, returnMs]);

  if (windowScroll) return null;

  return (
    <div
      ref={scrollerRef}
      data-slot="folio"
      data-folio-demo={demoId}
      className={className}
      style={{ position: 'relative', height: '100%', overflowX: 'hidden', overflowY: 'auto' }}
    >
      <div
        ref={planeRef}
        data-slot="folio-plane"
        aria-label={label}
        style={{ position: 'relative', minHeight: '100%', overflowX: 'clip' }}
      >
        {children}
      </div>
    </div>
  );
}
