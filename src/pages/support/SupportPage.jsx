import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  ChevronDown
} from 'lucide-react';
import {
  PayPalIcon,
  BuyMeACoffeeIcon,
  EthereumIcon,
  UsdtIcon,
  UsdcIcon,
  SolanaIcon,
  GithubIcon
} from '../../components/Icons';
import { ScrollReveal } from '../../components/ScrollReveal';
import BendingPageNav from '../../components/BendingPageNav';
import { sound } from '../../utils/soundEffects';
import { haptic } from '../../utils/haptic';
import './SupportPage.css';

const SUPPORT_SECTIONS = [
  { id: 'support-overview', label: 'Overview' },
  { id: 'support-quick', label: 'Quick Support' },
  { id: 'support-crypto', label: 'Crypto' },
  { id: 'support-why', label: 'Why It Helps' }
];

const SUPPORT_ALLOCATIONS = [
  { num: '01', title: 'Infrastructure', detail: 'Domains & VPS testing' },
  { num: '02', title: 'API Credits', detail: 'Security & AI endpoints' },
  { num: '03', title: 'Maintenance', detail: 'Time & open updates' }
];

export default function SupportPage({
  supportData = {},
  showToast,
  onNavigate
}) {
  const [copiedKey, setCopiedKey] = useState(null);
  const copyTimerRef = useRef(null);
  const frameRef = useRef(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const prevTitle = document.title;
    document.title = 'Ayush Aryan // Support';
    return () => {
      document.title = prevTitle;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopy = useCallback((text, key, label) => {
    haptic(45);
    sound.playSuccess();
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(text);
      }
    } catch {
      // fallback handled
    }
    setCopiedKey(key);
    if (showToast) {
      showToast(`${label} copied`, 'success');
    }
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedKey(null);
    }, 2200);
  }, [showToast]);

  const getCoinIcon = (coinKey) => {
    switch (coinKey) {
      case 'ETH':
        return <EthereumIcon size={17} />;
      case 'USDT':
        return <UsdtIcon size={17} />;
      case 'USDC':
        return <UsdcIcon size={17} />;
      case 'SOL':
        return <SolanaIcon size={17} />;
      default:
        return <EthereumIcon size={17} />;
    }
  };

  const cryptoList = supportData.crypto || [];
  const [selectedCoinKey, setSelectedCoinKey] = useState(cryptoList[0]?.key || 'ETH');

  const activeCoin = cryptoList.find((c) => c.key === selectedCoinKey) || cryptoList[0] || {};
  const availableNetworks = activeCoin.networks || [];

  const [selectedNetwork, setSelectedNetwork] = useState(() => {
    return availableNetworks[0] || '';
  });

  const handleCoinChange = (coinKey) => {
    sound.playClick();
    setSelectedCoinKey(coinKey);
    const targetCoin = cryptoList.find((c) => c.key === coinKey);
    if (targetCoin?.networks && targetCoin.networks.length > 0) {
      setSelectedNetwork(targetCoin.networks[0]);
    }
  };

  const addressInfo = activeCoin.networks
    ? activeCoin.addresses?.[selectedNetwork] || { badge: selectedNetwork, address: '' }
    : { badge: activeCoin.badge || activeCoin.label, address: activeCoin.address || '' };

  const currentAddress = addressInfo.address || '';
  const currentBadge = addressInfo.badge || selectedNetwork || activeCoin.label || '';

  const [isCoinDropdownOpen, setIsCoinDropdownOpen] = useState(false);
  const [isNetworkDropdownOpen, setIsNetworkDropdownOpen] = useState(false);
  const [coinDropUp, setCoinDropUp] = useState(false);
  const [networkDropUp, setNetworkDropUp] = useState(false);

  const coinDropdownRef = useRef(null);
  const networkDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (coinDropdownRef.current && !coinDropdownRef.current.contains(e.target)) {
        setIsCoinDropdownOpen(false);
      }
      if (networkDropdownRef.current && !networkDropdownRef.current.contains(e.target)) {
        setIsNetworkDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => document.removeEventListener('pointerdown', handleOutsideClick);
  }, []);

  const toggleCoinDropdown = () => {
    sound.playClick();
    if (!isCoinDropdownOpen && coinDropdownRef.current) {
      const rect = coinDropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setCoinDropUp(spaceBelow < 210 && spaceAbove > spaceBelow);
    }
    setIsCoinDropdownOpen((prev) => !prev);
    setIsNetworkDropdownOpen(false);
  };

  const toggleNetworkDropdown = () => {
    sound.playClick();
    if (!isNetworkDropdownOpen && networkDropdownRef.current) {
      const rect = networkDropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setNetworkDropUp(spaceBelow < 210 && spaceAbove > spaceBelow);
    }
    setIsNetworkDropdownOpen((prev) => !prev);
    setIsCoinDropdownOpen(false);
  };

  const handleMouseMove = (e) => {
    if (!frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
  };

  const quickPlatforms = (supportData.quickSupport || []).map((item) => {
    let icon = <BuyMeACoffeeIcon size={17} />;
    if (item.label.includes('PayPal')) {
      icon = <PayPalIcon size={17} />;
    }
    return { ...item, icon };
  });

  return (
    <article className="support-layout">
      <BendingPageNav sections={SUPPORT_SECTIONS} ariaLabel="Support page sections" />

      <div className="support-container">
        {/* Blueprint Header Frame (Consistent with AboutPage & SkillsPage) */}
        <ScrollReveal variant="fade-up" distance={16} duration={0.5}>
          <header
            id="support-overview"
            ref={frameRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={`screen-box blueprint-hero-card support-hero-frame ${isHovered ? 'is-hovered' : ''}`}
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
              <div className="support-top-bar">
                <button
                  type="button"
                  className="support-back-btn"
                  onClick={() => {
                    sound.playClick();
                    onNavigate?.('home');
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Back to Home</span>
                </button>

                <h1 className="support-title-badge">
                  <span className="support-title-slash">//</span>
                  <span>support</span>
                </h1>
              </div>

              <p className="support-headline">
                Support independent, practical open-source tools.
              </p>
              <p className="support-description">
                If DroidScan, KeepAlive, or any of my other utilities saved you time, you can chip in below. Even starring a repository or sharing feedback helps keep them going.
              </p>
            </div>
          </header>
        </ScrollReveal>

        {/* 01 / Quick Support */}
        <ScrollReveal variant="fade-up" distance={16} duration={0.55}>
          <section id="support-quick" className="support-band" aria-labelledby="support-quick-heading">
            <div className="support-band-aside">
              <span className="support-eyebrow">01 / Quick Support</span>
              <h2 id="support-quick-heading" className="support-band-heading">
                Direct platforms.
              </h2>
              <p className="support-band-note">
                Open a platform directly or copy the link to share.
              </p>
            </div>

            <div className="support-band-content">
              <div className="support-quick-grid">
                {quickPlatforms.map((platform) => {
                  const isCopied = copiedKey === `quick-${platform.label}`;
                  return (
                    <div key={platform.label} className="support-quick-card-wrap">
                      <a
                        href={platform.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="support-quick-card"
                        onClick={() => sound.playClick()}
                      >
                        <span className="support-quick-top">
                          <span className="support-quick-icon" aria-hidden="true">
                            {platform.icon}
                          </span>
                          <span className="support-quick-label">{platform.label}</span>
                        </span>
                        <span className="support-quick-subtext">{platform.subtext}</span>
                      </a>

                      <button
                        type="button"
                        className={`support-quick-copy ${isCopied ? 'support-quick-copy-copied' : ''}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleCopy(platform.url, `quick-${platform.label}`, `${platform.label} link`);
                        }}
                        title={isCopied ? 'Link copied!' : `Copy ${platform.label} link`}
                        aria-label={`Copy ${platform.label} link`}
                      >
                        {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* 02 / Crypto Direct Transfers */}
        <ScrollReveal variant="fade-up" distance={16} duration={0.55}>
          <section id="support-crypto" className="support-band" aria-labelledby="support-crypto-heading">
            <div className="support-band-aside">
              <span className="support-eyebrow">02 / Crypto</span>
              <h2 id="support-crypto-heading" className="support-band-heading">
                On-chain transfers.
              </h2>
              <p className="support-band-note">
                Select a token and network to reveal the matching address.
              </p>
            </div>

            <div className="support-band-content">
              <div className={`support-select-row ${availableNetworks.length > 0 ? 'support-select-row-networks' : ''}`}>
                {/* Coin Dropdown */}
                <div className="support-select" ref={coinDropdownRef}>
                  <span className="support-select-label">Coin</span>
                  <button
                    type="button"
                    className="support-select-trigger"
                    aria-expanded={isCoinDropdownOpen}
                    onClick={toggleCoinDropdown}
                  >
                    <span className="support-select-trigger-icon" aria-hidden="true">
                      {getCoinIcon(activeCoin.key)}
                    </span>
                    <span>{activeCoin.label || activeCoin.key}</span>
                    <ChevronDown className="support-select-chevron" size={15} />
                  </button>

                  {isCoinDropdownOpen && (
                    <ul
                      className={`support-select-listbox ${coinDropUp ? 'support-select-listbox-dropup' : ''}`}
                      role="listbox"
                      data-lenis-prevent
                      onWheel={(e) => e.stopPropagation()}
                      onTouchMove={(e) => e.stopPropagation()}
                    >
                      {cryptoList.map((coin) => {
                        const isSelected = coin.key === selectedCoinKey;
                        return (
                          <li
                            key={coin.key}
                            role="option"
                            aria-selected={isSelected}
                            className={`support-select-option ${isSelected ? 'support-select-option-selected' : ''}`}
                            onClick={() => {
                              handleCoinChange(coin.key);
                              setIsCoinDropdownOpen(false);
                            }}
                          >
                            <span className="support-select-option-icon" aria-hidden="true">
                              {getCoinIcon(coin.key)}
                            </span>
                            <span>{coin.label || coin.key}</span>
                            {isSelected && <Check className="support-select-check" size={14} />}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {/* Network Dropdown */}
                {availableNetworks.length > 0 && (
                  <div className="support-select" ref={networkDropdownRef}>
                    <span className="support-select-label">Network</span>
                    <button
                      type="button"
                      className="support-select-trigger"
                      aria-expanded={isNetworkDropdownOpen}
                      onClick={toggleNetworkDropdown}
                    >
                      <span>{selectedNetwork}</span>
                      <ChevronDown className="support-select-chevron" size={15} />
                    </button>

                    {isNetworkDropdownOpen && (
                      <ul
                        className={`support-select-listbox ${networkDropUp ? 'support-select-listbox-dropup' : ''}`}
                        role="listbox"
                        data-lenis-prevent
                        onWheel={(e) => e.stopPropagation()}
                        onTouchMove={(e) => e.stopPropagation()}
                      >
                        {availableNetworks.map((net) => {
                          const isSelected = net === selectedNetwork;
                          return (
                            <li
                              key={net}
                              role="option"
                              aria-selected={isSelected}
                              className={`support-select-option ${isSelected ? 'support-select-option-selected' : ''}`}
                              onClick={() => {
                                sound.playClick();
                                setSelectedNetwork(net);
                                setIsNetworkDropdownOpen(false);
                              }}
                            >
                              <span>{net}</span>
                              {isSelected && <Check className="support-select-check" size={14} />}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="support-address-box">
                <div className="support-address-row">
                  <span className="support-badge">{currentBadge}</span>
                  <span className="support-address" title={currentAddress}>
                    {currentAddress}
                  </span>

                  <div className="support-copy-wrap">
                    <button
                      type="button"
                      className={`support-copy-btn ${copiedKey === 'crypto' ? 'support-copy-btn-copied' : ''}`}
                      onClick={() => handleCopy(currentAddress, 'crypto', 'Wallet address')}
                      title={copiedKey === 'crypto' ? 'Address copied!' : 'Copy wallet address'}
                      aria-label="Copy wallet address"
                    >
                      {copiedKey === 'crypto' ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <p className="support-crypto-note">
                Double-check the selected network before sending—sending on the wrong network may result in permanent loss of funds.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 03 / Why It Helps & Closing */}
        <ScrollReveal variant="fade-up" distance={16} duration={0.55}>
          <section id="support-why" className="support-band" aria-labelledby="support-why-heading">
            <div className="support-band-aside">
              <span className="support-eyebrow">03 / Why It Helps</span>
              <h2 id="support-why-heading" className="support-band-heading">
                Keeping tools open.
              </h2>
              <p className="support-band-note">
                Direct backing for independent open-source utilities.
              </p>
            </div>

            <div className="support-band-content">
              <p className="support-prose">
                Contributions go directly toward domain and VPS testing costs, API credits, and time spent maintaining open-source utilities alongside my B.Pharm studies.
              </p>

              <div className="support-why-pillars">
                {SUPPORT_ALLOCATIONS.map((item) => (
                  <div key={item.num} className="support-why-pillar">
                    <span className="support-why-pillar-num">{item.num}</span>
                    <span className="support-why-pillar-title">{item.title}</span>
                    <span className="support-why-pillar-detail">{item.detail}</span>
                  </div>
                ))}
              </div>

              <div className="support-closing-grid">
                <a
                  href="https://github.com/ayusharyaneth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="support-closing-card is-featured"
                  onClick={() => sound.playClick()}
                >
                  <span className="support-closing-card-main">
                    <GithubIcon size={14} className="support-closing-icon" />
                    <span>Star on GitHub</span>
                  </span>
                  <ArrowUpRight size={13} className="support-closing-arrow" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  className="support-closing-card"
                  onClick={() => {
                    sound.playClick();
                    onNavigate?.('about');
                  }}
                >
                  <span className="support-closing-card-main">
                    <span>About Me</span>
                  </span>
                  <ArrowRight size={13} className="support-closing-arrow" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="support-closing-card"
                  onClick={() => {
                    sound.playClick();
                    onNavigate?.('skills');
                  }}
                >
                  <span className="support-closing-card-main">
                    <span>Skills &amp; Tooling</span>
                  </span>
                  <ArrowRight size={13} className="support-closing-arrow" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </div>
    </article>
  );
}
