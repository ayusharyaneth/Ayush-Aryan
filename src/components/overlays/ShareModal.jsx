import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Link2, Mail, Share2, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { FacebookIcon, TelegramIcon, TwitterIcon, WhatsappIcon } from '../common/Icons';
import { sound } from '../../utils/soundEffects';
import { haptic } from '../../utils/haptic';
import {
  buildShareTargets,
  canUseNativeShare,
  copyShareUrl,
  getShareMetadata,
  triggerNativeShare
} from '../../utils/shareWebsite';
import './ShareModal.css';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const MOBILE_SHEET_BREAKPOINT = 560;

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
  const onCloseRef = useRef(onClose);
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_SHEET_BREAKPOINT : false
  );

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const metadata = useMemo(() => getShareMetadata(personal), [personal]);
  const shareTargets = useMemo(() => buildShareTargets(metadata), [metadata]);
  const nativeShareSupported = useMemo(() => canUseNativeShare(metadata), [metadata]);

  const displayHost = useMemo(() => {
    try {
      const parsed = new URL(metadata.url);
      const path = parsed.pathname === '/' ? '' : parsed.pathname;
      return `${parsed.host}${path}`;
    } catch {
      return metadata.url;
    }
  }, [metadata.url]);

  const updateAnchoredPosition = useCallback(() => {
    const cardEl = cardRef.current;
    if (typeof window === 'undefined' || !cardEl) return;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    if (viewportWidth <= MOBILE_SHEET_BREAKPOINT) {
      cardEl.style.removeProperty('--share-top');
      cardEl.style.removeProperty('--share-left');
      cardEl.style.removeProperty('--share-right');
      cardEl.style.removeProperty('--share-origin-x');
      return;
    }

    const triggerEl = document.querySelector('[data-share-trigger="true"]');
    const triggerRect = triggerEl?.getBoundingClientRect();

    if (!triggerRect || (triggerRect.width === 0 && triggerRect.height === 0)) {
      cardEl.style.removeProperty('--share-top');
      cardEl.style.removeProperty('--share-left');
      cardEl.style.removeProperty('--share-right');
      cardEl.style.removeProperty('--share-origin-x');
      return;
    }

    const gutter = 12;
    const cardWidth = cardEl.offsetWidth || Math.min(380, viewportWidth - gutter * 2);
    const cardHeight = cardEl.offsetHeight || 396;

    const preferredLeft = triggerRect.right - cardWidth + 46;
    const left = Math.round(
      Math.max(gutter, Math.min(preferredLeft, viewportWidth - cardWidth - gutter))
    );
    const top = Math.round(
      Math.max(gutter, Math.min(triggerRect.bottom + 10, viewportHeight - cardHeight - gutter))
    );
    const triggerCenterX = triggerRect.left + triggerRect.width / 2;
    const originX = Math.round(Math.max(24, Math.min(triggerCenterX - left, cardWidth - 24)));

    cardEl.style.setProperty('--share-top', `${top}px`);
    cardEl.style.setProperty('--share-left', `${left}px`);
    cardEl.style.setProperty('--share-right', 'auto');
    cardEl.style.setProperty('--share-origin-x', `${originX}px`);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateAnchoredPosition();

    const ro =
      typeof ResizeObserver !== 'undefined' && cardRef.current
        ? new ResizeObserver(updateAnchoredPosition)
        : null;
    if (ro && cardRef.current) {
      ro.observe(cardRef.current);
    }

    const handleViewportResize = () => {
      setIsMobileSheet(window.innerWidth <= MOBILE_SHEET_BREAKPOINT);
      updateAnchoredPosition();
    };

    window.addEventListener('resize', handleViewportResize, { passive: true });
    window.addEventListener('scroll', updateAnchoredPosition, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('scroll', updateAnchoredPosition);
    };
  }, [isOpen, updateAnchoredPosition]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    sound.playPop();
    const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 20);

    const handlePointerDownOutside = (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (cardRef.current && cardRef.current.contains(target)) return;
      if (target instanceof Element && target.closest('[data-share-trigger="true"]')) return;
      onCloseRef.current?.();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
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

    document.addEventListener('pointerdown', handlePointerDownOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('pointerdown', handlePointerDownOutside);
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
  }, [isOpen]);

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

  const handleNativeShare = async () => {
    sound.playClick();
    const result = await triggerNativeShare(metadata);
    if (result.status === 'shared') {
      sound.playSuccess();
      showToast?.('Shared successfully', 'success');
      onCloseRef.current?.();
    } else if (result.status === 'fallback') {
      showToast?.('Use a sharing option below to share', 'info');
    }
  };

  const handleClose = () => {
    sound.playClick();
    onCloseRef.current?.();
  };

  return (
    <div className="share-modal-root">
      <motion.div
        className="share-modal-backdrop"
        onClick={handleClose}
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
      />

      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        data-lenis-prevent
        className="share-modal-card"
        onClick={(e) => e.stopPropagation()}
        initial={
          shouldReduceMotion
            ? false
            : isMobileSheet
              ? { opacity: 0, y: 20 }
              : { opacity: 0, y: -8, scale: 0.96 }
        }
        animate={isMobileSheet ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, scale: 1 }}
        exit={
          shouldReduceMotion
            ? { opacity: 1 }
            : isMobileSheet
              ? { opacity: 0, y: 16 }
              : { opacity: 0, y: -6, scale: 0.965 }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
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

        {/* Social Share Channels (+ optional device native share) */}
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

          {nativeShareSupported && (
            <button
              type="button"
              className="share-channel-btn share-native-btn"
              aria-label="More sharing options"
              title="More sharing options"
              onMouseEnter={() => sound.playHover()}
              onClick={handleNativeShare}
            >
              <Share2 size={15} />
            </button>
          )}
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
    </div>
  );
}
