import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { motion, useIsPresent, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import './CaseStudyModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function CaseStudyModal({ project, onClose }) {
  const shouldReduceMotion = useReducedMotion();
  const isPresent = useIsPresent();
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
  const eyebrowLabel =
    eyebrowParts.length > 1 ? eyebrowParts.slice(1).join('/').trim() : project.eyebrow;

  const introText = project.description || project.tagline;
  const contextLine = [project.category, project.dateLabel].filter(Boolean).join(' · ');
  const highlightItems = project.metrics
    ? project.metrics
        .split('·')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  const outcomeText = project.caseStudy?.outcome;
  const hasHighlightsBlock = highlightItems.length > 0 || Boolean(outcomeText);
  const hasTechBlock = Array.isArray(project.technologies) && project.technologies.length > 0;
  const hasActions = Boolean(project.githubUrl || hasLiveDemo);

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
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
          }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, scale: 0.94, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }
          }
        >
          {/* Compact Top Chrome */}
          <div className="case-study-popup-header">
            <div className="case-study-eyebrow-row">
              {project.eyebrow && (
                <span className="case-study-eyebrow">
                  {eyebrowNum && (
                    <>
                      <span className="case-study-eyebrow-num">{eyebrowNum}</span>
                      <span className="case-study-eyebrow-sep" aria-hidden="true">/</span>
                    </>
                  )}
                  <span>{eyebrowLabel}</span>
                </span>
              )}
              {project.status && (
                <span className="case-study-status">
                  <span className="case-study-status-dot" aria-hidden="true" />
                  <span>{project.status}</span>
                </span>
              )}
            </div>

            <div className="case-study-close-group">
              <kbd className="kbd-chip case-study-esc-chip" aria-hidden="true">
                ESC
              </kbd>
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
          </div>

          {/* Focused Scrollable Body */}
          <div ref={scrollBodyRef} className="case-study-popup-body" data-lenis-prevent>
            {/* Title & Short Intro */}
            <header className="case-study-header">
              <div className="case-study-title-block">
                <h2 id="case-study-title" className="case-study-title">
                  {project.title}
                </h2>
                {contextLine && <span className="case-study-context">{contextLine}</span>}
              </div>

              {introText && <p className="case-study-summary">{introText}</p>}
            </header>

            {/* Key Highlights & Outcome */}
            {hasHighlightsBlock && (
              <section className="case-study-section" aria-label="Highlights">
                <span className="case-study-section-label">Highlights</span>
                {highlightItems.length > 0 && (
                  <ul className="case-study-highlights-list">
                    {highlightItems.map((item) => (
                      <li key={item} className="case-study-highlight-chip">
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                {outcomeText && <p className="case-study-outcome">{outcomeText}</p>}
              </section>
            )}

            {/* Compact Stack */}
            {hasTechBlock && (
              <section className="case-study-section" aria-label="Built with">
                <span className="case-study-section-label">Built With</span>
                <ul className="case-study-tech-list">
                  {project.technologies.map((tech) => (
                    <li key={tech} className="case-study-tech-item">
                      {tech}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Primary & Secondary Actions */}
            {hasActions && (
              <div className="case-study-actions-bar">
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => sound.playHover()}
                    onClick={() => sound.playClick()}
                    className={hasLiveDemo ? 'btn-secondary' : 'btn-primary'}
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
                    className="btn-primary"
                  >
                    <span>Explore Live</span>
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>
            )}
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
