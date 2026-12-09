import React, { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  MapPin,
  Mail,
  QrCode,
  User,
  X
} from 'lucide-react';
import {
  TwitterIcon,
  GithubIcon,
  TelegramIcon,
  LinkedinIcon,
  BuyMeACoffeeIcon
} from '../../components/Icons';
import { sound } from '../../utils/soundEffects';
import { haptic } from '../../utils/haptic';
import { ScrollRevealGroup, ScrollRevealItem } from '../../components/ScrollReveal';
import './HeroSection.css';

export default function HeroSection({ personal, onCopyEmail, onNavigateSupport }) {
  // Avatar toggle / cycle state (Opening Pic vs Clicked Pic)
  const [avatarIndex, setAvatarIndex] = useState(0);
  const avatarPhotos = [
    '/avatars/avatar-primary.png',
    '/avatars/avatar-secondary.png'
  ];

  // QR code display toggle state (matching manishx.in reference)
  const [showQr, setShowQr] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  const [emailCopied, setEmailCopied] = useState(false);

  // Blueprint hover highlight & mouse spotlight tracking (manishx.in reference)
  const heroCardRef = useRef(null);
  const emailTimerRef = useRef(null);
  const qrCloseBtnRef = useRef(null);
  const qrPrevFocusRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleCardMouseMove = (e) => {
    if (!heroCardRef.current) return;
    const rect = heroCardRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const handleCardMouseEnter = () => {
    setIsHovered(true);
  };

  const handleCardMouseLeave = () => {
    setIsHovered(false);
  };

  const handleCopyEmailAddress = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    haptic(45);
    sound.playSuccess();
    onCopyEmail(chanh.email);
    setEmailCopied(true);
    if (emailTimerRef.current) clearTimeout(emailTimerRef.current);
    emailTimerRef.current = setTimeout(() => setEmailCopied(false), 2000);
  };

  // Focus management for QR modal + cleanup email timer
  useEffect(() => {
    if (isQrModalOpen) {
      qrPrevFocusRef.current = document.activeElement;
      qrCloseBtnRef.current?.focus();
    } else if (qrPrevFocusRef.current instanceof HTMLElement) {
      qrPrevFocusRef.current.focus();
      qrPrevFocusRef.current = null;
    }
  }, [isQrModalOpen]);

  useEffect(() => {
    return () => {
      if (emailTimerRef.current) clearTimeout(emailTimerRef.current);
    };
  }, []);

  // Keyboard shortcut listener to reflect 'C' keypress on the copy button and 'Esc' for modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isQrModalOpen) {
        setIsQrModalOpen(false);
        return;
      }
      const tag = e.target.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'c') {
        setEmailCopied(true);
        if (emailTimerRef.current) clearTimeout(emailTimerRef.current);
        emailTimerRef.current = setTimeout(() => setEmailCopied(false), 2000);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQrModalOpen]);

  const handleAvatarClick = () => {
    sound.playPop();
    if (showQr) {
      setIsQrModalOpen(true);
    } else {
      setAvatarIndex((prev) => (prev + 1) % avatarPhotos.length);
    }
  };

  const handleQrToggle = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    sound.playPop();
    setShowQr((prev) => !prev);
  };

  const chanh = personal?.chanhCard || {
    role1: {
      title: 'Working on',
      company: 'KeepAlive',
      url: 'https://github.com/ayusharyaneth/keepalive'
    },
    location: 'Uttarakhand, India',
    email: 'contact@ayusharyan.in',
    socials: {
      twitter: 'https://x.com/ayusharyaneth',
      github: 'https://github.com/ayusharyaneth/',
      telegram: 'https://t.me/ayusharyaneth',
      linkedin: 'https://www.linkedin.com/in/theayusharyan',
      buymeacoffee: 'https://buymeacoffee.com/ayusharyaneth'
    }
  };

  const socialLinks = [
    { name: 'X', icon: TwitterIcon, url: chanh.socials?.twitter || 'https://x.com/ayusharyaneth' },
    { name: 'GitHub', icon: GithubIcon, url: chanh.socials?.github || 'https://github.com/ayusharyaneth/' },
    { name: 'Telegram', icon: TelegramIcon, url: chanh.socials?.telegram || 'https://t.me/ayusharyaneth' },
    { name: 'LinkedIn', icon: LinkedinIcon, url: chanh.socials?.linkedin || 'https://www.linkedin.com/in/theayusharyan' },
    { name: 'Buy Me a Coffee', icon: BuyMeACoffeeIcon, url: chanh.socials?.buymeacoffee || 'https://buymeacoffee.com/ayusharyaneth' }
  ];

  return (
    <section
      id="top"
      style={{
        paddingTop: '24px',
        paddingBottom: '28px',
        position: 'relative'
      }}
    >
      <div className="container">
        {/* Main Hero Card with architectural blueprint dashed border & hover highlight (manishx.in reference) */}
        <ScrollRevealGroup
          as="div"
          ref={heroCardRef}
          onMouseMove={handleCardMouseMove}
          onMouseEnter={handleCardMouseEnter}
          onMouseLeave={handleCardMouseLeave}
          className={`screen-box hero-card blueprint-hero-card ${isHovered ? 'is-hovered' : ''}`}
          style={{
            padding: '36px 32px'
          }}
          stagger={0.08}
          delayChildren={0.04}
        >
          {/* Architectural Blueprint Dashed Border Lines with Overshoots */}
          <div className="blueprint-border-line blueprint-line-top" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-bottom" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-left" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-right" aria-hidden="true" />

          {/* Interactive Mouse Spotlight Radial Glow */}
          <div
            className="blueprint-spotlight"
            style={{
              opacity: isHovered ? 1 : 0,
              background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, var(--hero-spotlight, rgba(255,255,255,0.04)), transparent 65%)`
            }}
            aria-hidden="true"
          />

          {/* Profile Bar with Dual Avatar Reveal & QR Code Toggle */}
          <ScrollRevealItem distance={16}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '22px' }}>
              <div className="hero-avatar-wrapper">
                <div
                  onClick={handleAvatarClick}
                  onMouseEnter={() => sound.playHover()}
                  className="avatar-container"
                  title={showQr ? "Click to enlarge QR Code" : "Click to switch photo"}
                >
                  {/* Photo 1 (Default / Opening Pic) */}
                  <img
                    src="/avatars/avatar-primary-128.png"
                    srcSet="/avatars/avatar-primary-128.png 1x, /avatars/avatar-primary-256.png 2x"
                    width="78"
                    height="78"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/avatars/avatar-primary.png';
                    }}
                    alt={personal.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      position: 'absolute',
                      inset: 0,
                      opacity: !showQr && avatarIndex === 0 ? 1 : 0,
                      transition: 'opacity 0.3s ease, transform 0.4s ease'
                    }}
                  />
                  {/* Photo 2 (Secondary / Clicked Pic) */}
                  <img
                    src="/avatars/avatar-secondary-128.png"
                    srcSet="/avatars/avatar-secondary-128.png 1x, /avatars/avatar-secondary-256.png 2x"
                    width="78"
                    height="78"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/avatars/avatar-secondary.png';
                    }}
                    alt={`${personal.name} avatar secondary`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      position: 'absolute',
                      inset: 0,
                      opacity: !showQr && avatarIndex === 1 ? 1 : 0,
                      transition: 'opacity 0.3s ease, transform 0.4s ease'
                    }}
                  />
                  {/* QR Code Images (Dark & Light Mode) */}
                  <img
                    src={personal?.qrCodeDark || personal?.qrCode || "/qr/qr-dark.png"}
                    width="78"
                    height="78"
                    loading="lazy"
                    alt="QR Code"
                    className="hero-qr-code-img hero-qr-code-dark"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      position: 'absolute',
                      inset: 0,
                      opacity: showQr ? 1 : 0,
                      transition: 'opacity 0.3s ease, transform 0.4s ease'
                    }}
                  />
                  <img
                    src={personal?.qrCodeLight || "/qr/qr-light.png"}
                    width="78"
                    height="78"
                    loading="lazy"
                    alt="QR Code"
                    className="hero-qr-code-img hero-qr-code-light"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      position: 'absolute',
                      inset: 0,
                      opacity: showQr ? 1 : 0,
                      transition: 'opacity 0.3s ease, transform 0.4s ease'
                    }}
                  />
                  {/* Click Badge (hidden while displaying QR) */}
                  {!showQr && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '3px',
                        right: '3px',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 0 8px var(--accent)'
                      }}
                    >
                      <span style={{ fontSize: '9px', color: '#000', fontWeight: 'bold' }}>✦</span>
                    </div>
                  )}
                </div>

                {/* QR Toggle Button at top of DP (manishx.in reference) */}
                <button
                  type="button"
                  onClick={handleQrToggle}
                  onMouseEnter={() => sound.playHover()}
                  className="qr-toggle-btn"
                  title={showQr ? "Switch back to photo" : "Show QR Code"}
                  aria-label={showQr ? "Switch back to photo" : "Show QR Code"}
                >
                  {showQr ? <User size={13} strokeWidth={2.2} /> : <QrCode size={13} strokeWidth={2.2} />}
                </button>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <h1
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: '1.55rem',
                      fontWeight: 700,
                      letterSpacing: '-0.025em',
                      lineHeight: 1.15,
                      color: 'var(--text-primary)'
                    }}
                  >
                    {personal.name}
                  </h1>
                </div>
                <div
                  style={{
                    fontSize: '0.82rem',
                    fontFamily: 'var(--font-family-mono)',
                    color: 'var(--text-muted)'
                  }}
                >
                  {personal.title}
                </div>
              </div>
            </div>
          </ScrollRevealItem>

          {/* Chanh Dai Signature Hero Box */}
          <ScrollRevealItem distance={18}>
            <div className="chanh-hero-wrapper">
              {/* Top Social Row - Clean, clear background */}
              <div className="chanh-top-strip">
                {/* Handwritten "Follow Me" placed OUTSIDE the card dashed border, pointing directly at the first social button */}
                <div className="chanh-outside-connect">
                  <span className="chanh-connect-text">Follow Me</span>
                  <svg
                    width="46"
                    height="34"
                    viewBox="0 0 46 34"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="chanh-connect-arrow"
                    aria-hidden="true"
                  >
                    <path d="M 5 4 C 5 16, 16 24, 44 24" />
                    <path d="M 36 18 L 44 24 L 36 30" />
                  </svg>
                </div>

                <div className="chanh-social-row">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="chanh-social-btn"
                        title={item.name}
                        onMouseEnter={() => sound.playHover()}
                        onClick={() => sound.playClick()}
                      >
                        <Icon size={14} />
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Two-Column Information Grid */}
              <div className="chanh-info-grid">
                {/* Left Column */}
                <div className="chanh-grid-column">
                  <div className="chanh-grid-item">
                    <span
                      className="chanh-badge"
                      title="Support / Buy Me a Coffee"
                      aria-label="Support / Buy Me a Coffee"
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => sound.playHover()}
                      onClick={() => {
                        sound.playClick();
                        onNavigateSupport?.();
                      }}
                    >
                      <BuyMeACoffeeIcon size={14} />
                    </span>
                    <div className="chanh-item-text">
                      <span>{chanh.role1.title}</span>
                      <a
                        href={chanh.role1.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="chanh-handle"
                        onMouseEnter={() => sound.playHover()}
                        onClick={() => sound.playClick()}
                      >
                        {chanh.role1.company}
                      </a>
                    </div>
                  </div>

                  <div className="chanh-grid-item">
                    <span className="chanh-badge">
                      <MapPin size={13} />
                    </span>
                    <div className="chanh-item-text">
                      <span>{chanh.location}</span>
                    </div>
                  </div>

                  <div className="chanh-grid-item">
                    <span className="chanh-badge">
                      <Mail size={13} />
                    </span>
                    <div className="chanh-item-text chanh-email-row">
                      <a
                        href={`mailto:${chanh.email}`}
                        className="chanh-link"
                        title={`Send email to ${chanh.email}`}
                        onMouseEnter={() => sound.playHover()}
                        onClick={() => sound.playClick()}
                      >
                        {chanh.email}
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyEmailAddress}
                        onMouseEnter={() => sound.playHover()}
                        className={`chanh-email-copy-btn ${emailCopied ? 'copied' : ''}`}
                        title={emailCopied ? 'Copied' : 'Copy email (or press C)'}
                        aria-label={emailCopied ? 'Email address copied' : 'Copy email address'}
                      >
                        {emailCopied ? (
                          <Check size={12} strokeWidth={2.4} className="chanh-copy-check-icon" />
                        ) : (
                          <Copy size={12} strokeWidth={1.8} className="chanh-copy-idle-icon" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: About / Bio Text */}
                <div className="chanh-grid-column right-col chanh-about-col">
                  <p className="chanh-about-text">
                    {personal.shortBio}
                  </p>
                </div>
              </div>
            </div>
          </ScrollRevealItem>
        </ScrollRevealGroup>
      </div>

      {/* QR Code Modal for High-Res Phone Scanning */}
      {isQrModalOpen && (
        <div
          className="qr-modal-backdrop"
          onClick={() => {
            sound.playPop();
            setIsQrModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Scan QR Code"
            className="qr-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="qr-modal-header">
              <div className="qr-modal-title">
                <QrCode size={16} style={{ color: 'var(--accent)' }} />
                <span>Scan QR Code</span>
              </div>
              <button
                ref={qrCloseBtnRef}
                type="button"
                className="qr-modal-close"
                onClick={() => {
                  sound.playPop();
                  setIsQrModalOpen(false);
                }}
                aria-label="Close QR Modal"
              >
                <X size={15} />
              </button>
            </div>
            <div className="qr-modal-image-wrapper">
              <img
                src={personal?.qrCodeDark || personal?.qrCode || "/qr/qr-dark.png"}
                alt="QR Code (Dark)"
                className="qr-modal-img qr-modal-img-dark"
              />
              <img
                src={personal?.qrCodeLight || "/qr/qr-light.png"}
                alt="QR Code (Light)"
                className="qr-modal-img qr-modal-img-light"
              />
            </div>
            <p className="qr-modal-caption">
              Scan with your mobile camera to quickly connect.
            </p>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 640px) {
          .hero-card {
            padding: 24px 20px !important;
          }
        }
      `}</style>
    </section>
  );
}
