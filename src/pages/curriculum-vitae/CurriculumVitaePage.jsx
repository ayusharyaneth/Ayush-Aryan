import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  Globe,
  GraduationCap,
  Mail,
  MapPin
} from 'lucide-react';
import { GithubIcon, LinkedinIcon, TelegramIcon, TwitterIcon } from '../../components/Icons';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import ThemeToggleButton from '../../components/ThemeToggleButton';
import { sound } from '../../utils/soundEffects';
import { CV_EXTERNAL_URL, PORTFOLIO_EXTERNAL_URL } from '../../utils/routing';
import './CurriculumVitaePage.css';

const PROTOCOL_WWW_PATTERN = /^https?:\/\/(www\.)?/;
const UPDATED_LABEL = new Date().toLocaleDateString('en-US', {
  month: 'short',
  year: 'numeric'
});

function formatCompactUrl(url = '') {
  return String(url).replace(PROTOCOL_WWW_PATTERN, '').replace(/\/$/, '');
}

export default function CurriculumVitaePage({
  cvData,
  personal = {},
  skillsData = {},
  projects = [],
  socials = [],
  onCopyEmail,
  showToast,
  onNavigate,
  isStandaloneCvHost = false,
  theme = 'dark',
  onToggleTheme
}) {
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState('/avatars/cv-photo.jpg');

  useEffect(() => {
    const prevTitle = document.title;
    const ownerName = personal.name || 'Ayush Aryan';
    const nextTitle = `${ownerName} // Curriculum Vitae`;
    const nextDescription =
      cvData?.summaryLead ||
      'Curriculum Vitae — academic background, skills, work experience, and projects.';
    const nextUrl = isStandaloneCvHost ? CV_EXTERNAL_URL : 'https://ayusharyan.in/curriculum-vitae';

    document.title = nextTitle;

    const metaUpdates = [
      { selector: 'meta[name="description"]', attr: 'content', value: nextDescription },
      { selector: 'meta[property="og:title"]', attr: 'content', value: nextTitle },
      { selector: 'meta[property="og:description"]', attr: 'content', value: nextDescription },
      { selector: 'meta[property="og:url"]', attr: 'content', value: nextUrl },
      { selector: 'meta[name="twitter:title"]', attr: 'content', value: nextTitle },
      { selector: 'meta[name="twitter:description"]', attr: 'content', value: nextDescription },
      { selector: 'link[rel="canonical"]', attr: 'href', value: nextUrl }
    ];

    const restored = metaUpdates.map(({ selector, attr, value }) => {
      const el = document.querySelector(selector);
      const prev = el?.getAttribute(attr) ?? null;
      if (el) el.setAttribute(attr, value);
      return { el, attr, prev };
    });

    return () => {
      document.title = prevTitle;
      restored.forEach(({ el, attr, prev }) => {
        if (el && prev !== null) {
          el.setAttribute(attr, prev);
        }
      });
    };
  }, [personal.name, cvData?.summaryLead, isStandaloneCvHost]);

  const skillGroups = useMemo(() => skillsData?.groups || [], [skillsData]);
  const educationList = useMemo(() => cvData?.education || [], [cvData]);
  const experienceList = useMemo(() => cvData?.experience || [], [cvData]);
  const currentlyWorkingList = useMemo(() => cvData?.currentlyWorkingOn || [], [cvData]);
  const certificationsList = useMemo(
    () => (cvData?.certifications || []).filter(Boolean),
    [cvData]
  );
  const orderedProjects = useMemo(() => {
    const portfolioIndex = projects.findIndex((item) => item.id === 'ayush-portfolio');
    if (portfolioIndex <= 0) return projects;
    return [
      projects[portfolioIndex],
      ...projects.slice(0, portfolioIndex),
      ...projects.slice(portfolioIndex + 1)
    ];
  }, [projects]);

  const cvSections = useMemo(() => {
    const sections = [{ id: 'cv-overview', label: 'Overview' }];
    if (cvData?.summaryLead || cvData?.summaryBody?.length) {
      sections.push({ id: 'cv-summary', label: 'Summary' });
    }
    if (educationList.length > 0) {
      sections.push({ id: 'cv-education', label: 'Education' });
    }
    if (experienceList.length > 0) {
      sections.push({ id: 'cv-experience', label: 'Experience' });
    }
    if (currentlyWorkingList.length > 0) {
      sections.push({ id: 'cv-currently-working', label: 'Working On' });
    }
    if (projects.length > 0) {
      sections.push({ id: 'cv-projects', label: 'Projects' });
    }
    if (skillGroups.length > 0) {
      sections.push({ id: 'cv-skills', label: 'Skills' });
    }
    if (certificationsList.length > 0) {
      sections.push({ id: 'cv-certifications', label: 'Credentials' });
    }
    sections.push({ id: 'cv-contact', label: 'Contact' });
    return sections;
  }, [
    cvData,
    educationList.length,
    experienceList.length,
    currentlyWorkingList.length,
    projects.length,
    skillGroups.length,
    certificationsList.length
  ]);

  if (!cvData) return null;

  const websiteUrl = cvData.website || 'https://ayusharyan.in';
  const websiteLabel = cvData.websiteLabel || formatCompactUrl(websiteUrl);
  const email = personal.email || 'contact@ayusharyan.in';

  const handleMouseMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleCopyEmailClick = () => {
    sound.playClick();
    if (onCopyEmail) {
      onCopyEmail();
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(email).catch(() => {});
      showToast?.(`Copied ${email} to clipboard`, 'copy');
    }
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 1800);
  };

  const focusAreas = ['Pharmacy', 'Web3', 'Forex', 'React'];

  const SOCIAL_ICON_MAP = {
    GitHub: GithubIcon,
    LinkedIn: LinkedinIcon,
    'Twitter / X': TwitterIcon,
    Telegram: TelegramIcon
  };

  const contactProfiles = [
    {
      label: 'Website',
      value: websiteLabel,
      href: websiteUrl,
      Icon: Globe
    },
    ...socials.map((social) => ({
      label: social.name === 'Twitter / X' ? 'X' : social.name,
      value: social.username || formatCompactUrl(social.url),
      href: social.url,
      Icon: SOCIAL_ICON_MAP[social.name] || Globe
    }))
  ];

  return (
    <article className={`cv-page${isStandaloneCvHost ? ' cv-page--standalone' : ''}`}>
      <BendingPageNav sections={cvSections} ariaLabel="Curriculum Vitae page sections" />

      {/* Screen-only Top Bar: Navigation + Route Marker + Theme / Download */}
      <div className="cv-utility-bar cv-print-hide">
        <div className="cv-utility-left">
          {isStandaloneCvHost ? (
            <a
              href={PORTFOLIO_EXTERNAL_URL}
              className="cv-back-btn"
              onClick={() => sound.playClick()}
              title="Back to Ayush Aryan portfolio"
            >
              <ArrowLeft size={13} className="cv-back-icon" aria-hidden="true" />
              <span>ayusharyan.in</span>
            </a>
          ) : (
            <button
              type="button"
              className="cv-back-btn"
              onClick={() => {
                sound.playClick();
                onNavigate?.('home');
              }}
            >
              <ArrowLeft size={13} className="cv-back-icon" aria-hidden="true" />
              <span>Home</span>
            </button>
          )}
        </div>

        <div className="cv-title-badge" aria-hidden="true">
          <span className="cv-title-slash">//</span>
          <span>curriculum vitae</span>
        </div>

        <div className="cv-utility-actions">
          {isStandaloneCvHost && onToggleTheme && (
            <>
              <ThemeToggleButton
                theme={theme}
                onToggle={onToggleTheme}
                className="btn-icon cv-standalone-theme-btn"
                size={14}
              />
              <span className="cv-utility-divider" aria-hidden="true" />
            </>
          )}

          <a
            href="/Ayush_Aryan_CV.pdf"
            download="Ayush_Aryan_CV.pdf"
            className="cv-download-btn"
            onClick={() => sound.playClick()}
            onMouseEnter={() => sound.playHover()}
            aria-label="Download Curriculum Vitae PDF"
            title="Download Ayush_Aryan_CV.pdf"
          >
            <Download size={13} aria-hidden="true" />
            <span>Download CV</span>
          </a>
        </div>
      </div>

      {/* Editorial CV Document */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.45}>
        <div className="screen-box cv-sheet">
          {/* Masthead / Profile Header */}
          <header
            id="cv-overview"
            ref={frameRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={`blueprint-hero-card cv-masthead ${isHovered ? 'is-hovered' : ''}`}
          >
            <div className="blueprint-border-line blueprint-line-top" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-bottom" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-left" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-right" aria-hidden="true" />

            <div
              className="blueprint-spotlight cv-print-hide"
              style={{
                opacity: isHovered ? 1 : 0,
                background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, var(--hero-spotlight, rgba(255, 255, 255, 0.045)), transparent 65%)`
              }}
              aria-hidden="true"
            />

            <div className="cv-masthead-inner">
              {/* Masthead Meta Strip */}
              <div className="cv-mh-meta-row">
                <div className="cv-mh-meta-chip is-doc-meta">
                  <Calendar size={12} className="cv-mh-chip-icon" aria-hidden="true" />
                  <span>Updated {UPDATED_LABEL}</span>
                </div>

                <div className="cv-mh-meta-links">
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cv-mh-meta-chip is-link"
                  >
                    <Globe size={12} className="cv-mh-chip-icon" aria-hidden="true" />
                    <span>{websiteLabel}</span>
                    <ArrowUpRight
                      size={11}
                      className="cv-mh-chip-arrow cv-print-hide"
                      aria-hidden="true"
                    />
                  </a>

                  <a
                    href={`mailto:${email}`}
                    className="cv-mh-meta-chip is-link"
                  >
                    <Mail size={12} className="cv-mh-chip-icon" aria-hidden="true" />
                    <span>{email}</span>
                  </a>
                </div>
              </div>

              {/* Identity Band */}
              <div className="cv-mh-identity">
                {avatarSrc && (
                  <div className="cv-avatar-shell">
                    <div className="cv-avatar-frame">
                      <img
                        src={avatarSrc}
                        alt={`${personal.name || 'Ayush Aryan'} profile portrait`}
                        width={78}
                        height={78}
                        loading="eager"
                        onError={() => setAvatarSrc('')}
                      />
                    </div>
                    <span
                      className="cv-avatar-dot cv-print-hide"
                      title={personal.statusText || 'Open to collaborations'}
                      aria-hidden="true"
                    />
                  </div>
                )}

                <div className="cv-mh-titles">
                  <div className="cv-mh-name-row">
                    <h1 className="cv-mh-name">
                      <span>Ayush</span>{' '}
                      <span className="cv-mh-name-accent">Aryan</span>
                    </h1>

                    <div className="cv-mh-availability cv-print-hide">
                      <span className="cv-status-pulse" aria-hidden="true" />
                      <span>Open to collaborations</span>
                    </div>
                  </div>

                  {Array.isArray(cvData.roles) && cvData.roles.length > 0 ? (
                    <ul className="cv-mh-roles" aria-label="Primary focus roles">
                      {cvData.roles.map((role) => (
                        <li key={role} className="cv-role-pill">
                          <span className="cv-role-pip" aria-hidden="true" />
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    (cvData.headline || personal.title) && (
                      <p className="cv-mh-headline">
                        {cvData.headline || personal.title}
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Structured Editorial Two-Column Body */}
          <div className="cv-body-grid">
            {/* Sidebar Rail: Profile, Skills & Contact */}
            <aside className="cv-sidebar" aria-label="Profile details, technical skills, and contact">
              <section id="cv-profile" className="cv-side-section">
                <h2 className="cv-section-eyebrow">Profile</h2>
                <div className="cv-profile-card">
                  <div className="cv-profile-row">
                    <div className="cv-profile-label">
                      <GraduationCap size={12} aria-hidden="true" />
                      <span>Academic</span>
                    </div>
                    <div className="cv-profile-val">
                      {cvData.profileAcademic ||
                        educationList[0]?.qualification?.replace(/\s*\([^)]*\)$/, '') ||
                        'Bachelor of Pharmacy'}
                    </div>
                  </div>

                  {educationList[0]?.location && (
                    <div className="cv-profile-row">
                      <div className="cv-profile-label">
                        <Building2 size={12} aria-hidden="true" />
                        <span>Institution</span>
                      </div>
                      <div className="cv-profile-val">
                        {educationList[0].location}
                      </div>
                    </div>
                  )}

                  <div className="cv-profile-row">
                    <div className="cv-profile-label">
                      <MapPin size={12} aria-hidden="true" />
                      <span>Location</span>
                    </div>
                    <div className="cv-profile-val">
                      {personal.location || 'Uttarakhand, India'}
                    </div>
                  </div>

                  {cvData.workPreference && (
                    <div className="cv-profile-row">
                      <div className="cv-profile-label">
                        <Briefcase size={12} aria-hidden="true" />
                        <span>Work Preference</span>
                      </div>
                      <div className="cv-profile-val">
                        {cvData.workPreference}
                      </div>
                    </div>
                  )}

                  {cvData.orcid && (
                    <div className="cv-profile-row">
                      <div className="cv-profile-label">
                        <svg
                          viewBox="0 0 16 16"
                          width="12"
                          height="12"
                          className="cv-orcid-icon"
                          aria-hidden="true"
                        >
                          <circle cx="8" cy="8" r="8" fill="#A6CE39" />
                          <path
                            d="M5.2 4.8a.65.65 0 1 1-1.3 0 .65.65 0 0 1 1.3 0Zm-1.15 1.7h1.02v5.15H4.05V6.5Zm2.45 0h2.08c1.96 0 2.84 1.3 2.84 2.58 0 1.4-1.08 2.57-2.83 2.57H6.5V6.5Zm1.02.9v3.36h.99c1.29 0 1.84-.86 1.84-1.68 0-.96-.63-1.68-1.84-1.68h-.99Z"
                            fill="#ffffff"
                          />
                        </svg>
                        <span>ORCID</span>
                      </div>
                      <a
                        id="cy-effective-orcid-url"
                        href={cvData.orcidUrl || `https://orcid.org/${cvData.orcid}`}
                        target="_blank"
                        rel="me noopener noreferrer"
                        className="cv-orcid-link"
                      >
                        <span>{cvData.orcid}</span>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  <div className="cv-profile-row cv-profile-focus-row">
                    <div className="cv-profile-label">
                      <Compass size={12} aria-hidden="true" />
                      <span>Focus</span>
                    </div>
                    <ul className="cv-focus-grid" aria-label="Primary focus areas">
                      {focusAreas.map((item) => (
                        <li key={item} className="cv-focus-cell">
                          <span className="cv-focus-dot" aria-hidden="true" />
                          <span className="cv-focus-name">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {personal.statusText && (
                    <div className="cv-profile-status">
                      <span className="cv-status-dot" aria-hidden="true" />
                      <span>{personal.statusText}</span>
                    </div>
                  )}
                </div>
              </section>

              {skillGroups.length > 0 && (
                <section id="cv-skills" className="cv-side-section cv-skills-section">
                  <h2 className="cv-section-eyebrow">Skills</h2>
                  <div className="cv-skills-stack">
                    {skillGroups.map((group, groupIndex) => {
                      const cleanTitle = group.label.replace(/^\d+\s*\/\s*/, '');
                      const isPractical = group.status === 'practical';
                      const orderNum = String(groupIndex + 1).padStart(2, '0');
                      const items = group.items || [];

                      return (
                        <div
                          key={group.id}
                          className={`cv-skill-group ${
                            isPractical ? 'is-practical' : 'is-exploring'
                          }`}
                        >
                          <div className="cv-skill-group-head">
                            <div className="cv-skill-title-wrap">
                              <span className="cv-skill-index">{orderNum}</span>
                              <h3>{cleanTitle}</h3>
                            </div>
                            {group.badge ? (
                              <span className="cv-skill-badge is-exploring">
                                {group.badge}
                              </span>
                            ) : (
                              <span className="cv-skill-count" aria-hidden="true">
                                {String(items.length).padStart(2, '0')}
                              </span>
                            )}
                          </div>
                          <ul className="cv-skill-list">
                            {items.map((skill) => (
                              <li
                                key={skill.name}
                                className={`cv-skill-row ${
                                  isPractical ? 'is-practical' : 'is-exploring'
                                }`}
                              >
                                <div className="cv-skill-row-head">
                                  <span className="cv-skill-pip" aria-hidden="true" />
                                  <span className="cv-skill-name">{skill.name}</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </aside>

            {/* Hairline Editorial Column Rule */}
            <div className="cv-col-divider" role="separator" aria-hidden="true" />

            {/* Main Editorial Column: Summary, Education, Experience, Projects */}
            <div className="cv-main">
              {/* Summary */}
              {(cvData.summaryLead || cvData.summaryBody?.length > 0) && (
                <section id="cv-summary" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Summary</h2>
                  <div className="cv-summary-card">
                    <p className="cv-summary-text">
                      {[cvData.summaryLead, ...(cvData.summaryBody || [])]
                        .filter(Boolean)
                        .join(' ')}
                    </p>

                    {Array.isArray(cvData.summaryPillars) &&
                      cvData.summaryPillars.length > 0 && (
                        <dl className="cv-summary-pillars">
                          {cvData.summaryPillars.map((pillar) => (
                            <div key={pillar.label} className="cv-summary-pillar">
                              <dt>{pillar.label}</dt>
                              <dd>{pillar.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                  </div>
                </section>
              )}

              {/* Education */}
              {educationList.length > 0 && (
                <section id="cv-education" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Education</h2>
                  <div className="cv-entry-list">
                    {educationList.map((edu, idx) => (
                      <div key={idx} className="cv-entry-item cv-edu-item">
                        <div className="cv-entry-head">
                          <div>
                            <h3 className="cv-entry-title">{edu.qualification}</h3>
                            <p className="cv-entry-sub">{edu.location}</p>
                          </div>
                          {edu.status && (
                            <span className="cv-entry-badge">{edu.status}</span>
                          )}
                        </div>
                        {edu.focus && <p className="cv-entry-desc">{edu.focus}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Work Experience */}
              {experienceList.length > 0 && (
                <section id="cv-experience" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Work Experience</h2>
                  <div className="cv-entry-list">
                    {experienceList.map((exp, idx) => {
                      const hasHeaderText = Boolean(
                        exp.role || exp.organization || exp.location
                      );
                      return (
                        <div key={idx} className="cv-entry-item cv-exp-item">
                          {(hasHeaderText || exp.scope) && (
                            <div className="cv-entry-head">
                              {hasHeaderText && (
                                <div>
                                  {exp.role && (
                                    <h3 className="cv-entry-title">{exp.role}</h3>
                                  )}
                                  {(exp.organization || exp.location) && (
                                    <p className="cv-entry-sub">
                                      {[exp.organization, exp.location].filter(Boolean).join(' · ')}
                                    </p>
                                  )}
                                </div>
                              )}
                              {exp.scope && (
                                <span className="cv-entry-badge">{exp.scope}</span>
                              )}
                            </div>
                          )}

                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="cv-highlights-list">
                              {exp.highlights.map((item, itemIdx) => (
                                <li key={itemIdx}>{item}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Currently Working On */}
              {currentlyWorkingList.length > 0 && (
                <section id="cv-currently-working" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Currently Working On</h2>
                  <div className="cv-projects-list">
                    {currentlyWorkingList.map((item, idx) => (
                      <article key={item.name || idx} className="cv-project-card">
                        {(item.stack || item.status) && (
                          <div className="cv-project-meta">
                            {item.stack && (
                              <span className="cv-project-kicker">{item.stack}</span>
                            )}
                            {item.status && (
                              <span className="cv-project-stack">{item.status}</span>
                            )}
                          </div>
                        )}
                        <div className="cv-project-title-row">
                          <h3 className="cv-entry-title">{item.name}</h3>
                        </div>
                        {item.description && (
                          <p className="cv-project-tagline">{item.description}</p>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Projects */}
              {orderedProjects.length > 0 && (
                <section id="cv-projects" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Projects</h2>
                  <div className="cv-projects-list">
                    {orderedProjects.map((project, index) => {
                      const liveDemoUrl =
                        project.demoUrl &&
                        project.demoUrl !== project.githubUrl &&
                        !project.demoUrl.includes('github.com')
                          ? project.demoUrl
                          : null;
                      const orderIndex = String(index + 1).padStart(2, '0');

                      return (
                        <article key={project.id} className="cv-project-card">
                          <div className="cv-project-meta">
                            <span className="cv-project-kicker">
                              {orderIndex}
                              {project.category ? ` · ${project.category}` : ''}
                            </span>
                            {project.dateLabel && (
                              <span className="cv-project-stack">{project.dateLabel}</span>
                            )}
                          </div>

                          <div className="cv-project-title-row">
                            <h3 className="cv-entry-title">{project.title}</h3>
                            {liveDemoUrl && (
                              <a
                                href={liveDemoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cv-project-link"
                              >
                                <span>{formatCompactUrl(liveDemoUrl)}</span>
                                <ArrowUpRight size={12} aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          {(project.tagline || project.description) && (
                            <p className="cv-project-tagline">
                              {project.tagline || project.description}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Verified Certifications & Achievements — only rendered if present */}
              {certificationsList.length > 0 && (
                <section id="cv-certifications" className="cv-main-section">
                  <h2 className="cv-section-eyebrow">Certifications &amp; Achievements</h2>
                  <div className="cv-entry-list">
                    {certificationsList.map((cert, idx) => (
                      <div key={idx} className="cv-entry-item">
                        <div className="cv-entry-head">
                          <h3 className="cv-entry-title">{cert.title}</h3>
                          {cert.date && <span className="cv-entry-badge">{cert.date}</span>}
                        </div>
                        {cert.issuer && <p className="cv-entry-sub">{cert.issuer}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>

          {/* Full-Width Editorial Contact & Profiles Band */}
          <footer id="cv-contact" className="cv-contact-band">
            <div className="cv-contact-band-top">
              <h2 className="cv-section-eyebrow">Contact &amp; Profiles</h2>

              <div className="cv-contact-email-bar">
                <a href={`mailto:${email}`} className="cv-contact-email-link">
                  <Mail size={13} aria-hidden="true" />
                  <span>{email}</span>
                </a>
                <button
                  type="button"
                  className="cv-copy-pill cv-print-hide"
                  onClick={handleCopyEmailClick}
                  aria-label={`Copy ${email}`}
                >
                  {emailCopied ? <Check size={11} /> : <Copy size={11} />}
                  <span>{emailCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="cv-contact-links-list" aria-label="External profiles">
              {contactProfiles.map((profile) => {
                const IconComp = profile.Icon;
                return (
                  <a
                    key={profile.label}
                    href={profile.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cv-contact-link-row"
                  >
                    <span className="cv-contact-icon-box" aria-hidden="true">
                      <IconComp size={14} />
                    </span>
                    <span className="cv-contact-meta">
                      <span className="cv-contact-platform">{profile.label}</span>
                      <span className="cv-contact-handle">{profile.value}</span>
                    </span>
                    <ArrowUpRight size={13} className="cv-contact-arrow" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </footer>
        </div>
      </ScrollReveal>
    </article>
  );
}
