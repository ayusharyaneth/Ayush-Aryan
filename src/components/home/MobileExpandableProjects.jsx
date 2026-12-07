import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import './MobileExpandableProjects.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const getCardThumbnailUrl = (url, width = 220, quality = 75) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

/**
 * MobileExpandableProjects
 * Mobile-only (<= 720px) vertical project list adapting Aceternity UI's Expandable Cards
 * interaction with shared layoutId morphing, backdrop dismissal, and scroll lock.
 */
export default function MobileExpandableProjects({ projects = [] }) {
  const uid = useId();
  const shouldReduceMotion = useReducedMotion();
  const [activeProject, setActiveProject] = useState(null);
  const [failedImages, setFailedImages] = useState({});

  const expandedCardRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const backdropPressRef = useRef(false);

  const handleClose = useCallback(() => {
    setActiveProject((prev) => {
      if (!prev) return null;
      sound.playClick();
      return null;
    });
  }, []);

  const handleOpen = useCallback((project, triggerEl) => {
    sound.playPop();
    previousFocusRef.current = triggerEl || document.activeElement;
    setActiveProject(project);
  }, []);

  // Lock background scroll cleanly, handle Escape, Tab focus trap, and history route changes
  useEffect(() => {
    if (!activeProject) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.lenis?.stop();

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
        return;
      }

      if (event.key === 'Tab' && expandedCardRef.current) {
        const focusable = Array.from(
          expandedCardRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const handlePopOrHash = () => {
      setActiveProject(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopOrHash);
    window.addEventListener('hashchange', handlePopOrHash);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopOrHash);
      window.removeEventListener('hashchange', handlePopOrHash);
      document.body.style.overflow = prevOverflow;
      window.lenis?.start();
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [activeProject, handleClose]);

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 320, damping: 30, mass: 0.85 };

  const activeHasLiveDemo = Boolean(
    activeProject?.demoUrl && activeProject.demoUrl !== activeProject?.githubUrl
  );
  const activePrimaryUrl = activeHasLiveDemo
    ? activeProject?.demoUrl
    : activeProject?.githubUrl || activeProject?.demoUrl;
  const activePrimaryLabel = activeHasLiveDemo ? 'Live' : 'Source';
  const activeHighlight = activeProject?.caseStudy?.outcome || activeProject?.metrics;

  const overlay = (
    <>
      <AnimatePresence>
        {activeProject && (
          <motion.div
            key="mobile-expand-backdrop"
            className="mobile-expand-backdrop"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22 }}
            onClick={handleClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeProject && (
          <div
            className="mobile-expand-viewport"
            onPointerDown={(e) => {
              backdropPressRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && backdropPressRef.current) {
                handleClose();
              }
              backdropPressRef.current = false;
            }}
          >
            <motion.div
              ref={expandedCardRef}
              layoutId={
                shouldReduceMotion
                  ? undefined
                  : `mobile-work-card-${activeProject.id}-${uid}`
              }
              transition={springTransition}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`mobile-expand-title-${activeProject.id}`}
              data-lenis-prevent
              className="mobile-expand-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Shared Expanding Thumbnail Header */}
              <motion.div
                layoutId={
                  shouldReduceMotion
                    ? undefined
                    : `mobile-work-image-${activeProject.id}-${uid}`
                }
                transition={springTransition}
                className="mobile-expand-modal-media"
              >
                {!failedImages[activeProject.id] && activeProject.image && (
                  <img
                    src={getCardThumbnailUrl(activeProject.image, 760, 80)}
                    alt={activeProject.title}
                    className="mobile-expand-modal-img"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [activeProject.id]: true }))
                    }
                  />
                )}

                <button
                  ref={closeBtnRef}
                  type="button"
                  className="mobile-expand-close-btn"
                  onClick={handleClose}
                  aria-label="Close expanded project card"
                >
                  <X size={16} />
                </button>
              </motion.div>

              {/* Title + Subtitle + Primary Pill Action (Matches Aceternity Header Row) */}
              <div className="mobile-expand-modal-header">
                <div className="mobile-expand-modal-heading-group">
                  <motion.h3
                    id={`mobile-expand-title-${activeProject.id}`}
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-title-${activeProject.id}-${uid}`
                    }
                    transition={springTransition}
                    className="mobile-expand-modal-title"
                  >
                    {activeProject.title}
                  </motion.h3>
                  <motion.p
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-subtitle-${activeProject.id}-${uid}`
                    }
                    transition={springTransition}
                    className="mobile-expand-modal-subtitle"
                  >
                    {activeProject.tagline || activeProject.category}
                  </motion.p>
                </div>

                {activePrimaryUrl && (
                  <motion.a
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-cta-${activeProject.id}-${uid}`
                    }
                    transition={springTransition}
                    href={activePrimaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mobile-expand-primary-pill"
                    onClick={() => sound.playClick()}
                  >
                    <span>{activePrimaryLabel}</span>
                    <ExternalLink size={12} />
                  </motion.a>
                )}
              </div>

              {/* Scrollable Expanded Details Area */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={shouldReduceMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
                transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, delay: 0.05 }}
                className="mobile-expand-modal-body"
                data-lenis-prevent
              >
                <div className="mobile-expand-meta-strip">
                  <span>{activeProject.category}</span>
                  {activeProject.dateLabel && <span>{activeProject.dateLabel}</span>}
                  {activeProject.status && (
                    <span className="mobile-expand-status">
                      <span className="mobile-expand-status-dot" aria-hidden="true" />
                      {activeProject.status}
                    </span>
                  )}
                </div>

                {activeProject.description && (
                  <p className="mobile-expand-desc">{activeProject.description}</p>
                )}

                {activeHighlight && (
                  <div className="mobile-expand-highlight-block">
                    <span className="mobile-expand-section-label">Highlights</span>
                    <p className="mobile-expand-highlight-text">{activeHighlight}</p>
                  </div>
                )}

                {Array.isArray(activeProject.technologies) &&
                  activeProject.technologies.length > 0 && (
                    <div className="mobile-expand-tech-wrap" aria-label="Technologies used">
                      {activeProject.technologies.map((tech) => (
                        <span key={tech} className="mobile-expand-tech-chip">
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                {(activeProject.githubUrl || activeHasLiveDemo) && (
                  <div className="mobile-expand-links-row">
                    {activeProject.githubUrl && (
                      <a
                        href={activeProject.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary mobile-expand-action-link"
                        onClick={() => sound.playClick()}
                      >
                        <GithubIcon size={14} />
                        <span>View Source</span>
                      </a>
                    )}
                    {activeHasLiveDemo && (
                      <a
                        href={activeProject.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary mobile-expand-action-link"
                        onClick={() => sound.playClick()}
                      >
                        <span>Visit Project</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );

  return (
    <div className="mobile-expandable-root">
      {typeof document !== 'undefined' && document.body
        ? createPortal(overlay, document.body)
        : overlay}

      <ul className="mobile-expand-list" aria-label="Projects list">
        {projects.map((project) => (
          <li key={project.id} className="mobile-expand-list-item">
            <motion.button
              type="button"
              layoutId={
                shouldReduceMotion
                  ? undefined
                  : `mobile-work-card-${project.id}-${uid}`
              }
              transition={springTransition}
              onClick={(e) => handleOpen(project, e.currentTarget)}
              className="mobile-expand-row"
              aria-label={`Expand ${project.title}`}
            >
              <div className="mobile-expand-row-left">
                <motion.div
                  layoutId={
                    shouldReduceMotion
                      ? undefined
                      : `mobile-work-image-${project.id}-${uid}`
                  }
                  transition={springTransition}
                  className="mobile-expand-row-thumb"
                >
                  {!failedImages[project.id] && project.image && (
                    <img
                      src={getCardThumbnailUrl(project.image, 220, 75)}
                      alt={project.title}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                      }
                    />
                  )}
                </motion.div>

                <div className="mobile-expand-row-copy">
                  <motion.h3
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-title-${project.id}-${uid}`
                    }
                    transition={springTransition}
                    className="mobile-expand-row-title"
                  >
                    {project.title}
                  </motion.h3>
                  <motion.p
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-subtitle-${project.id}-${uid}`
                    }
                    transition={springTransition}
                    className="mobile-expand-row-subtitle"
                  >
                    {project.tagline || project.category}
                  </motion.p>
                </div>
              </div>

              <motion.span
                layoutId={
                  shouldReduceMotion
                    ? undefined
                    : `mobile-work-cta-${project.id}-${uid}`
                }
                transition={springTransition}
                className="mobile-expand-row-cta"
              >
                Open
              </motion.span>
            </motion.button>
          </li>
        ))}
      </ul>
    </div>
  );
}
