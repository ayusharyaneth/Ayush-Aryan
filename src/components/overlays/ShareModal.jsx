import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Link2, Mail, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { FacebookIcon, TelegramIcon, TwitterIcon, WhatsappIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import { haptic } from '../../utils/haptic';
import {
  buildShareTargets,
  copyShareUrl,
  getShareMetadata
} from '../../utils/shareWebsite';
import './ShareModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const CHANNEL_ICONS = {
  x: TwitterIcon,
  whatsapp: WhatsappIcon,
  telegram: TelegramIcon,
  facebook: FacebookIcon,
  email: Mail
};

export default function ShareModal({ isOpen, onClose, personal = {}, showToast }) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const copyTimerRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const metadata = useMemo(() => getShareMetadata(personal), [personal]);
  const shareTargets = useMemo(() => buildShareTargets(metadata), [metadata]);

  const displayHost = useMemo(() => {
    try {
      const parsed = new URL(metadata.url);
      const path = parsed.pathname === '/' ? '' : parsed.pathname;
      return `${parsed.host}${path}`;
    } catch {
      return metadata.url;
    }
  }, [metadata.url]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    sound.playPop();
    const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 20);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab' && cardRef.current) {
        const focusable = Array.from(cardRef.current.querySelectorAll(FOCUSABLE_SELECTOR));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    const ok = await copyShareUrl(metadata.url);
    if (!ok) {
      showToast?.('Unable to copy link', 'info');
      return;
    }

    haptic(40);
    sound.playSuccess();
    setCopied(true);
    showToast?.('Link copied to clipboard', 'copy');

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleClose = () => {
    sound.playClick();
    onClose();
  };

  return (
    <motion.div
      className="share-modal-backdrop"
      onClick={handleClose}
      initial={shouldReduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
    >
      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        data-lenis-prevent
        className="share-modal-card"
        onClick={(e) => e.stopPropagation()}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
        }
      >
        {/* Header */}
        <div className="share-modal-header">
          <div className="share-modal-title-group">
            <h2 id="share-modal-title" className="share-modal-title">
              Share this website
            </h2>
            <p className="share-modal-subtitle">
              Pass it along or copy the link directly.
            </p>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className="btn-icon share-modal-close"
            onMouseEnter={() => sound.playHover()}
            onClick={handleClose}
            aria-label="Close share dialog"
            title="Close (Esc)"
          >
            <X size={15} />
          </button>
        </div>

        {/* Stacked Website Preview Card */}
        <div className="share-preview-stack">
          <div className="share-preview-layer share-preview-layer-back" aria-hidden="true" />
          <div className="share-preview-layer share-preview-layer-mid" aria-hidden="true" />
          <div className="share-preview-front">
            <div className="share-preview-brand">
              {!avatarFailed ? (
                <img
                  src="/avatars/avatar-primary-128.png"
                  alt={personal?.name || 'Ayush Aryan'}
                  width="28"
                  height="28"
                  className="share-preview-avatar"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <span className="share-preview-avatar-fallback" aria-hidden="true">
                  {(personal?.name || 'A').charAt(0)}
                </span>
              )}
              <div className="share-preview-brand-meta">
                <span className="share-preview-name">{personal?.name || 'Ayush Aryan'}</span>
                <span className="share-preview-domain">{displayHost}</span>
              </div>
            </div>

            <p className="share-preview-headline">{personal?.title || 'Indie Builder · Crypto & Web3'}</p>
            <p className="share-preview-bio">{metadata.text}</p>
          </div>
        </div>

        {/* Social Share Channels */}
        <div className="share-channels-row" role="group" aria-label="Share options">
          {shareTargets.map((target) => {
            const Icon = CHANNEL_ICONS[target.id];
            return (
              <a
                key={target.id}
                href={target.href}
                target={target.external ? '_blank' : undefined}
                rel={target.external ? 'noopener noreferrer' : undefined}
                className="share-channel-btn"
                aria-label={`Share via ${target.label}`}
                title={`Share via ${target.label}`}
                onMouseEnter={() => sound.playHover()}
                onClick={() => sound.playClick()}
              >
                <Icon size={15} />
              </a>
            );
          })}
        </div>

        {/* Shareable URL & Copy Link */}
        <div className="share-link-bar">
          <span className="share-link-text" title={metadata.url}>
            {metadata.url}
          </span>
          <button
            type="button"
            className={`share-copy-btn ${copied ? 'is-copied' : ''}`}
            onMouseEnter={() => sound.playHover()}
            onClick={handleCopyLink}
            aria-label={copied ? 'Link copied' : 'Copy website link'}
            title={copied ? 'Copied' : 'Copy link'}
          >
            {copied ? <Check size={14} /> : <Link2 size={14} />}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
