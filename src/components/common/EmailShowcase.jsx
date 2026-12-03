import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { sound } from '../../utils/soundEffects';
import { haptic } from '../../utils/haptic';
import './EmailShowcase.css';

/**
 * Shared Email Showcase bar:
 * - Left: Mailto icon button
 * - Center: Email address
 * - Right: Copy-to-clipboard button with temporary Check confirmation
 */
export default function EmailShowcase({
  email,
  onCopyEmail,
  showToast,
  className = ''
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!email) return null;

  const handleCopy = async () => {
    haptic(45);
    sound.playSuccess();

    try {
      if (onCopyEmail) {
        onCopyEmail(email);
      } else if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      }
    } catch {
      // Clipboard blocked or unavailable
    }

    setCopied(true);
    if (showToast) {
      showToast('Copied', 'copy');
    }
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className={`email-showcase ${className}`.trim()}>
      <a
        href={`mailto:${email}`}
        className="email-showcase-icon-btn"
        onClick={() => sound.playClick()}
        title={`Email ${email}`}
        aria-label={`Open email client for ${email}`}
      >
        <Mail size={16} />
      </a>

      <span className="email-showcase-address" title={email}>
        {email}
      </span>

      <button
        type="button"
        className={`email-showcase-copy-btn ${copied ? 'is-copied' : ''}`}
        onClick={handleCopy}
        title={copied ? 'Email copied!' : 'Copy email address'}
        aria-label={copied ? 'Email copied' : 'Copy email address'}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </button>
    </div>
  );
}
