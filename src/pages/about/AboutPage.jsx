import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { GithubIcon, TwitterIcon, TelegramIcon, LinkedinIcon } from '../../components/Icons';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import EmailShowcase from '../../components/EmailShowcase';
import { sound } from '../../utils/soundEffects';
import './AboutPage.css';

const ABOUT_SECTIONS = [
  { id: 'about-overview', label: 'Overview' },
  { id: 'about-story', label: 'Story' },
  { id: 'about-beyond-academics', label: 'Beyond Academics' },
  { id: 'about-approach', label: 'Approach' },
  { id: 'about-current-focus', label: 'Current Focus' },
  { id: 'about-connect', label: 'Connect' }
];

export default function AboutPage({
  aboutData,
  personal = {},
  onCopyEmail,
  showToast,
  onNavigate
}) {
  const [activeInterestIdx, setActiveInterestIdx] = useState(0);
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Ayush Aryan // About';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  if (!aboutData) return null;

  const email = personal?.chanhCard?.email || personal?.email || 'contact@ayusharyan.in';
  const socials = personal?.chanhCard?.socials || {};

  const socialLinks = [
    { name: 'GitHub', url: socials.github || 'https://github.com/ayusharyaneth/', icon: GithubIcon },
    { name: 'X', url: socials.twitter || 'https://x.com/ayusharyaneth', icon: TwitterIcon },
    { name: 'Telegram', url: socials.telegram || 'https://t.me/ayusharyaneth', icon: TelegramIcon },
    { name: 'LinkedIn', url: socials.linkedin || 'https://www.linkedin.com/in/theayusharyan', icon: LinkedinIcon }
  ];

  const handleMouseMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  return (
    <article className="about-page">
      <BendingPageNav sections={ABOUT_SECTIONS} ariaLabel="About page sections" />

      {/* Blueprint Intro Frame (Matches Site Hero Signature) */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.5}>
        <header
          id="about-overview"
          ref={frameRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`screen-box blueprint-hero-card about-hero-frame ${isHovered ? 'is-hovered' : ''}`}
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
            <div className="about-top-bar">
              <button
                type="button"
                className="about-back-btn"
                onClick={() => {
                  sound.playClick();
                  onNavigate?.('home');
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Home</span>
              </button>

              <span className="about-title-badge">
                <span className="about-title-slash">//</span>
                <span>about</span>
              </span>
            </div>

            <h1 className="about-headline">{aboutData.headline}</h1>
            <p className="about-intro">{aboutData.intro}</p>

            <div className="about-meta-strip">
              {aboutData.meta?.map((item) => (
                <div key={item.label} className="about-meta-item">
                  <span className="about-meta-label">{item.label}</span>
                  <span className="about-meta-value">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </header>
      </ScrollReveal>

      {/* Band 1: Asymmetric Story + Pull Quote */}
      <ScrollReveal variant="fade-up" distance={18} duration={0.55}>
        <section id="about-story" className="about-story-band" aria-labelledby="about-story-heading">
          <div className="about-story-lead">
            <span className="about-eyebrow">{aboutData.story.label}</span>
            <h2 id="about-story-heading" className="about-pull-quote">
              {aboutData.story.title}
            </h2>
          </div>
          <div className="about-prose">
            {aboutData.story.paragraphs.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Band 2: Interactive Focus Explorer (Desktop) + Clean Inline List (Mobile) */}
      <ScrollReveal variant="fade-up" distance={18} duration={0.55}>
        <section id="about-beyond-academics" className="about-explore-band" aria-labelledby="about-interests-heading">
          <div className="about-band-header">
            <span className="about-eyebrow">{aboutData.interests.label}</span>
            <h2 id="about-interests-heading" className="about-band-title">
              <span className="heading-accent-underline">{aboutData.interests.title}</span>
            </h2>
          </div>

          {(() => {
            const items = aboutData.interests.items || [];
            const activeItem = items[activeInterestIdx] || items[0];
            return (
              <>
                <div className="about-explore-split">
                  <div className="about-explore-tabs" role="tablist" aria-label="Areas of interest">
                    {items.map((item, idx) => {
                      const isActive = idx === activeInterestIdx;
                      return (
                        <button
                          key={item.index}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`about-explore-tab ${isActive ? 'active' : ''}`}
                          onClick={() => {
                            sound.playClick();
                            setActiveInterestIdx(idx);
                          }}
                        >
                          <span className="about-explore-num">{item.index}</span>
                          <span className="about-explore-label">{item.area}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeItem && (
                    <div className="about-explore-detail-pane" role="tabpanel">
                      <span className="about-explore-detail-kicker">
                        Focus {activeItem.index}
                      </span>
                      <h3 className="about-explore-detail-title">{activeItem.area}</h3>
                      <p className="about-explore-detail-text">{activeItem.detail}</p>
                    </div>
                  )}
                </div>

                <div className="about-explore-mobile-list">
                  {items.map((item) => (
                    <div key={item.index} className="about-explore-mobile-item">
                      <h3 className="about-explore-mobile-title">{item.area}</h3>
                      <p className="about-explore-mobile-text">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </section>
      </ScrollReveal>

      {/* Band 3: 3-Column Principles Ledger + Current Focus Strip */}
      <ScrollReveal variant="fade-up" distance={18} duration={0.55}>
        <section id="about-approach" className="about-approach-band" aria-labelledby="about-approach-heading">
          <div className="about-band-header">
            <span className="about-eyebrow">{aboutData.approach.label}</span>
            <h2 id="about-approach-heading" className="about-band-title">
              <span className="heading-accent-underline">{aboutData.approach.title}</span>
            </h2>
          </div>

          <div className="about-ledger">
            {aboutData.approach.principles.map((p, idx) => (
              <div key={p.name} className="about-ledger-col">
                <span className="about-ledger-num">0{idx + 1}</span>
                <h3 className="about-ledger-title">{p.name}</h3>
                <p className="about-ledger-text">{p.text}</p>
              </div>
            ))}
          </div>

          <div id="about-current-focus" className="about-focus-strip">
            <div className="about-focus-copy">
              <span className="about-eyebrow">{aboutData.currentFocus.label}</span>
              <p className="about-focus-text">{aboutData.currentFocus.body}</p>
            </div>

            <button
              type="button"
              className="about-next-link"
              onClick={() => {
                sound.playClick();
                onNavigate?.('skills');
              }}
            >
              <span>Explore Skills</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </section>
      </ScrollReveal>

      {/* Band 4: Editorial Closing Connect Section */}
      <ScrollReveal variant="fade-up" distance={18} duration={0.55}>
        <section id="about-connect" className="about-connect-band" aria-labelledby="about-connect-heading">
          <div className="about-connect-intro">
            <span className="about-eyebrow">05 / Connect</span>
            <h2 id="about-connect-heading" className="about-connect-heading">
              Say hello or <span className="about-connect-heading-serif">explore my work.</span>
            </h2>
            <p className="about-connect-sub">
              Always open to chatting about Android tools, Linux, personal finance, or Web3.
            </p>
          </div>

          <div className="about-connect-panel">
            <div className="about-connect-group">
              <span className="about-connect-label">Direct Email</span>
              <EmailShowcase
                email={email}
                onCopyEmail={onCopyEmail}
                showToast={showToast}
                className="about-email-showcase"
              />
            </div>

            <div className="about-connect-group">
              <span className="about-connect-label">Elsewhere</span>
              <div className="about-connect-grid">
                {socialLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.name}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-connect-link"
                      onClick={() => sound.playClick()}
                    >
                      <span className="about-connect-link-main">
                        <Icon size={14} className="about-connect-icon" />
                        <span>{item.name}</span>
                      </span>
                      <ArrowUpRight size={13} className="about-connect-arrow" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </article>
  );
}
