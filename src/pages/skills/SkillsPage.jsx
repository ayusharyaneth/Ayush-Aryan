import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import { sound } from '../../utils/soundEffects';
import './SkillsPage.css';

export default function SkillsPage({ skillsData, onNavigate }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Ayush Aryan // Skills';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const groups = useMemo(() => skillsData?.groups || [], [skillsData]);
  const visibleGroups = useMemo(
    () => (statusFilter === 'all' ? groups : groups.filter((g) => g.status === statusFilter)),
    [groups, statusFilter]
  );

  const skillsSections = useMemo(
    () => [
      { id: 'skills-overview', label: 'Overview' },
      ...visibleGroups.map((group) => ({
        id: `skills-${group.id}`,
        label: group.navLabel || group.label
      })),
      { id: 'skills-evidence', label: 'In Practice' }
    ],
    [visibleGroups]
  );

  if (!skillsData) return null;

  const explorationMatch = skillsData.headline?.match(/^(.*?)(\bexploration\b)(.*)$/i);

  const handleMouseMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'practical', label: 'Used in Projects' },
    { id: 'exploring', label: 'Currently Exploring' }
  ];

  return (
    <article className="skills-page">
      <BendingPageNav sections={skillsSections} ariaLabel="Skills page sections" />

      {/* Blueprint Header Frame */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.5}>
        <header
          id="skills-overview"
          ref={frameRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`screen-box blueprint-hero-card skills-hero-frame ${isHovered ? 'is-hovered' : ''}`}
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
            <div className="skills-top-bar">
              <button
                type="button"
                className="skills-back-btn"
                onClick={() => {
                  sound.playClick();
                  onNavigate?.('home');
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Home</span>
              </button>

              <span className="skills-title-badge">
                <span className="skills-title-slash">//</span>
                <span>skills</span>
              </span>
            </div>

            <h1 className="skills-headline">
              {explorationMatch ? (
                <>
                  {explorationMatch[1]}
                  <span className="heading-accent-underline">{explorationMatch[2]}</span>
                  {explorationMatch[3]}
                </>
              ) : (
                skillsData.headline
              )}
            </h1>
            <p className="skills-intro">{skillsData.intro}</p>

            <div className="skills-filter-row" role="tablist" aria-label="Filter skills by experience type">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === filter.id}
                  className={`skills-filter-pill ${statusFilter === filter.id ? 'active' : ''}`}
                  onClick={() => {
                    sound.playClick();
                    setStatusFilter(filter.id);
                  }}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </header>
      </ScrollReveal>

      {/* 2-Column Technical Matrix */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.55}>
        <section className="skills-matrix" aria-label="Technical skills and areas of exploration">
          {visibleGroups.map((group) => (
            <div key={group.id} id={`skills-${group.id}`} className="skills-group">
              <div className="skills-group-header">
                <span className="skills-group-label">{group.label}</span>
                {group.badge && (
                  <span className={`skills-status-tag ${group.status === 'practical' ? 'practical' : ''}`}>
                    {group.badge}
                  </span>
                )}
              </div>

              <div className="skills-group-list">
                {group.items.map((item) => (
                  <div key={item.name} className="skills-item-row">
                    <div className="skills-item-name">{item.name}</div>
                    <div className="skills-item-note">{item.note}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      </ScrollReveal>

      {/* Evidence Strip */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.55}>
        <section id="skills-evidence" className="skills-evidence-section" aria-labelledby="skills-evidence-heading">
          <div className="skills-evidence-top">
            <h2 id="skills-evidence-heading" className="skills-evidence-heading">
              See these <span className="skills-evidence-heading-accent">in practice.</span>
            </h2>

            <button
              type="button"
              className="skills-about-link"
              onClick={() => {
                sound.playClick();
                onNavigate?.('about');
              }}
            >
              <span>Read my story</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="skills-evidence-grid">
            {skillsData.evidence?.map((repo) => (
              <a
                key={repo.name}
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="skills-evidence-link"
                onClick={() => sound.playClick()}
              >
                <span className="skills-evidence-name">
                  <span>{repo.name}</span>
                  <ArrowUpRight size={14} />
                </span>
                <span className="skills-evidence-detail">{repo.detail}</span>
              </a>
            ))}
          </div>
        </section>
      </ScrollReveal>
    </article>
  );
}
