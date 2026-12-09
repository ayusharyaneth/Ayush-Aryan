import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import EmailShowcase from '../../components/EmailShowcase';
import { sound } from '../../utils/soundEffects';
import './LegalPage.css';

export default function LegalPage({ doc, onNavigate, onCopyEmail, showToast }) {
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const prevTitle = document.title;
    if (doc?.pageTitle) {
      document.title = doc.pageTitle;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [doc]);

  const legalSections = useMemo(() => {
    if (!doc) return [];
    return [
      { id: `legal-${doc.id}-overview`, label: 'Overview' },
      ...doc.sections.map((section) => ({
        id: `legal-${doc.id}-${section.num}`,
        label: section.navLabel || section.heading
      }))
    ];
  }, [doc]);

  if (!doc) return null;

  const handleMouseMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const legalRoutes = [
    { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
    { id: 'terms', label: 'Terms & Conditions', href: '/terms' },
    { id: 'cookies', label: 'Cookie Policy', href: '/cookies' }
  ];

  return (
    <article className="legal-page">
      <BendingPageNav
        key={doc.id}
        sections={legalSections}
        ariaLabel={`${doc.title} sections`}
      />

      <ScrollReveal variant="fade-up" distance={16} duration={0.5}>
        <header
          id={`legal-${doc.id}-overview`}
          ref={frameRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`screen-box blueprint-hero-card legal-hero-frame ${isHovered ? 'is-hovered' : ''}`}
        >
          <div className="blueprint-border-line blueprint-line-top" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-bottom" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-left" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-right" aria-hidden="true" />

          <div
            className="blueprint-spotlight"
            style={{
              opacity: isHovered ? 1 : 0,
              background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, var(--hero-spotlight, rgba(255, 255, 255, 0.045)), transparent 65%)`
            }}
            aria-hidden="true"
          />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="legal-top-bar">
              <button
                type="button"
                className="legal-back-btn"
                onClick={() => {
                  sound.playClick();
                  onNavigate?.('home');
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Home</span>
              </button>

              <span className="legal-title-badge">
                <span className="legal-title-slash">//</span>
                <span>{doc.slashTitle}</span>
              </span>
            </div>

            <h1 className="legal-headline">
              <span className="legal-headline-underline">{doc.title}</span>
            </h1>
            <p className="legal-intro">{doc.intro}</p>

            <div className="legal-meta-row">
              <span>Last updated: {doc.lastUpdated}</span>
              <span>Contact: {doc.contactEmail}</span>
            </div>
          </div>
        </header>
      </ScrollReveal>

      <div className="legal-sections">
        {doc.sections.map((section) => (
          <ScrollReveal key={section.num} variant="fade-up" distance={14} duration={0.5}>
            <section
              id={`legal-${doc.id}-${section.num}`}
              className="legal-section"
              aria-labelledby={`legal-${doc.id}-${section.num}-heading`}
            >
              <div className="legal-section-aside">
                <span className="legal-section-num">{section.num}</span>
                <h2 id={`legal-${doc.id}-${section.num}-heading`} className="legal-section-heading">
                  {section.heading}
                </h2>
              </div>

              <div className="legal-section-content">
                {section.paragraphs?.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}

                {section.bullets && (
                  <ul className="legal-bullets">
                    {section.bullets.map((bullet, idx) => (
                      <li key={idx}>{bullet}</li>
                    ))}
                  </ul>
                )}

                {section.storageTable && (
                  <div className="legal-table-wrap">
                    <table className="legal-table">
                      <thead>
                        <tr>
                          <th>Key</th>
                          <th>Purpose</th>
                          <th>Duration</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.storageTable.map((row) => (
                          <tr key={row.key}>
                            <td>
                              <code>{row.key}</code>
                            </td>
                            <td>{row.purpose}</td>
                            <td>{row.duration}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {doc.id === 'cookies' && section.num === '05' && doc.contactEmail && (
                  <EmailShowcase
                    email={doc.contactEmail}
                    onCopyEmail={onCopyEmail}
                    showToast={showToast}
                    className="legal-email-showcase"
                  />
                )}
              </div>
            </section>
          </ScrollReveal>
        ))}
      </div>

      <nav className="legal-cross-nav" aria-label="Legal documents">
        <span className="legal-cross-label">Legal Documents</span>
        <div className="legal-cross-links">
          {legalRoutes.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className={`legal-cross-link ${doc.id === item.id ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                sound.playClick();
                onNavigate?.(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    </article>
  );
}
