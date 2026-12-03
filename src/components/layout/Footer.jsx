import React from 'react';
import { ArrowUp } from 'lucide-react';
import { sound } from '../../utils/soundEffects';
import { smoothScrollTo } from '../../utils/smoothScroll';
import { ScrollReveal } from '../common/ScrollReveal';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer({ personal = {}, currentView = 'home', onNavigate }) {
  const scrollToTop = () => {
    sound.playClick();
    smoothScrollTo('top');
    if (currentView === 'home' && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handleLegalClick = (e, view) => {
    e.preventDefault();
    sound.playClick();
    onNavigate?.(view);
  };

  const legalLinks = [
    { id: 'privacy', label: 'Privacy', href: '/privacy' },
    { id: 'terms', label: 'Terms', href: '/terms' },
    { id: 'cookies', label: 'Cookies', href: '/cookies' }
  ];

  return (
    <footer className="footer-section">
      <div className="container">
        <ScrollReveal variant="fade-up" distance={16} duration={0.6}>
          <div className="footer-card">
            {/* Top Primary Row: Branding & Legal Links + Top */}
            <div className="footer-primary-row">
              {/* Left Column: Attribution */}
              <div className="footer-branding">
                <div className="footer-title">
                  <span className="footer-author-name">© {CURRENT_YEAR} {personal.name || 'Ayush Aryan'}</span>
                  <span className="footer-brand-dot" />
                </div>

                <div className="footer-copy-text">
                  <span>Uttarakhand, India · Built with React &amp; Vite.</span>
                </div>
              </div>

              {/* Right Column: Legal Navigation Links & Top Button */}
              <div className="footer-actions">
                <nav className="footer-legal-nav" aria-label="Legal">
                  {legalLinks.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handleLegalClick(e, item.id)}
                      className={`footer-legal-link ${currentView === item.id ? 'active' : ''}`}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>

                <button
                  type="button"
                  onClick={scrollToTop}
                  className="footer-back-to-top"
                  title="Scroll back to top"
                  aria-label="Top"
                >
                  <span>Top</span>
                  <ArrowUp size={13} />
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}
