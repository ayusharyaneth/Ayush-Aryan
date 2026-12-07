import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import './CaseStudyModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const getModalImageUrl = (url, width = 800, quality = 82) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

export default function CaseStudyModal({ project, onClose }) {
  const shouldReduceMotion = useReducedMotion();
  const isPresent = useIsPresent();
  const [failedImageId, setFailedImageId] = useState(null);
  const cardRef = useRef(null);
  const scrollBodyRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const isClosingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    isClosingRef.current = false;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    sound.playPop();
    const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 20);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!isClosingRef.current) {
          isClosingRef.current = true;
          onCloseRef.current?.();
        }
        return;
      }

      if (e.key === 'Tab' && cardRef.current) {
        const focusable = Array.from(cardRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    isClosingRef.current = false;
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [project?.id]);

  if (!project) return null;

  const hasLiveDemo = Boolean(project.demoUrl && project.demoUrl !== project.githubUrl);
  const eyebrowParts = project.eyebrow ? project.eyebrow.split('/') : [];
  const eyebrowNum = eyebrowParts.length > 1 ? eyebrowParts[0].trim() : null;

  const summaryText = project.description || project.tagline;
  const taglineText =
    project.tagline && project.tagline !== summaryText ? project.tagline : '';
  const outcomeSummary = project.caseStudy?.outcome || '';
  const stackLine = Array.isArray(project.technologies) ? project.technologies.join(' · ') : '';
  const metaTags = [project.dateLabel, project.status].filter(Boolean).join(' · ');
  const hasActions = Boolean(project.githubUrl || hasLiveDemo);
  const showImage = Boolean(project.image && failedImageId !== project.id);

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    sound.playClick();
    onCloseRef.current?.();
  };

  const modalContent = (
    <div
      className="case-study-root"
      style={{ pointerEvents: isPresent ? 'auto' : 'none' }}
    >
      {/* Dedicated Viewport Blur & Dim Backdrop Layer */}
      <motion.div
        className="case-study-backdrop"
        onClick={handleClose}
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{
          opacity: 1,
          transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
        }}
        exit={
          shouldReduceMotion
            ? { opacity: 0, transition: { duration: 0 } }
            : { opacity: 0, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }
        }
      />

      {/* Centered Positioning Container */}
      <div className="case-study-viewport" onClick={handleClose}>
        <motion.div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          data-lenis-prevent
          className="case-study-card"
          style={{
            transformOrigin: 'center center',
            pointerEvents: isPresent ? 'auto' : 'none'
          }}
          onClick={(e) => e.stopPropagation()}
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
          }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, scale: 0.96, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
          }
        >
          {/* Quiet Top Bar: Index · Category + Discreet Dismiss */}
          <div className="case-study-popup-header">
            <div className="case-study-eyebrow">
              {eyebrowNum && (
                <>
                  <span className="case-study-eyebrow-num">{eyebrowNum}</span>
                  <span className="case-study-eyebrow-sep" aria-hidden="true">·</span>
                </>
              )}
              <span>{project.category}</span>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onMouseEnter={() => sound.playHover()}
              onClick={handleClose}
              className="btn-icon case-study-close-btn"
              aria-label="Close project details"
              title="Close (Esc)"
            >
              <X size={15} />
            </button>
          </div>

          {/* Asymmetric Split Editorial Project-Detail Body */}
          <div ref={scrollBodyRef} className="case-study-popup-body" data-lenis-prevent>
            <div className="case-study-split">
              {/* Left Rail: Crisp 2:1 Cover Visual + Stack & Actions */}
              <aside className="case-study-rail">
                <div className="case-study-media-frame">
                  {showImage ? (
                    <img
                      src={getModalImageUrl(project.image, 800, 82)}
                      alt={project.title}
                      className="case-study-media-img"
                      onError={() => setFailedImageId(project.id)}
                    />
                  ) : (
                    <div className="case-study-media-fallback">
                      {eyebrowNum && (
                        <span className="case-study-media-fallback-num">{eyebrowNum}</span>
                      )}
                      <span className="case-study-media-fallback-title">{project.title}</span>
                    </div>
                  )}
                </div>

                {(stackLine || metaTags) && (
                  <div className="case-study-rail-meta">
                    {stackLine && <p className="case-study-stack">{stackLine}</p>}
                    {metaTags && <p className="case-study-status-line">{metaTags}</p>}
                  </div>
                )}

                {hasActions && (
                  <div className="case-study-actions-bar">
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => sound.playHover()}
                        onClick={() => sound.playClick()}
                        className="case-study-action-link"
                      >
                        <GithubIcon size={14} />
                        <span>Source</span>
                      </a>
                    )}
                    {hasLiveDemo && (
                      <a
                        href={project.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onMouseEnter={() => sound.playHover()}
                        onClick={() => sound.playClick()}
                        className="case-study-action-link is-primary"
                      >
                        <span>Visit Live</span>
                        <ExternalLink size={13} />
                      </a>
                    )}
                  </div>
                )}
              </aside>

              {/* Right Column: Editorial Identity, Description & Outcome */}
              <div className="case-study-editorial">
                <header className="case-study-title-group">
                  <h2 id="case-study-title" className="case-study-title">
                    {project.title}
                  </h2>
                  {taglineText && <p className="case-study-tagline">{taglineText}</p>}
                </header>

                {summaryText && <p className="case-study-summary">{summaryText}</p>}

                {outcomeSummary && (
                  <div className="case-study-outcome-block">
                    <span className="case-study-outcome-label">Outcome</span>
                    <p className="case-study-outcome">{outcomeSummary}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }

  return modalContent;
}
