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

const PREVIEW_WIDTH = 344;
const PREVIEW_ESTIMATED_HEIGHT = 292;
const POINTER_OFFSET_X = 28;
const VIEWPORT_MARGIN = 16;
const TOP_CLEARANCE = 76;

const getPreviewImageUrl = (url, width = 800, quality = 80) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

function computeClampedPreviewPos(clientX, clientY) {
  if (typeof window === 'undefined') {
    return { x: clientX + POINTER_OFFSET_X, y: clientY - PREVIEW_ESTIMATED_HEIGHT / 2 };
  }

  const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - PREVIEW_WIDTH - VIEWPORT_MARGIN);
  const preferredRight = clientX + POINTER_OFFSET_X;
  const x =
    preferredRight <= maxX
      ? preferredRight
      : Math.max(VIEWPORT_MARGIN, clientX - PREVIEW_WIDTH - POINTER_OFFSET_X);

  const maxY = Math.max(TOP_CLEARANCE, window.innerHeight - PREVIEW_ESTIMATED_HEIGHT - VIEWPORT_MARGIN);
  const y = Math.min(maxY, Math.max(TOP_CLEARANCE, clientY - PREVIEW_ESTIMATED_HEIGHT / 2));

  return { x, y };
}

/**
 * DesktopHoverImageList
 * Desktop-only (> 720px) vertical project list pairing cursor-following spring previews
 * (cover media reel + coordinated project info & open cue) without mobile overlap.
 */
export default function DesktopHoverImageList({ projects = [], onSelectProject }) {
  const shouldReduceMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(-1);
  const [failedIds, setFailedIds] = useState({});
  const activeIndexRef = useRef(-1);

  const rawX = useMotionValue(-9999);
  const rawY = useMotionValue(-9999);
  const smoothX = useSpring(rawX, { stiffness: 270, damping: 25, mass: 0.52 });
  const smoothY = useSpring(rawY, { stiffness: 270, damping: 25, mass: 0.52 });

  const velocityX = useVelocity(smoothX);
  const rawRotate = useTransform(velocityX, [-1200, 0, 1200], [-6.5, 0, 6.5], { clamp: true });
  const smoothRotate = useSpring(rawRotate, { stiffness: 230, damping: 22 });

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  const hidePreview = useCallback(() => {
    activeIndexRef.current = -1;
    setActiveIndex(-1);
  }, []);

  // Dismiss lingering preview cleanly on scroll or window blur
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
  const activeEyebrowNum = activeProject?.eyebrow
    ? activeProject.eyebrow.split('/')[0].trim()
    : safeActiveIndex >= 0
      ? `0${safeActiveIndex + 1}`
      : '';
  const activeSummary = activeProject?.tagline || activeProject?.description || '';
  const activeTechSummary = Array.isArray(activeProject?.technologies)
    ? activeProject.technologies.slice(0, 3).join(' · ')
    : '';

  const previewOverlay = (
    <div className="desktop-hover-preview-portal" aria-hidden="true">
      <AnimatePresence>
        {activeProject && (
          <motion.div
            key="desktop-hover-floating-preview"
            style={{
              x: shouldReduceMotion ? rawX : smoothX,
              y: shouldReduceMotion ? rawY : smoothY,
              rotate: shouldReduceMotion ? 0 : smoothRotate
            }}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.9, y: 6 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.92, y: 4 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            className="desktop-hover-preview-card"
          >
            {/* Primary Visual Cover Reel with subtle active depth scaling */}
            <div className="desktop-hover-preview-stage">
              <div
                className="desktop-hover-preview-reel"
                style={{
                  transform: `translate3d(0, -${Math.max(0, safeActiveIndex) * 100}%, 0)`
                }}
              >
                {projects.map((project, slideIdx) => {
                  const hasValidImage = Boolean(project.image && !failedIds[project.id]);
                  const isSlideActive = slideIdx === safeActiveIndex;
                  const slideNum = project.eyebrow
                    ? project.eyebrow.split('/')[0].trim()
                    : `0${slideIdx + 1}`;

                  return (
                    <div
                      key={project.id}
                      className={`desktop-hover-preview-slide ${isSlideActive ? 'is-active' : ''}`}
                    >
                      {hasValidImage ? (
                        <img
                          src={getPreviewImageUrl(project.image, 800, 80)}
                          alt={project.title}
                          className="desktop-hover-preview-img"
                          decoding="async"
                          onError={() =>
                            setFailedIds((prev) => ({ ...prev, [project.id]: true }))
                          }
                        />
                      ) : (
                        <div className="desktop-hover-preview-fallback">
                          <span className="desktop-hover-preview-fallback-num">{slideNum}</span>
                          <span className="desktop-hover-preview-fallback-title">{project.title}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Coordinated Project Information Composition */}
            <div className="desktop-hover-preview-details">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeProject.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="desktop-hover-preview-info"
                >
                  <div className="desktop-hover-preview-meta">
                    <span className="desktop-hover-preview-cat">
                      <span className="desktop-hover-preview-num">{activeEyebrowNum}</span>
                      <span className="desktop-hover-preview-sep">/</span>
                      <span>{activeProject.category}</span>
                    </span>
                    <span className="desktop-hover-preview-open">
                      <span>Open</span>
                      <ArrowUpRight size={11} />
                    </span>
                  </div>

                  <h4 className="desktop-hover-preview-title">{activeProject.title}</h4>

                  {activeSummary && (
                    <p className="desktop-hover-preview-tagline">{activeSummary}</p>
                  )}

                  {(activeTechSummary || activeProject.dateLabel) && (
                    <div className="desktop-hover-preview-footer">
                      <span className="desktop-hover-preview-tech">{activeTechSummary}</span>
                      {activeProject.dateLabel && (
                        <span className="desktop-hover-preview-date">{activeProject.dateLabel}</span>
                      )}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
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
          const rowTechStack = Array.isArray(project.technologies)
            ? project.technologies.slice(0, 3).join(' · ')
            : '';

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
                  <span className="desktop-hover-row-sep" aria-hidden="true">·</span>
                  <span className="desktop-hover-row-cat">{project.category}</span>
                  {project.dateLabel && (
                    <>
                      <span className="desktop-hover-row-sep" aria-hidden="true">·</span>
                      <span className="desktop-hover-row-date">{project.dateLabel}</span>
                    </>
                  )}
                </div>
                <h3 className="desktop-hover-row-title">{project.title}</h3>
                <p className="desktop-hover-row-desc">
                  {project.tagline || project.description}
                </p>
              </div>

              <div className="desktop-hover-row-right">
                {rowTechStack && (
                  <span className="desktop-hover-row-stack">{rowTechStack}</span>
                )}
                <span className="desktop-hover-row-action" aria-hidden="true">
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
