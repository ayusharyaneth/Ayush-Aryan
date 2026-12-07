import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  List,
  ArrowUpRight
} from 'lucide-react';
import { sound } from '../../utils/soundEffects';
import { ScrollReveal } from '../common/ScrollReveal';
import MobileExpandableProjects from './MobileExpandableProjects';
import './ProjectsSection.css';

const MOBILE_WORK_MEDIA_QUERY = '(max-width: 720px)';

const getResponsiveImageUrl = (url, width, quality = 75) => {
  if (!url || typeof url !== 'string' || !url.includes('images.unsplash.com')) return url;
  return url.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, `q=${quality}`);
};

const getProjectDateLabel = (project) => {
  if (project.dateLabel) return project.dateLabel;
  if (project.category === 'Full-Stack') return 'v2.4 • Mac';
  if (project.category === 'AI & ML') return 'v1.8 • AI Studio';
  if (project.category === 'Systems') return 'v1.4 • Core';
  if (project.category === 'Open Source') return 'v3.2 • OSS';
  return 'v1.0 • Release';
};

const getDistinctStackSummary = (technologies, dateLabel = '', metricLabel = '') => {
  if (!Array.isArray(technologies) || technologies.length === 0) return '';
  const used = `${dateLabel} ${metricLabel}`.toLowerCase();
  const distinct = technologies.filter((tech) => !used.includes(tech.toLowerCase()));
  const selected = distinct.length > 0 ? distinct.slice(0, 2) : technologies.slice(0, 2);
  return selected.join(' · ');
};

function ProjectCard({ project, idx, onSelectProject }) {
  const [imageFailed, setImageFailed] = useState(false);
  const dateLabel = getProjectDateLabel(project);
  const eyebrowNum = project.eyebrow
    ? project.eyebrow.split('/')[0].trim()
    : `0${(idx % 4) + 1}`;
  const metricLabel = project.metrics
    ? project.metrics.split('·')[0].trim()
    : project.category;
  const stackSummary = getDistinctStackSummary(project.technologies, dateLabel, metricLabel);

  const handleOpen = () => {
    sound.playPop();
    onSelectProject(project);
  };

  return (
    <div
      className="project-deck-card group"
      onMouseEnter={() => sound.playHover()}
      onClick={handleOpen}
      role="button"
      tabIndex={0}
      aria-label={`Inspect ${project.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
    >
      {/* Inset 2:1 Project Visual Frame */}
      <div className="project-card-visual-wrap">
        <div className="project-card-image-box">
          {!imageFailed && project.image && (
            <img
              src={getResponsiveImageUrl(project.image, 600, 75)}
              srcSet={`${getResponsiveImageUrl(project.image, 480, 72)} 480w, ${getResponsiveImageUrl(project.image, 800, 75)} 800w, ${project.image} 1200w`}
              sizes="(max-width: 768px) 92vw, 380px"
              alt={project.title}
              className="project-card-img"
              loading="lazy"
              decoding="async"
              width="380"
              height="190"
              onError={() => setImageFailed(true)}
            />
          )}

          <div className="project-card-arrow-badge" aria-hidden="true">
            <ArrowUpRight size={13} />
          </div>
        </div>
      </div>

      {/* Hierarchical Card Body */}
      <div className="project-card-body">
        <div className="project-card-meta-row">
          <span className="project-card-eyebrow">
            <span className="project-card-num">{eyebrowNum}</span>
            <span className="project-pill-sep">/</span>
            <span>{project.category}</span>
          </span>
          <span className="project-date-eyebrow">{dateLabel}</span>
        </div>

        <div className="project-card-main">
          <h3 className="project-card-title">{project.title}</h3>
          <p className="project-card-desc">{project.description}</p>
        </div>

        {(metricLabel || stackSummary) && (
          <div className="project-card-footer-meta">
            <span className="project-card-highlight">{metricLabel}</span>
            {stackSummary && <span className="project-card-tech">{stackSummary}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectsSection({ projects = [], onSelectProject }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [viewMode, setViewMode] = useState('grid');
  const [failedListIds, setFailedListIds] = useState({});
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(MOBILE_WORK_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(MOBILE_WORK_MEDIA_QUERY);
    const updateMatch = () => setIsMobile(mql.matches);
    updateMatch();

    if (mql.addEventListener) {
      mql.addEventListener('change', updateMatch);
      return () => mql.removeEventListener('change', updateMatch);
    }
    mql.addListener(updateMatch);
    return () => mql.removeListener(updateMatch);
  }, []);

  const categories = ['All', ...new Set(projects.map((p) => p.category))];

  const filtered =
    activeCategory === 'All'
      ? projects
      : projects.filter((p) => p.category === activeCategory);

  const displayProjects = filtered;

  return (
    <section id="work" className="work-section">
      <div className="container">
        {/* Section Header */}
        <ScrollReveal variant="fade-up" distance={20} duration={0.6}>
          <div className="work-header">
            <div>
              <div className="work-eyebrow">01 / SELECTED WORK</div>
              <h2 className="work-heading">
                <span className="work-heading-serif">Built in the open.</span>
              </h2>
            </div>

            {/* View Mode Toggle: Grid & List (Desktop/Tablet only) */}
            {!isMobile && (
              <div className="work-view-controls">
              <div className="work-view-toggle">
                <button
                  type="button"
                  onMouseEnter={() => sound.playHover()}
                  onClick={() => {
                    sound.playClick();
                    setViewMode('grid');
                  }}
                  className={`work-view-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                  title="Grid / Deck view"
                  aria-label="Grid / Deck view"
                  aria-pressed={viewMode === 'grid'}
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onMouseEnter={() => sound.playHover()}
                  onClick={() => {
                    sound.playClick();
                    setViewMode('list');
                  }}
                  className={`work-view-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                  title="List view"
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                >
                  <List size={15} />
                </button>
              </div>
              </div>
            )}
          </div>
        </ScrollReveal>

        {/* Category Pills Bar */}
        <ScrollReveal variant="fade-up" distance={14} delay={0.06} duration={0.55}>
          <div className="work-filter-bar">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`project-cat-pill ${active ? 'active' : ''}`}
                  aria-pressed={active}
                  onMouseEnter={() => sound.playHover()}
                  onClick={() => {
                    sound.playClick();
                    setActiveCategory(cat);
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </ScrollReveal>

        {/* Mobile Vertical Expandable Cards (<= 720px); Desktop Grid/List (> 720px) unchanged */}
        {isMobile ? (
          <MobileExpandableProjects projects={displayProjects} />
        ) : viewMode === 'grid' ? (
          <ScrollReveal variant="fade-up" distance={24} duration={0.65}>
            <div className={displayProjects.length <= 1 ? 'project-static-grid single' : 'project-static-grid'}>
              {displayProjects.map((project, idx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  idx={idx}
                  onSelectProject={onSelectProject}
                />
              ))}
            </div>
          </ScrollReveal>
        ) : (
          <div className="project-list">
            {filtered.map((project, idx) => (
              <div
                key={project.id}
                className="project-list-row"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${project.title}`}
                onMouseEnter={() => sound.playHover()}
                onClick={() => {
                  sound.playPop();
                  onSelectProject(project);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    sound.playPop();
                    onSelectProject(project);
                  }
                }}
              >
                <div className="project-list-left">
                  <div className="project-list-thumb">
                    {!failedListIds[project.id] && project.image && (
                      <img
                        src={getResponsiveImageUrl(project.image, 140, 75)}
                        alt={project.title}
                        loading="lazy"
                        decoding="async"
                        width="68"
                        height="34"
                        onError={() =>
                          setFailedListIds((prev) => ({ ...prev, [project.id]: true }))
                        }
                      />
                    )}
                  </div>
                  <div className="project-list-info">
                    <div className="project-list-meta">
                      <span className="project-card-eyebrow">
                        <span className="project-card-num">0{idx + 1}</span>
                        <span className="project-pill-sep">/</span>
                        <span>{project.category}</span>
                      </span>
                      <span className="project-list-metric">
                        {project.metrics ? project.metrics.split('·')[0].trim() : ''}
                      </span>
                    </div>
                    <div className="project-list-title">{project.title}</div>
                  </div>
                </div>

                <div className="project-list-right">
                  <span className="project-list-action-label">Inspect</span>
                  <ArrowUpRight size={16} className="project-list-arrow" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
