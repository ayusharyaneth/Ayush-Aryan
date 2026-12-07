import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity
} from 'motion/react';
import { sound } from '../../utils/soundEffects';
import './DesktopHoverImageList.css';

const PREVIEW_WIDTH = 360;
const PREVIEW_HEIGHT = 180;
const POINTER_OFFSET_X = 28;
const VIEWPORT_MARGIN = 16;
const TOP_CLEARANCE = 76;

const getPreviewImageUrl = (url, width = 800, quality = 80) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

function computeClampedPreviewPos(clientX, clientY) {
  if (typeof window === 'undefined') {
    return { x: clientX + POINTER_OFFSET_X, y: clientY - PREVIEW_HEIGHT / 2 };
  }

  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - PREVIEW_WIDTH - VIEWPORT_MARGIN);
  const preferredRight = clientX + POINTER_OFFSET_X;
  const x =
    preferredRight <= maxX
      ? preferredRight
      : Math.max(VIEWPORT_MARGIN, clientX - PREVIEW_WIDTH - POINTER_OFFSET_X);

  const maxY = Math.max(TOP_CLEARANCE, window.innerHeight - PREVIEW_HEIGHT - VIEWPORT_MARGIN);
  const y = Math.min(maxY, Math.max(TOP_CLEARANCE, clientY - PREVIEW_HEIGHT / 2));

  return { x, y };
}

/**
 * DesktopHoverImageList
 * Desktop-only (> 720px) vertical project list combining Aceternity Hover Image Links
 * (spring trailing preview + velocity tilt) with ObsidianUI smooth image reel switching.
 */
export default function DesktopHoverImageList({ projects = [], onSelectProject }) {
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(-1);
  const [failedIds, setFailedIds] = useState({});
  const activeIndexRef = useRef(-1);

  const rawX = useMotionValue(-9999);
  const rawY = useMotionValue(-9999);
  const smoothX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.55 });
  const smoothY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.55 });

  const velocityX = useVelocity(smoothX);
  const rawRotate = useTransform(velocityX, [-1100, 0, 1100], [-9, 0, 9], { clamp: true });
  const smoothRotate = useSpring(rawRotate, { stiffness: 220, damping: 20 });

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const hidePreview = useCallback(() => {
    activeIndexRef.current = -1;
    setActiveIndex(-1);
  }, []);

  // Dismiss lingering preview on window scroll or window blur
  useEffect(() => {
    if (activeIndex < 0 || typeof window === 'undefined') return;

    window.addEventListener('scroll', hidePreview, { passive: true });
    window.addEventListener('blur', hidePreview);
    return () => {
      window.removeEventListener('scroll', hidePreview);
      window.removeEventListener('blur', hidePreview);
    };
  }, [activeIndex, hidePreview]);

  const syncPointerPosition = useCallback(
    (clientX, clientY, immediate = false) => {
      const next = computeClampedPreviewPos(clientX, clientY);
      if (immediate || shouldReduceMotion) {
        rawX.jump(next.x);
        rawY.jump(next.y);
        smoothX.jump(next.x);
        smoothY.jump(next.y);
      } else {
        rawX.set(next.x);
        rawY.set(next.y);
      }
    },
    [rawX, rawY, smoothX, smoothY, shouldReduceMotion]
  );

  const handleRowPointerEnter = (e, index) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    sound.playHover();
    const wasInactive = activeIndexRef.current < 0;
    syncPointerPosition(e.clientX, e.clientY, wasInactive);
    activeIndexRef.current = index;
    setActiveIndex(index);
  };

  const handleListPointerMove = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (activeIndexRef.current < 0) return;
    syncPointerPosition(e.clientX, e.clientY, false);
  };

  const handleRowClick = (project) => {
    hidePreview();
    sound.playPop();
    onSelectProject?.(project);
  };

  const safeActiveIndex = activeIndex >= 0 && activeIndex < projects.length ? activeIndex : -1;
  const activeProject = safeActiveIndex >= 0 ? projects[safeActiveIndex] : null;
  const shouldShowPreview = Boolean(
    activeProject && activeProject.image && !failedIds[activeProject.id]
  );

  const previewOverlay = (
    <div className="desktop-hover-preview-portal" aria-hidden="true">
      <AnimatePresence>
        {shouldShowPreview && (
          <motion.div
            key="desktop-hover-floating-preview"
            style={{
              x: shouldReduceMotion ? rawX : smoothX,
              y: shouldReduceMotion ? rawY : smoothY,
              rotate: shouldReduceMotion ? 0 : smoothRotate
            }}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.84 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.86 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            className="desktop-hover-preview-card"
          >
            <div className="desktop-hover-preview-stage">
              <div
                className="desktop-hover-preview-reel"
                style={{
                  transform: `translate3d(0, -${Math.max(0, safeActiveIndex) * 100}%, 0)`
                }}
              >
                {projects.map((project) => (
                  <div key={project.id} className="desktop-hover-preview-slide">
                    {!failedIds[project.id] && project.image ? (
                      <img
                        src={getPreviewImageUrl(project.image, 800, 80)}
                        alt={project.title}
                        className="desktop-hover-preview-img"
                        decoding="async"
                        onError={() =>
                          setFailedIds((prev) => ({ ...prev, [project.id]: true }))
                        }
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' && document.body
        ? createPortal(previewOverlay, document.body)
        : null}

      <div
        className="desktop-hover-list"
        onPointerMove={handleListPointerMove}
        onPointerLeave={hidePreview}
      >
        {projects.map((project, idx) => {
          const isHovered = activeIndex === idx;
          const eyebrowNum = project.eyebrow
            ? project.eyebrow.split('/')[0].trim()
            : `0${idx + 1}`;
          const highlightMetric = project.metrics
            ? project.metrics.split('·')[0].trim()
            : project.dateLabel || project.category;

          return (
            <button
              key={project.id}
              type="button"
              className={`desktop-hover-row ${isHovered ? 'is-hovered' : ''}`}
              aria-label={`Inspect ${project.title}`}
              onPointerEnter={(e) => handleRowPointerEnter(e, idx)}
              onClick={() => handleRowClick(project)}
            >
              <div className="desktop-hover-row-left">
                <div className="desktop-hover-row-meta">
                  <span className="desktop-hover-row-num">{eyebrowNum}</span>
                  <span className="desktop-hover-row-sep" aria-hidden="true">/</span>
                  <span className="desktop-hover-row-cat">{project.category}</span>
                </div>
                <h3 className="desktop-hover-row-title">{project.title}</h3>
                <p className="desktop-hover-row-desc">
                  {project.tagline || project.description}
                </p>
              </div>

              <div className="desktop-hover-row-right">
                {highlightMetric && (
                  <span className="desktop-hover-row-metric">{highlightMetric}</span>
                )}
                {project.dateLabel && (
                  <span className="desktop-hover-row-date">{project.dateLabel}</span>
                )}
                <span className="desktop-hover-row-action">
                  <span>Inspect</span>
                  <ArrowUpRight size={16} className="desktop-hover-row-arrow" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
