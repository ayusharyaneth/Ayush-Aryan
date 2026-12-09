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
import { sound } from '../../utils/soundEffects';
import './ResumePage.css';

const GITHUB_URL_PATTERN = /^https?:\/\/(www\.)?/;
const UPDATED_LABEL = new Date().toLocaleDateString('en-US', {
  month: 'short',
  year: 'numeric'
});

function formatCompactUrl(url = '') {
  return String(url).replace(GITHUB_URL_PATTERN, '').replace(/\/$/, '');
}

export default function ResumePage({
  resumeData,
  personal = {},
  skillsData = {},
  projects = [],
  socials = [],
  onCopyEmail,
  showToast,
  onNavigate
}) {
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState('/avatars/resume-photo.jpg');

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${personal.name || 'Ayush Aryan'} // Curriculum Vitae`;
    return () => {
      document.title = prevTitle;
    };
  }, [personal.name]);

  const skillGroups = useMemo(() => skillsData?.groups || [], [skillsData]);
  const educationList = useMemo(() => resumeData?.education || [], [resumeData]);
  const experienceList = useMemo(() => resumeData?.experience || [], [resumeData]);
  const certificationsList = useMemo(
    () => (resumeData?.certifications || []).filter(Boolean),
    [resumeData]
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

  const resumeSections = useMemo(() => {
    const sections = [{ id: 'resume-overview', label: 'Overview' }];
    if (resumeData?.summaryLead || resumeData?.summaryBody?.length) {
      sections.push({ id: 'resume-summary', label: 'Summary' });
    }
    if (educationList.length > 0) {
      sections.push({ id: 'resume-education', label: 'Education' });
    }
    if (experienceList.length > 0) {
      sections.push({ id: 'resume-experience', label: 'Experience' });
    }
    if (projects.length > 0) {
      sections.push({ id: 'resume-projects', label: 'Projects' });
    }
    if (skillGroups.length > 0) {
      sections.push({ id: 'resume-skills', label: 'Skills' });
    }
    if (certificationsList.length > 0) {
      sections.push({ id: 'resume-certifications', label: 'Credentials' });
    }
    sections.push({ id: 'resume-contact', label: 'Contact' });
    return sections;
  }, [
    resumeData,
    educationList.length,
    experienceList.length,
    projects.length,
    skillGroups.length,
    certificationsList.length
  ]);

  if (!resumeData) return null;

  const websiteUrl = resumeData.website || 'https://ayusharyan.in';
  const websiteLabel = resumeData.websiteLabel || formatCompactUrl(websiteUrl);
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

  const handlePrintResume = () => {
    sound.playClick();
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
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
    <article className="resume-page">
      <BendingPageNav sections={resumeSections} ariaLabel="Curriculum Vitae page sections" />

      {/* Screen-only Top Bar: Back + Download / Save as PDF */}
      <div className="resume-utility-bar resume-print-hide">
        <button
          type="button"
          className="resume-back-btn"
          onClick={() => {
            sound.playClick();
            onNavigate?.('home');
          }}
        >
          <ArrowLeft size={14} />
          <span>Home</span>
        </button>

        <div className="resume-utility-actions">
          <div className="resume-title-badge">
            <span className="resume-title-slash">//</span>
            <span>curriculum vitae</span>
          </div>

          <button
            type="button"
            className="resume-download-btn"
            onClick={handlePrintResume}
            onMouseEnter={() => sound.playHover()}
            aria-label="Download CV or save as PDF"
            title="Opens print dialog to save as PDF"
          >
            <Download size={14} aria-hidden="true" />
            <span>Download CV</span>
          </button>
        </div>
      </div>

      {/* Editorial CV Document */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.45}>
        <div className="screen-box resume-sheet">
          {/* Masthead / Profile Header */}
          <header
            id="resume-overview"
            ref={frameRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={`blueprint-hero-card resume-masthead ${isHovered ? 'is-hovered' : ''}`}
          >
            <div className="blueprint-border-line blueprint-line-top" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-bottom" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-left" aria-hidden="true" />
            <div className="blueprint-border-line blueprint-line-right" aria-hidden="true" />

            <div
              className="blueprint-spotlight resume-print-hide"
              style={{
                opacity: isHovered ? 1 : 0,
                background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, var(--hero-spotlight, rgba(255, 255, 255, 0.045)), transparent 65%)`
              }}
              aria-hidden="true"
            />

            <div className="resume-masthead-inner">
              {/* Masthead Meta Strip */}
              <div className="resume-mh-meta-row">
                <div className="resume-mh-meta-chip is-doc-meta">
                  <Calendar size={12} className="resume-mh-chip-icon" aria-hidden="true" />
                  <span>Updated {UPDATED_LABEL}</span>
                </div>

                <div className="resume-mh-meta-links">
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resume-mh-meta-chip is-link"
                  >
                    <Globe size={12} className="resume-mh-chip-icon" aria-hidden="true" />
                    <span>{websiteLabel}</span>
                    <ArrowUpRight
                      size={11}
                      className="resume-mh-chip-arrow resume-print-hide"
                      aria-hidden="true"
                    />
                  </a>

                  <a
                    href={`mailto:${email}`}
                    className="resume-mh-meta-chip is-link"
                  >
                    <Mail size={12} className="resume-mh-chip-icon" aria-hidden="true" />
                    <span>{email}</span>
                  </a>
                </div>
              </div>

              {/* Identity Band */}
              <div className="resume-mh-identity">
                {avatarSrc && (
                  <div className="resume-avatar-shell">
                    <div className="resume-avatar-frame">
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
                      className="resume-avatar-dot resume-print-hide"
                      title={personal.statusText || 'Open to collaborations'}
                      aria-hidden="true"
                    />
                  </div>
                )}

                <div className="resume-mh-titles">
                  <div className="resume-mh-name-row">
                    <h1 className="resume-mh-name">
                      <span>Ayush</span>{' '}
                      <span className="resume-mh-name-accent">Aryan</span>
                    </h1>

                    <div className="resume-mh-availability resume-print-hide">
                      <span className="resume-status-pulse" aria-hidden="true" />
                      <span>Open to collaborations</span>
                    </div>
                  </div>

                  {Array.isArray(resumeData.roles) && resumeData.roles.length > 0 ? (
                    <ul className="resume-mh-roles" aria-label="Primary focus roles">
                      {resumeData.roles.map((role) => (
                        <li key={role} className="resume-role-pill">
                          <span className="resume-role-pip" aria-hidden="true" />
                          <span>{role}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    (resumeData.headline || personal.title) && (
                      <p className="resume-mh-headline">
                        {resumeData.headline || personal.title}
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Structured Editorial Two-Column Body */}
          <div className="resume-body-grid">
            {/* Sidebar Rail: Profile, Skills & Contact */}
            <aside className="resume-sidebar" aria-label="Profile details, technical skills, and contact">
              <section id="resume-profile" className="resume-side-section">
                <h2 className="resume-section-eyebrow">Profile</h2>
                <div className="resume-profile-card">
                  <div className="resume-profile-row">
                    <div className="resume-profile-label">
                      <GraduationCap size={12} aria-hidden="true" />
                      <span>Academic</span>
                    </div>
                    <div className="resume-profile-val">
                      {resumeData.profileAcademic ||
                        educationList[0]?.qualification?.replace(/\s*\([^)]*\)$/, '') ||
                        'Bachelor of Pharmacy'}
                    </div>
                  </div>

                  {educationList[0]?.location && (
                    <div className="resume-profile-row">
                      <div className="resume-profile-label">
                        <Building2 size={12} aria-hidden="true" />
                        <span>Institution</span>
                      </div>
                      <div className="resume-profile-val">
                        {educationList[0].location}
                      </div>
                    </div>
                  )}

                  <div className="resume-profile-row">
                    <div className="resume-profile-label">
                      <MapPin size={12} aria-hidden="true" />
                      <span>Location</span>
                    </div>
                    <div className="resume-profile-val">
                      {personal.location || 'Uttarakhand, India'}
                    </div>
                  </div>

                  {resumeData.workPreference && (
                    <div className="resume-profile-row">
                      <div className="resume-profile-label">
                        <Briefcase size={12} aria-hidden="true" />
                        <span>Work Preference</span>
                      </div>
                      <div className="resume-profile-val">
                        {resumeData.workPreference}
                      </div>
                    </div>
                  )}

                  {resumeData.orcid && (
                    <div className="resume-profile-row">
                      <div className="resume-profile-label">
                        <svg
                          viewBox="0 0 16 16"
                          width="12"
                          height="12"
                          className="resume-orcid-icon"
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
                        href={resumeData.orcidUrl || `https://orcid.org/${resumeData.orcid}`}
                        target="_blank"
                        rel="me noopener noreferrer"
                        className="resume-orcid-link"
                      >
                        <span>{resumeData.orcid}</span>
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  <div className="resume-profile-row resume-profile-focus-row">
                    <div className="resume-profile-label">
                      <Compass size={12} aria-hidden="true" />
                      <span>Focus</span>
                    </div>
                    <ul className="resume-focus-grid" aria-label="Primary focus areas">
                      {focusAreas.map((item) => (
                        <li key={item} className="resume-focus-cell">
                          <span className="resume-focus-dot" aria-hidden="true" />
                          <span className="resume-focus-name">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {personal.statusText && (
                    <div className="resume-profile-status">
                      <span className="resume-status-dot" aria-hidden="true" />
                      <span>{personal.statusText}</span>
                    </div>
                  )}
                </div>
              </section>

              {skillGroups.length > 0 && (
                <section id="resume-skills" className="resume-side-section resume-skills-section">
                  <h2 className="resume-section-eyebrow">Skills</h2>
                  <div className="resume-skills-stack">
                    {skillGroups.map((group, groupIndex) => {
                      const cleanTitle = group.label.replace(/^\d+\s*\/\s*/, '');
                      const isPractical = group.status === 'practical';
                      const orderNum = String(groupIndex + 1).padStart(2, '0');
                      const items = group.items || [];

                      return (
                        <div
                          key={group.id}
                          className={`resume-skill-group ${
                            isPractical ? 'is-practical' : 'is-exploring'
                          }`}
                        >
                          <div className="resume-skill-group-head">
                            <div className="resume-skill-title-wrap">
                              <span className="resume-skill-index">{orderNum}</span>
                              <h3>{cleanTitle}</h3>
                            </div>
                            {group.badge ? (
                              <span className="resume-skill-badge is-exploring">
                                {group.badge}
                              </span>
                            ) : (
                              <span className="resume-skill-count" aria-hidden="true">
                                {String(items.length).padStart(2, '0')}
                              </span>
                            )}
                          </div>
                          <ul className="resume-skill-list">
                            {items.map((skill) => (
                              <li
                                key={skill.name}
                                className={`resume-skill-row ${
                                  isPractical ? 'is-practical' : 'is-exploring'
                                }`}
                              >
                                <div className="resume-skill-row-head">
                                  <span className="resume-skill-pip" aria-hidden="true" />
                                  <span className="resume-skill-name">{skill.name}</span>
                                </div>
                                {skill.note && (
                                  <span className="resume-skill-note">{skill.note}</span>
                                )}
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
            <div className="resume-col-divider" role="separator" aria-hidden="true" />

            {/* Main Editorial Column: Summary, Education, Experience, Projects */}
            <div className="resume-main">
              {/* Summary */}
              {(resumeData.summaryLead || resumeData.summaryBody?.length > 0) && (
                <section id="resume-summary" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Summary</h2>
                  <div className="resume-summary-card">
                    <p className="resume-summary-text">
                      {[resumeData.summaryLead, ...(resumeData.summaryBody || [])]
                        .filter(Boolean)
                        .join(' ')}
                    </p>

                    {Array.isArray(resumeData.summaryPillars) &&
                      resumeData.summaryPillars.length > 0 && (
                        <dl className="resume-summary-pillars">
                          {resumeData.summaryPillars.map((pillar) => (
                            <div key={pillar.label} className="resume-summary-pillar">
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
                <section id="resume-education" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Education</h2>
                  <div className="resume-entry-list">
                    {educationList.map((edu, idx) => (
                      <div key={idx} className="resume-entry-item resume-edu-item">
                        <div className="resume-entry-head">
                          <div>
                            <h3 className="resume-entry-title">{edu.qualification}</h3>
                            <p className="resume-entry-sub">{edu.location}</p>
                          </div>
                          {edu.status && (
                            <span className="resume-entry-badge">{edu.status}</span>
                          )}
                        </div>
                        {edu.focus && <p className="resume-entry-desc">{edu.focus}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Independent Experience */}
              {experienceList.length > 0 && (
                <section id="resume-experience" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Independent Work</h2>
                  <div className="resume-entry-list">
                    {experienceList.map((exp, idx) => {
                      const hasHeaderText = Boolean(
                        exp.role || exp.organization || exp.location
                      );
                      return (
                        <div key={idx} className="resume-entry-item resume-exp-item">
                          {(hasHeaderText || exp.scope) && (
                            <div className="resume-entry-head">
                              {hasHeaderText && (
                                <div>
                                  {exp.role && (
                                    <h3 className="resume-entry-title">{exp.role}</h3>
                                  )}
                                  {(exp.organization || exp.location) && (
                                    <p className="resume-entry-sub">
                                      {[exp.organization, exp.location].filter(Boolean).join(' · ')}
                                    </p>
                                  )}
                                </div>
                              )}
                              {exp.scope && (
                                <span className="resume-entry-badge">{exp.scope}</span>
                              )}
                            </div>
                          )}

                          {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                            <ul className="resume-highlights-list">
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

              {/* Selected Projects */}
              {orderedProjects.length > 0 && (
                <section id="resume-projects" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Selected Projects</h2>
                  <div className="resume-projects-list">
                    {orderedProjects.map((project, index) => {
                      const liveDemoUrl =
                        project.demoUrl &&
                        project.demoUrl !== project.githubUrl &&
                        !project.demoUrl.includes('github.com')
                          ? project.demoUrl
                          : null;
                      const orderIndex = String(index + 1).padStart(2, '0');

                      return (
                        <article key={project.id} className="resume-project-card">
                          <div className="resume-project-meta">
                            <span className="resume-project-kicker">
                              {orderIndex}
                              {project.category ? ` · ${project.category}` : ''}
                            </span>
                            {project.dateLabel && (
                              <span className="resume-project-stack">{project.dateLabel}</span>
                            )}
                          </div>

                          <div className="resume-project-title-row">
                            <h3 className="resume-entry-title">{project.title}</h3>
                            {liveDemoUrl && (
                              <a
                                href={liveDemoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="resume-project-link"
                              >
                                <span>{formatCompactUrl(liveDemoUrl)}</span>
                                <ArrowUpRight size={12} aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          {(project.tagline || project.description) && (
                            <p className="resume-project-tagline">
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
                <section id="resume-certifications" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Certifications &amp; Achievements</h2>
                  <div className="resume-entry-list">
                    {certificationsList.map((cert, idx) => (
                      <div key={idx} className="resume-entry-item">
                        <div className="resume-entry-head">
                          <h3 className="resume-entry-title">{cert.title}</h3>
                          {cert.date && <span className="resume-entry-badge">{cert.date}</span>}
                        </div>
                        {cert.issuer && <p className="resume-entry-sub">{cert.issuer}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>

          {/* Full-Width Editorial Contact & Profiles Band */}
          <footer id="resume-contact" className="resume-contact-band">
            <div className="resume-contact-band-top">
              <h2 className="resume-section-eyebrow">Contact &amp; Profiles</h2>

              <div className="resume-contact-email-bar">
                <a href={`mailto:${email}`} className="resume-contact-email-link">
                  <Mail size={13} aria-hidden="true" />
                  <span>{email}</span>
                </a>
                <button
                  type="button"
                  className="resume-copy-pill resume-print-hide"
                  onClick={handleCopyEmailClick}
                  aria-label={`Copy ${email}`}
                >
                  {emailCopied ? <Check size={11} /> : <Copy size={11} />}
                  <span>{emailCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="resume-contact-links-list" aria-label="External profiles">
              {contactProfiles.map((profile) => {
                const IconComp = profile.Icon;
                return (
                  <a
                    key={profile.label}
                    href={profile.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resume-contact-link-row"
                  >
                    <span className="resume-contact-icon-box" aria-hidden="true">
                      <IconComp size={14} />
                    </span>
                    <span className="resume-contact-meta">
                      <span className="resume-contact-platform">{profile.label}</span>
                      <span className="resume-contact-handle">{profile.value}</span>
                    </span>
                    <ArrowUpRight size={13} className="resume-contact-arrow" aria-hidden="true" />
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
