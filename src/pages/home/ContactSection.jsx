import React, { useState, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  TwitterIcon,
  GithubIcon,
  TelegramIcon,
  LinkedinIcon,
  BuyMeACoffeeIcon
} from '../../components/Icons';
import EmailShowcase from '../../components/EmailShowcase';
import { sound } from '../../utils/soundEffects';
import './ContactSection.css';

/**
 * Editorial Contact Section
 * Balanced 2-column blueprint layout matching Hero, About, and Skills
 */
export default function ContactSection({
  personal = {},
  onCopyEmail,
  showToast
}) {
  const prefersReducedMotion = useReducedMotion();
  const contactCardRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleCardMouseMove = (e) => {
    if (!contactCardRef.current) return;
    const rect = contactCardRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const contactEmail =
    personal?.chanhCard?.email || personal?.email || 'contact@ayusharyan.in';

  const socialLinks = [
    { name: 'X', icon: TwitterIcon, url: personal?.chanhCard?.socials?.twitter || 'https://x.com/ayusharyaneth' },
    { name: 'GitHub', icon: GithubIcon, url: personal?.chanhCard?.socials?.github || 'https://github.com/ayusharyaneth/' },
    { name: 'Telegram', icon: TelegramIcon, url: personal?.chanhCard?.socials?.telegram || 'https://t.me/ayusharyaneth' },
    { name: 'LinkedIn', icon: LinkedinIcon, url: personal?.chanhCard?.socials?.linkedin || 'https://www.linkedin.com/in/theayusharyan' },
    { name: 'Buy Me a Coffee', icon: BuyMeACoffeeIcon, url: personal?.chanhCard?.socials?.buymeacoffee || 'https://buymeacoffee.com/ayusharyaneth' }
  ];

  const easeSmooth = [0.16, 1, 0.3, 1];

  return (
    <section id="contact" className="editorial-contact-section">
      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div
          ref={contactCardRef}
          onMouseMove={handleCardMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`contact-editorial-card blueprint-hero-card ${isHovered ? 'is-hovered' : ''}`}
        >
          {/* Architectural Blueprint Dashed Border Lines */}
          <div className="blueprint-border-line blueprint-line-top" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-bottom" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-left" aria-hidden="true" />
          <div className="blueprint-border-line blueprint-line-right" aria-hidden="true" />

          {/* Interactive Mouse Spotlight */}
          <div
            className="blueprint-spotlight"
            style={{
              opacity: isHovered ? 1 : 0,
              background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, var(--hero-spotlight, rgba(255, 255, 255, 0.045)), transparent 65%)`
            }}
            aria-hidden="true"
          />

          <motion.div
            initial={prefersReducedMotion ? {} : { opacity: 0, y: 12 }}
            whileInView={prefersReducedMotion ? {} : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: easeSmooth }}
            className="contact-editorial-grid"
          >
            {/* Left Column: Understated Editorial Heading & Invitation */}
            <div className="contact-editorial-intro">
              <div className="contact-eyebrow">02 / Get in Touch</div>
              <h2 className="contact-heading">
                Let&apos;s <span className="contact-heading-serif">connect.</span>
              </h2>
              <p className="contact-statement-text">
                Always open to conversations around Android tools, Linux utilities, personal finance ideas, or Web3.
              </p>
            </div>

            {/* Right Column: Primary Email Showcase + Verified Social Links */}
            <div className="contact-editorial-actions">
              <div className="contact-method-group">
                <span className="contact-method-label">Direct Email</span>
                <EmailShowcase
                  email={contactEmail}
                  onCopyEmail={onCopyEmail}
                  showToast={showToast}
                  className="contact-email-bar"
                />
              </div>

              <div className="contact-method-group">
                <span className="contact-method-label">Elsewhere</span>
                <div className="contact-social-row">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="contact-social-pill"
                        onClick={() => sound.playClick()}
                        title={item.name}
                        aria-label={item.name}
                      >
                        <Icon size={14} />
                        <span className="contact-social-label">{item.name}</span>
                        <ArrowUpRight size={12} className="contact-social-arrow" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
