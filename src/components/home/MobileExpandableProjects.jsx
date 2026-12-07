import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, ExternalLink, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import { ScrollReveal } from '../common/ScrollReveal';
import './MobileExpandableProjects.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const EXPAND_SPRING = { type: 'spring', stiffness: 380, damping: 34, mass: 0.85 };
const CONTENT_ENTER_TRANSITION = { duration: 0.2, delay: 0.07, ease: [0.16, 1, 0.3, 1] };
const CONTENT_EXIT_TRANSITION = { duration: 0.09, ease: 'easeOut' };

const getCardThumbnailUrl = (url, width = 280, quality = 78) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

const getCompactStackSummary = (technologies = []) => {
  if (!Array.isArray(technologies) || technologies.length === 0) return '';
  return technologies.slice(0, 3).join(' · ');
};

/**
 * MobileExpandableProjects
 * Mobile-only (<= 720px) minimal project list expanding into a calm,
 * editorial project-detail view with aspect-locked smooth spring motion.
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
    backdropPressRef.current = false;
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
      closeBtnRef.current?.focus({ preventScroll: true });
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
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [activeProject, handleClose]);

  const cardTransition = shouldReduceMotion ? { duration: 0 } : EXPAND_SPRING;

  const activeIndex = activeProject
    ? projects.findIndex((p) => p.id === activeProject.id)
    : -1;
  const activeEyebrowNum = activeProject?.eyebrow
    ? activeProject.eyebrow.split('/')[0].trim()
    : activeIndex >= 0
      ? `0${activeIndex + 1}`
      : '';
  const activeHasLiveDemo = Boolean(
    activeProject?.demoUrl && activeProject.demoUrl !== activeProject?.githubUrl
  );
  const activeSourceUrl = activeProject?.githubUrl || activeProject?.demoUrl;
  const activeStackLine = Array.isArray(activeProject?.technologies)
    ? activeProject.technologies.join(' · ')
    : '';

  const overlay = (
    <AnimatePresence>
      {activeProject && (
        <div key="mobile-expand-overlay-root" className="mobile-expand-overlay-root">
          <motion.div
            key="mobile-expand-backdrop"
            className="mobile-expand-backdrop"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, transition: { duration: 0.18, ease: 'easeOut' } }
            }
            transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={handleClose}
            aria-hidden="true"
          />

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
              key={activeProject.id}
              ref={expandedCardRef}
              layoutId={
                shouldReduceMotion
                  ? undefined
                  : `mobile-work-card-${activeProject.id}-${uid}`
              }
              transition={cardTransition}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`mobile-expand-title-${activeProject.id}`}
              data-lenis-prevent
              className="mobile-expand-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Editorial Utility Row: Meta Index + Category + Restrained Close Button */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{
                  opacity: 1,
                  transition: shouldReduceMotion ? { duration: 0 } : CONTENT_ENTER_TRANSITION
                }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, transition: CONTENT_EXIT_TRANSITION }
                }
                className="mobile-expand-detail-topbar"
              >
                <div className="mobile-expand-detail-meta">
                  {activeEyebrowNum && (
                    <span className="mobile-expand-detail-num">{activeEyebrowNum}</span>
                  )}
                  <span className="mobile-expand-detail-sep" aria-hidden="true">·</span>
                  <span>{activeProject.category}</span>
                  {activeProject.dateLabel && (
                    <>
                      <span className="mobile-expand-detail-sep" aria-hidden="true">·</span>
                      <span>{activeProject.dateLabel}</span>
                    </>
                  )}
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  className="mobile-expand-close-btn"
                  onClick={handleClose}
                  aria-label="Close expanded project card"
                >
                  <X size={15} />
                </button>
              </motion.div>

              {/* Editorial Header: Prominent Title + GitHub Source Action */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: shouldReduceMotion ? { duration: 0 } : CONTENT_ENTER_TRANSITION
                }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, transition: CONTENT_EXIT_TRANSITION }
                }
                className="mobile-expand-modal-header"
              >
                <h3
                  id={`mobile-expand-title-${activeProject.id}`}
                  className="mobile-expand-modal-title"
                >
                  {activeProject.title}
                </h3>

                {activeSourceUrl && (
                  <a
                    href={activeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mobile-expand-header-source"
                    onClick={() => sound.playClick()}
                  >
                    <GithubIcon size={14} />
                    <span>Source</span>
                  </a>
                )}
              </motion.div>

              {/* Restrained Inset 2:1 Expanding Preview Visual */}
              <motion.div
                layoutId={
                  shouldReduceMotion
                    ? undefined
                    : `mobile-work-image-${activeProject.id}-${uid}`
                }
                transition={cardTransition}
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
              </motion.div>

              {/* Calm Detail Body: Full Description + Understated Tech Line + Visit Action */}
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: shouldReduceMotion ? { duration: 0 } : CONTENT_ENTER_TRANSITION
                }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, transition: CONTENT_EXIT_TRANSITION }
                }
                className="mobile-expand-modal-body"
                data-lenis-prevent
              >
                {activeProject.description && (
                  <p className="mobile-expand-desc">{activeProject.description}</p>
                )}

                {activeStackLine && (
                  <p className="mobile-expand-detail-stack">{activeStackLine}</p>
                )}

                {activeHasLiveDemo && (
                  <div className="mobile-expand-links-row">
                    <a
                      href={activeProject.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mobile-expand-visit-link"
                      onClick={() => sound.playClick()}
                    >
                      <span>Visit Project</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                )}
              </motion.div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <LayoutGroup id={`mobile-work-${uid}`}>
      <div className="mobile-expandable-root">
        {typeof document !== 'undefined' && document.body
          ? createPortal(overlay, document.body)
          : overlay}

        <ScrollReveal variant="fade-up" distance={14} duration={0.48}>
          <ul className="mobile-expand-list" aria-label="Projects list">
            {projects.map((project, idx) => {
              const eyebrowNum = project.eyebrow
                ? project.eyebrow.split('/')[0].trim()
                : `0${idx + 1}`;
              const stackSummary = getCompactStackSummary(project.technologies);
              const summaryText = project.tagline || project.description;

              return (
                <li key={project.id} className="mobile-expand-list-item">
                  <motion.button
                    type="button"
                    layoutId={
                      shouldReduceMotion
                        ? undefined
                        : `mobile-work-card-${project.id}-${uid}`
                    }
                    transition={cardTransition}
                    onClick={(e) => handleOpen(project, e.currentTarget)}
                    className="mobile-expand-row"
                    aria-label={`Expand ${project.title}`}
                  >
                    <motion.div
                      layoutId={
                        shouldReduceMotion
                          ? undefined
                          : `mobile-work-image-${project.id}-${uid}`
                      }
                      transition={cardTransition}
                      className="mobile-expand-row-thumb"
                    >
                      {!failedImages[project.id] && project.image && (
                        <img
                          src={getCardThumbnailUrl(project.image, 280, 78)}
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
                      <div className="mobile-expand-row-meta">
                        <span className="mobile-expand-row-num">{eyebrowNum}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.category}</span>
                      </div>

                      <h3 className="mobile-expand-row-title">{project.title}</h3>

                      {summaryText && (
                        <p className="mobile-expand-row-subtitle">{summaryText}</p>
                      )}

                      {stackSummary && (
                        <span className="mobile-expand-row-tech">{stackSummary}</span>
                      )}
                    </div>

                    <span className="mobile-expand-row-arrow" aria-hidden="true">
                      <ArrowUpRight size={15} />
                    </span>
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </ScrollReveal>
      </div>
    </LayoutGroup>
  );
}
