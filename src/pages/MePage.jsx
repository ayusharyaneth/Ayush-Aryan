import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Mail,
  Smartphone,
  Sparkles
} from 'lucide-react';
import { GithubIcon, TwitterIcon, TelegramIcon, LinkedinIcon } from '../components/common/Icons';
import { ScrollReveal } from '../components/common/ScrollReveal';
import BendingPageNav from '../components/common/BendingPageNav';
import ScrollFlyingCards from '../components/common/ScrollFlyingCards';
import { ME_SECTIONS } from '../data/portfolioData';
import { sound } from '../utils/soundEffects';
import './MePage.css';

function CardIconBadge({ icon: Icon, label }) {
  return (
    <div className="me-card-visual">
      <div className="me-card-icon-ring">
        <Icon size={34} strokeWidth={1.6} />
      </div>
      <span className="me-card-visual-caption">{label}</span>
    </div>
  );
}

export default function MePage({
  aboutData,
  personal = {},
  onCopyEmail,
  onNavigate
}) {
  const [emailCopied, setEmailCopied] = useState(false);
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Ayush Aryan // Me';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const cards = useMemo(() => {
    if (!aboutData) return [];

    const name = personal?.name || 'Ayush Aryan';
    const location = personal?.location || 'Uttarakhand, India';
    const interests = aboutData.interests?.items || [];
    const principles = aboutData.approach?.principles || [];
    const firstParagraph = aboutData.story?.paragraphs?.[0] || '';
    const secondParagraph = aboutData.story?.paragraphs?.[1] || '';

    return [
      {
        id: 'identity',
        sectionId: 'me-identity',
        title: `${name} — B.Pharm & Builder`,
        description:
          aboutData.intro ||
          `B.Pharm student from ${location}, exploring software development and turning everyday problems into practical digital tools.`,
        icon: <CardIconBadge icon={GraduationCap} label={location} />
      },
      {
        id: 'story',
        sectionId: 'me-story',
        title: aboutData.story?.title || 'From pharmacy coursework to building practical software.',
        description:
          firstParagraph && secondParagraph
            ? `${firstParagraph} ${secondParagraph}`
            : firstParagraph || aboutData.headline,
        icon: <CardIconBadge icon={FlaskConical} label="Systematic Thinking" />
      },
      {
        id: 'android',
        sectionId: 'me-android',
        title: 'Android & Workflow Automation',
        description:
          interests.length >= 2
            ? `${interests[0].detail} ${interests[1].detail}`
            : 'Exploring Android app workflows, APK behavior, and TypeScript, Node.js, and shell scripts.',
        icon: <CardIconBadge icon={Smartphone} label="Mobile & Automation" />
      },
      {
        id: 'linux',
        sectionId: 'me-linux',
        title: 'Linux, VPS & Open Source',
        description:
          interests.length >= 4
            ? `${interests[2].detail} ${interests[3].detail}`
            : 'Managing lightweight Linux environments, tmux sessions, and publishing open-source repositories on GitHub.',
        icon: <CardIconBadge icon={GitBranch} label="Open Source · GitHub" />
      },
      {
        id: 'approach',
        sectionId: 'me-approach',
        title: aboutData.approach?.title || 'How I learn and build.',
        description:
          principles.length > 0
            ? principles.map((p) => `${p.name}: ${p.text}`).join(' ')
            : 'Solve real friction first, prefer lightweight tools, and experiment openly.',
        icon: <CardIconBadge icon={Compass} label="Engineering Principles" />
      },
      {
        id: 'next',
        sectionId: 'me-next',
        title: aboutData.currentFocus?.title || "What I'm exploring next.",
        description:
          [aboutData.currentFocus?.body, interests[4]?.detail].filter(Boolean).join(' ') ||
          'Balancing B.Pharm coursework with Linux, Android, and Web3 tooling.',
        icon: <CardIconBadge icon={Sparkles} label="Current Focus" />
      }
    ];
  }, [aboutData, personal]);

  if (!aboutData) return null;

  const email = personal?.chanhCard?.email || personal?.email || 'eth@ayusharyan.in';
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

  const handleEmailClick = () => {
    sound.playSuccess();
    onCopyEmail?.(email);
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2000);
  };

  return (
    <article className="me-page">
      <BendingPageNav sections={ME_SECTIONS} ariaLabel="Me page sections" />

      {/* Blueprint Intro Header matching site identity & About metadata */}
      <ScrollReveal variant="fade-up" distance={16} duration={0.5}>
        <header
          id="me-overview"
          ref={frameRef}
          onMouseMove={handleMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`screen-box blueprint-hero-card me-hero-frame ${isHovered ? 'is-hovered' : ''}`}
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
            <div className="me-top-bar">
              <button
                type="button"
                className="me-back-btn"
                onClick={() => {
                  sound.playClick();
                  onNavigate?.('home');
                }}
              >
                <ArrowLeft size={14} />
                <span>Back to Home</span>
              </button>

              <span className="me-title-badge">
                <span className="me-title-slash">//</span>
                <span>me</span>
              </span>
            </div>

            <h1 className="me-headline">{aboutData.headline}</h1>
            <p className="me-intro">{aboutData.intro}</p>

            <div className="me-meta-strip">
              {aboutData.meta?.map((item) => (
                <div key={item.label} className="me-meta-item">
                  <span className="me-meta-label">{item.label}</span>
                  <span className="me-meta-value">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </header>
      </ScrollReveal>

      {/* Scroll-Driven Flying Cards Showcase (from ScrollFlyingCards TSX reference) */}
      <ScrollFlyingCards
        backgroundText={'AYUSH\nARYAN'}
        cards={cards}
        className="me-flying-section"
      />

      {/* Closing Connect & Cross-Page Links */}
      <ScrollReveal variant="fade-up" distance={18} duration={0.55}>
        <section id="me-connect" className="me-connect-band" aria-labelledby="me-connect-heading">
          <div className="me-connect-copy">
            <span className="me-eyebrow">Connect</span>
            <h2 id="me-connect-heading" className="me-connect-heading">
              Say hello or explore more.
            </h2>
            <p className="me-connect-sub">
              {personal?.statusText || 'Always open to chatting about Android tools, Linux, personal finance, or Web3.'}
            </p>
          </div>

          <div className="me-connect-actions">
            <button
              type="button"
              className="me-connect-link primary"
              onClick={handleEmailClick}
            >
              {emailCopied ? <Check size={14} /> : <Mail size={14} />}
              <span>{emailCopied ? 'Copied email' : email}</span>
            </button>

            {socialLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="me-connect-link"
                  onClick={() => sound.playClick()}
                >
                  <Icon size={14} />
                  <span>{item.name}</span>
                  <ArrowUpRight size={13} />
                </a>
              );
            })}

            <button
              type="button"
              className="me-connect-link"
              onClick={() => {
                sound.playClick();
                onNavigate?.('about');
              }}
            >
              <span>Full About</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </section>
      </ScrollReveal>
    </article>
  );
}
