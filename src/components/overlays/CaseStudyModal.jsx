import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import './CaseStudyModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function CaseStudyModal({ project, onClose }) {
  const shouldReduceMotion = useReducedMotion();
  const overlayRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const [failedImageSrc, setFailedImageSrc] = useState(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    sound.playPop();
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab' && overlayRef.current) {
        const focusable = Array.from(overlayRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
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
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = 0;
    }
  }, [project?.id]);

  if (!project) return null;

  const hasLiveDemo = Boolean(project.demoUrl && project.demoUrl !== project.githubUrl);
  const showVisual = Boolean(project.image && failedImageSrc !== project.image);
  const metaItems = [
    project.category && { label: 'Category', value: project.category },
    project.dateLabel && { label: 'Focus', value: project.dateLabel },
    project.status && { label: 'Status', value: project.status },
    project.metrics && { label: 'Highlights', value: project.metrics }
  ].filter(Boolean);

  const narrativeRows = [
    {
      num: '01',
      heading: 'Why I Built It',
      text: project.caseStudy?.problem || project.description
    },
    project.caseStudy?.solution && {
      num: '02',
      heading: 'How It Works',
      text: project.caseStudy.solution
    },
    (project.caseStudy?.outcome || project.metrics) && {
      num: project.caseStudy?.solution ? '03' : '02',
      heading: 'Outcome',
      text: project.caseStudy?.outcome || project.metrics
    }
  ].filter((row) => row && row.text);

  const handleClose = () => {
    sound.playClick();
    onClose();
  };

  return (
    <motion.div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      data-lenis-prevent
      className="case-study-overlay bg-schematic-grid"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
      }
    >
      {/* Sticky Minimal Top Bar */}
      <div className="case-study-topbar">
        <div className="case-study-topbar-inner">
          <button
            type="button"
            className="case-study-back-btn"
            onMouseEnter={() => sound.playHover()}
            onClick={handleClose}
          >
            <ArrowLeft size={14} />
            <span>Back to Work</span>
          </button>

          <div className="case-study-topbar-right">
            <span className="case-study-breadcrumb">
              <span className="case-study-breadcrumb-slash">//</span>
              work / {project.id || project.title}
            </span>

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
                aria-label="Close case study"
                title="Close (Esc)"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Centered Editorial Content */}
      <article className="case-study-canvas">
        {/* 1. Project Header */}
        <header className="case-study-header">
          <div className="case-study-eyebrow-row">
            {project.eyebrow && <span className="case-study-eyebrow">{project.eyebrow}</span>}
            {project.status && (
              <span className="case-study-status">
                <span className="case-study-status-dot" aria-hidden="true" />
                <span>{project.status}</span>
              </span>
            )}
          </div>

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

          {project.description && project.description !== narrativeRows[0]?.text && (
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

        {/* 2. Project Visual */}
        {showVisual && (
          <div className="case-study-visual">
            <img
              src={project.image}
              alt={project.title}
              decoding="async"
              className="case-study-visual-img"
              onError={() => setFailedImageSrc(project.image)}
            />
          </div>
        )}

        {/* 3. Project Information Sections */}
        <div className="case-study-body">
          {narrativeRows.map((row) => (
            <section key={row.num} className="case-study-row">
              <div className="case-study-row-aside">
                <span className="case-study-row-num">{row.num} /</span>
                <h3 className="case-study-row-heading">{row.heading}</h3>
              </div>
              <p className="case-study-row-text">{row.text}</p>
            </section>
          ))}

          {/* 4. Technologies & Tools */}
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

        {/* 5. Footer Actions */}
        <footer className="case-study-footer">
          <button
            type="button"
            className="case-study-back-btn"
            onMouseEnter={() => sound.playHover()}
            onClick={handleClose}
          >
            <ArrowLeft size={14} />
            <span>Back to Work</span>
          </button>

          <div className="case-study-actions">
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
                <span>Source Repository</span>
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
        </footer>
      </article>
    </motion.div>
  );
}
