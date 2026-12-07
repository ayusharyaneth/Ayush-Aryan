import React, { useEffect, useRef } from 'react';
import {
  DEFAULT_BLUR,
  DEFAULT_PERSPECTIVE,
  DEFAULT_RETURN_MS,
  createFolio
} from '../../utils/folioEngine';

/**
 * Folio (23rd.dev): Tilts page content proportionally in 3D perspective while scrolling
 * with subtle edge blur, and springs cleanly back flat once scrolling becomes idle.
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

  useEffect(() => {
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
  }, [windowScroll, contentSelector, demoId]);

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
