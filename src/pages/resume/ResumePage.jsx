import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download
} from 'lucide-react';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import { sound } from '../../utils/soundEffects';
import './ResumePage.css';

const GITHUB_URL_PATTERN = /^https?:\/\/(www\.)?/;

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
  const [avatarSrc, setAvatarSrc] = useState('/avatars/avatar-primary-256.png');

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${personal.name || 'Ayush Aryan'} // Resume`;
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
  const email = personal.email || 'eth@ayusharyan.in';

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

  const identityRows = [
    { label: 'Academic', value: educationList[0]?.qualification || 'B.Pharm Student' },
    { label: 'Location', value: personal.location || 'Uttarakhand, India' },
    { label: 'Focus', value: 'TypeScript · React · Web3 · Forex' },
    ...(personal.statusText ? [{ label: 'Status', value: personal.statusText }] : [])
  ];

  const contactRows = [
    {
      label: 'Email',
      value: email,
      href: `mailto:${email}`,
      copyable: true
    },
    {
      label: 'Website',
      value: websiteLabel,
      href: websiteUrl,
      external: true
    },
    ...socials.map((social) => ({
      label: social.name === 'Twitter / X' ? 'X' : social.name,
      value: social.username || formatCompactUrl(social.url),
      href: social.url,
      external: true
    }))
  ];

  return (
    <article className="resume-page">
      <BendingPageNav sections={resumeSections} ariaLabel="Resume page sections" />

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
            <span>resume</span>
          </div>

          <button
            type="button"
            className="resume-download-btn"
            onClick={handlePrintResume}
            onMouseEnter={() => sound.playHover()}
            aria-label="Download resume or save as PDF"
            title="Opens print dialog to save as PDF"
          >
            <Download size={14} aria-hidden="true" />
            <span>Download Resume</span>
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
              {/* Top Meta Strip */}
              <div className="resume-mh-meta-row">
                <div className="resume-mh-meta-block">
                  <span>{personal.location || 'Uttarakhand, India'}</span>
                </div>

                <div className="resume-mh-meta-block resume-mh-meta-right">
                  <a href={websiteUrl} target="_blank" rel="noopener noreferrer">
                    {websiteLabel}
                  </a>
                  <span className="resume-meta-sep" aria-hidden="true">·</span>
                  <a href={`mailto:${email}`}>{email}</a>
                </div>
              </div>

              <div className="resume-mh-rule resume-mh-rule-strong" aria-hidden="true" />

              {/* Identity Band */}
              <div className="resume-mh-identity">
                {avatarSrc && (
                  <div className="resume-avatar-frame">
                    <img
                      src={avatarSrc}
                      alt={`${personal.name || 'Ayush Aryan'} profile portrait`}
                      width={64}
                      height={64}
                      loading="eager"
                      onError={() => {
                        if (avatarSrc !== '/avatars/avatar-primary.png') {
                          setAvatarSrc('/avatars/avatar-primary.png');
                        } else {
                          setAvatarSrc('');
                        }
                      }}
                    />
                  </div>
                )}

                <div className="resume-mh-titles">
                  <h1 className="resume-mh-name">{personal.name || 'Ayush Aryan'}</h1>
                  <p className="resume-mh-headline">
                    {resumeData.headline || personal.title || 'Indie Builder & B.Pharm Student'}
                  </p>
                </div>
              </div>

              {/* Compact Role Strip */}
              {Array.isArray(resumeData.roles) && resumeData.roles.length > 0 && (
                <>
                  <div className="resume-mh-rule" aria-hidden="true" />
                  <div className="resume-mh-roles" aria-label="Primary focus roles">
                    {resumeData.roles.map((role, index) => (
                      <React.Fragment key={role}>
                        {index > 0 && (
                          <span className="resume-role-diamond" aria-hidden="true">
                            ◆
                          </span>
                        )}
                        <span>{role}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </>
              )}
            </div>
          </header>

          {/* Structured Editorial Two-Column Body */}
          <div className="resume-body-grid">
            {/* Sidebar Rail: Profile, Skills & Contact */}
            <aside className="resume-sidebar" aria-label="Profile details, technical skills, and contact">
              <section id="resume-profile" className="resume-side-section">
                <h2 className="resume-section-eyebrow">Profile</h2>
                <dl className="resume-identity-list">
                  {identityRows.map((row) => (
                    <div key={row.label} className="resume-identity-row">
                      <dt>{row.label}</dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {skillGroups.length > 0 && (
                <section id="resume-skills" className="resume-side-section">
                  <h2 className="resume-section-eyebrow">Skills</h2>
                  <div className="resume-skills-stack">
                    {skillGroups.map((group) => {
                      const cleanTitle = group.label.replace(/^\d+\s*\/\s*/, '');
                      const isPractical = group.status === 'practical';
                      return (
                        <div key={group.id} className="resume-skill-group">
                          <div className="resume-skill-group-head">
                            <h3>{cleanTitle}</h3>
                            <span
                              className={`resume-skill-badge ${
                                isPractical ? 'is-practical' : 'is-exploring'
                              }`}
                            >
                              {group.badge}
                            </span>
                          </div>
                          <ul className="resume-skill-pills">
                            {(group.items || []).map((skill) => (
                              <li
                                key={skill.name}
                                className={`resume-skill-pill ${
                                  isPractical ? 'is-practical' : 'is-exploring'
                                }`}
                                title={skill.note}
                              >
                                {skill.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Contact & Profiles (Compact dotted rows directly below Skills) */}
              <section id="resume-contact" className="resume-side-section resume-contact-side">
                <h2 className="resume-section-eyebrow">Contact &amp; Profiles</h2>
                <dl className="resume-identity-list resume-contact-list">
                  {contactRows.map((row) => (
                    <div key={row.label} className="resume-identity-row">
                      <dt>{row.label}</dt>
                      <dd className="resume-contact-dd">
                        <a
                          href={row.href}
                          target={row.external ? '_blank' : undefined}
                          rel={row.external ? 'noopener noreferrer' : undefined}
                        >
                          {row.value}
                        </a>
                        {row.copyable && (
                          <button
                            type="button"
                            className="resume-inline-copy-btn resume-print-hide"
                            onClick={handleCopyEmailClick}
                            aria-label={`Copy ${email}`}
                            title="Copy email"
                          >
                            {emailCopied ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            </aside>

            {/* Hairline Editorial Column Rule */}
            <div className="resume-col-divider" role="separator" aria-hidden="true" />

            {/* Main Editorial Column: Summary, Education, Experience, Projects */}
            <div className="resume-main">
              {/* Professional Summary */}
              {(resumeData.summaryLead || resumeData.summaryBody?.length > 0) && (
                <section id="resume-summary" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Professional Summary</h2>
                  {resumeData.summaryLead && (
                    <p className="resume-summary-lead">{resumeData.summaryLead}</p>
                  )}
                  <div className="resume-summary-prose">
                    {(resumeData.summaryBody || []).map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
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
                  <h2 className="resume-section-eyebrow">Independent Work &amp; Experience</h2>
                  <div className="resume-entry-list">
                    {experienceList.map((exp, idx) => (
                      <div key={idx} className="resume-entry-item resume-exp-item">
                        <div className="resume-entry-head">
                          <div>
                            <h3 className="resume-entry-title">{exp.role}</h3>
                            <p className="resume-entry-sub">
                              {exp.organization}
                              {exp.location ? ` · ${exp.location}` : ''}
                            </p>
                          </div>
                          {exp.scope && (
                            <span className="resume-entry-badge">{exp.scope}</span>
                          )}
                        </div>

                        {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                          <ul className="resume-highlights-list">
                            {exp.highlights.map((item, itemIdx) => (
                              <li key={itemIdx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Selected Projects */}
              {projects.length > 0 && (
                <section id="resume-projects" className="resume-main-section">
                  <h2 className="resume-section-eyebrow">Selected Projects</h2>
                  <div className="resume-projects-list">
                    {projects.map((project, index) => {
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

                          {project.tagline && (
                            <p className="resume-project-tagline">{project.tagline}</p>
                          )}

                          <p className="resume-entry-desc resume-project-desc">
                            {project.description}
                          </p>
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
        </div>
      </ScrollReveal>
    </article>
  );
}
