import React, { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import './CaseStudyModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function CaseStudyModal({ project, onClose }) {
  const shouldReduceMotion = useReducedMotion();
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
  const metaItems = [
    project.category && { label: 'Category', value: project.category },
    project.dateLabel && { label: 'Focus', value: project.dateLabel },
    project.status && { label: 'Status', value: project.status },
    project.metrics && { label: 'Highlights', value: project.metrics }
  ].filter(Boolean);

  const rawNarrativeRows = [
    project.caseStudy?.solution && {
      heading: 'How It Works',
      text: project.caseStudy.solution
    },
    (project.caseStudy?.outcome || project.metrics) && {
      heading: 'Outcome',
      text: project.caseStudy?.outcome || project.metrics
    }
  ].filter((row) => row && row.text);

  const narrativeRows = rawNarrativeRows.map((row, idx) => ({
    ...row,
    num: `0${idx + 1}`
  }));
  const hasBodyContent = narrativeRows.length > 0 || project.technologies?.length > 0;

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    sound.playClick();
    onCloseRef.current?.();
  };

  return (
    <motion.div
      className="case-study-backdrop"
      onClick={handleClose}
      initial={shouldReduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
    >
      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        data-lenis-prevent
        className="case-study-card"
        onClick={(e) => e.stopPropagation()}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.985 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
        }
      >
        {/* Pinned Popup Top Chrome */}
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

        {/* Scrollable Popup Content */}
        <div ref={scrollBodyRef} className="case-study-popup-body" data-lenis-prevent>
          <header className="case-study-header">
            <div className="case-study-title-row">
              <div className="case-study-title-group">
                <h2 id="case-study-title" className="case-study-title">
                  {project.title}
                </h2>
                {project.tagline && <p className="case-study-tagline">{project.tagline}</p>}
              </div>

              {(project.githubUrl || hasLiveDemo) && (
                <div className="case-study-header-actions">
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

            {project.description && (
              <p className="case-study-summary">{project.description}</p>
            )}

            {metaItems.length > 0 && (
              <dl className="case-study-meta-grid">
                {metaItems.map((item) => (
                  <div key={item.label} className="case-study-meta-cell">
                    <dt className="case-study-meta-label">{item.label}</dt>
                    <dd className="case-study-meta-value">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </header>

          {/* Narrative Sections & Tech Stack */}
          {hasBodyContent && (
            <div className="case-study-body">
              {narrativeRows.map((row) => (
                <section key={row.heading} className="case-study-row">
                  <div className="case-study-row-aside">
                    <span className="case-study-row-num">{row.num} /</span>
                    <h3 className="case-study-row-heading">{row.heading}</h3>
                  </div>
                  <p className="case-study-row-text">{row.text}</p>
                </section>
              ))}

              {project.technologies?.length > 0 && (
                <section className="case-study-row" aria-label="Built with">
                  <div className="case-study-row-aside">
                    <span className="case-study-row-num">0{narrativeRows.length + 1} /</span>
                    <h3 className="case-study-row-heading">Built With</h3>
                  </div>
                  <ul className="case-study-tech-list">
                    {project.technologies.map((tech) => (
                      <li key={tech} className="case-study-tech-item">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
