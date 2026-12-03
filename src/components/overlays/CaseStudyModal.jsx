import React, { useEffect, useRef } from 'react';
import { X, ExternalLink, BarChart3 } from 'lucide-react';
import { GithubIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';

export default function CaseStudyModal({ project, onClose }) {
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    sound.playPop();
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

  if (!project) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 250,
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px'
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
        style={{
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-glow)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-popover)',
          backdropFilter: 'blur(28px)',
          WebkitBackdropFilter: 'blur(28px)',
          color: 'var(--text-primary)',
          padding: '32px 28px',
          animation: 'slideUpFade 0.25s var(--ease-spring)'
        }}
        className="scroll-fade-effect-y"
      >
        {/* Modal Top Bar */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', marginBottom: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', fontFamily: 'var(--font-family-mono)', color: 'var(--accent)', textTransform: 'uppercase', fontWeight: 600 }}>
                {project.eyebrow}
              </span>
              {project.status && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontFamily: 'var(--font-family-mono)',
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-muted)',
                    border: '1px solid var(--border-line)',
                    borderRadius: '9999px',
                    padding: '1px 8px'
                  }}
                >
                  {project.status}
                </span>
              )}
            </div>
            <h2 id="case-study-title" style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.02em', marginTop: '4px' }}>
              {project.title}
            </h2>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {project.tagline}
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onMouseEnter={() => sound.playHover()}
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="btn-icon"
            style={{ width: '36px', height: '36px' }}
            aria-label="Close case study"
          >
            <X size={18} />
          </button>
        </div>

        {/* Project Visual Image */}
        <div
          style={{
            width: '100%',
            height: '240px',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            border: '1px solid var(--border-primary)',
            marginBottom: '24px',
            position: 'relative'
          }}
        >
          <img
            src={project.image}
            alt={project.title}
            decoding="async"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>

        {/* Impact Highlights */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--accent-tint)',
            border: '1px solid var(--accent)',
            fontSize: '0.85rem',
            color: 'var(--text-primary)',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '24px'
          }}
        >
          <BarChart3 size={16} style={{ color: 'var(--accent)' }} />
          <span>{project.metrics}</span>
        </div>

        {/* Deep Dive Grid: Problem, Solution, Outcome */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '28px' }}>
          <div>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--accent)' }}>01.</span> Why I Built It
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {project.caseStudy?.problem || project.description}
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--accent)' }}>02.</span> How It Works
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {project.caseStudy?.solution || project.description}
            </p>
          </div>

          <div>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--accent)' }}>03.</span> Outcome
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {project.caseStudy?.outcome || project.metrics}
            </p>
          </div>
        </div>

        {/* Tech Stack List */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-family-mono)', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>
            Built With
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {project.technologies.map((t) => (
              <span key={t} className="tech-tag">
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--border-secondary)' }}>
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              onMouseEnter={() => sound.playHover()}
              onClick={() => sound.playClick()}
              className={project.demoUrl && project.demoUrl !== project.githubUrl ? 'btn-secondary' : 'btn-primary'}
            >
              <GithubIcon size={14} />
              <span>Source Repository</span>
            </a>
          )}
          {project.demoUrl && project.demoUrl !== project.githubUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noreferrer"
              onMouseEnter={() => sound.playHover()}
              onClick={() => sound.playClick()}
              className="btn-primary"
            >
              <span>Explore Live</span>
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
