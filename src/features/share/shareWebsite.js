const FALLBACK_PUBLIC_ORIGIN = 'https://ayusharyan.in';

function getCanonicalOrigin() {
  if (typeof document !== 'undefined') {
    const canonicalHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (canonicalHref) {
      try {
        return new URL(canonicalHref).origin;
      } catch {
        // Fall through to default origin
      }
    }
  }
  return FALLBACK_PUBLIC_ORIGIN;
}

function isLocalHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
}

/**
 * Resolves the public URL to share, never leaking localhost/dev addresses.
 */
export function getPublicShareUrl() {
  const canonicalOrigin = getCanonicalOrigin();
  if (typeof window === 'undefined' || !window.location) {
    return `${canonicalOrigin}/`;
  }

  const { origin, pathname, hash, hostname, protocol, href } = window.location;
  if (!isLocalHost(hostname) && (protocol === 'https:' || protocol === 'http:')) {
    return href || `${origin}${pathname}${hash}`;
  }

  return `${canonicalOrigin}${pathname || '/'}${hash || ''}`;
}

export function getShareMetadata(personal = {}) {
  const title =
    (typeof document !== 'undefined' && document.title) ||
    `${personal?.name || 'Ayush Aryan'} — ${personal?.title || 'Indie Builder · Crypto & Web3'}`;

  const text =
    personal?.shortBio ||
    'B.Pharm student by day, indie builder by night. Experimenting with TypeScript, React, and Linux.';

  const url = getPublicShareUrl();
  return { title, text, url };
}

export function buildShareTargets({ title, text, url }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedSummary = encodeURIComponent(`${title} — ${text}`);
  const encodedWhatsapp = encodeURIComponent(`${title}\n${text}\n${url}`);
  const encodedEmailSubject = encodeURIComponent(title);
  const encodedEmailBody = encodeURIComponent(`${text}\n\n${url}`);

  return [
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedSummary}`,
      external: true
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedWhatsapp}`,
      external: true
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedSummary}`,
      external: true
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      external: true
    },
    {
      id: 'email',
      label: 'Email',
      href: `mailto:?subject=${encodedEmailSubject}&body=${encodedEmailBody}`,
      external: false
    }
  ];
}

export function canUseNativeShare(payload) {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare(payload);
    } catch {
      return false;
    }
  }
  return true;
}

export async function triggerNativeShare(payload) {
  if (!canUseNativeShare(payload)) {
    return { status: 'unavailable' };
  }
  try {
    await navigator.share(payload);
    return { status: 'shared' };
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return { status: 'fallback', error };
  }
}

export async function copyShareUrl(url) {
  if (!url) return false;

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, url.length);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      document.body.removeChild(textarea);
    }
    return copied;
  }

  return false;
}
