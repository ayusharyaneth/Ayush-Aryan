import React, { useEffect, useRef } from 'react';
import { Sun, Moon, Volume2, VolumeX, Sliders, Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { sound } from '../../utils/soundEffects';

export default function SettingsBar({
  theme,
  setTheme,
  font,
  setFont,
  palette,
  setPalette,
  soundMuted,
  setSoundMuted,
  isOpen,
  setIsOpen
}) {
  const panelRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (panelRef.current && panelRef.current.contains(event.target)) {
        return;
      }
      // If clicking the settings toggle button itself in the navbar, let its own click handler toggle it
      if (event.target.closest && event.target.closest('[data-settings-trigger="true"]')) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        const trigger = document.querySelector('[data-settings-trigger="true"]');
        if (trigger instanceof HTMLElement) {
          trigger.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, setIsOpen]);

  const themes = [
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'light', label: 'Light', icon: Sun }
  ];

  const fonts = [
    { id: 'sans', label: 'Sans', preview: 'Inter' },
    { id: 'serif', label: 'Serif', preview: 'Instrument' },
    { id: 'mono', label: 'Mono', preview: 'Plex Mono' }
  ];

  const palettes = [
    { id: 'azure', label: 'Azure', color: theme === 'light' ? '#0284C7' : '#38BDF8' },
    { id: 'violet', label: 'Violet', color: '#8b5cf6' },
    { id: 'amber', label: 'Amber', color: '#f59e0b' },
    { id: 'rose', label: 'Rose', color: '#f43f5e' },
    { id: 'monochrome', label: 'Mono', color: '#a1a1aa' }
  ];

  const handleSoundToggle = () => {
    const isMuted = sound.toggleMute();
    setSoundMuted(isMuted);
    if (!isMuted) sound.playClick();
  };

  const handleThemeChange = (newTheme) => {
    sound.playToggle();
    setTheme(newTheme);
  };

  const handleFontChange = (newFont) => {
    sound.playClick();
    setFont(newFont);
  };

  const handlePaletteChange = (newPalette) => {
    sound.playClick();
    setPalette(newPalette);
  };

  return (
    <motion.div
      ref={panelRef}
      role="dialog"
      aria-label="Interface Customizer"
      initial={
        shouldReduceMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              scale: 0.95,
              y: -8
            }
      }
      animate={
        shouldReduceMotion
          ? { opacity: 1, transition: { duration: 0 } }
          : {
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
      }
      exit={
        shouldReduceMotion
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              opacity: 0,
              scale: 0.95,
              y: -6,
              transition: { duration: 0.18, ease: [0.4, 0, 1, 1] }
            }
      }
      style={{
        position: 'fixed',
        top: '64px',
        right: '20px',
        zIndex: 90,
        width: '300px',
        maxWidth: 'calc(100vw - 32px)',
        transformOrigin: 'top right',
        pointerEvents: isOpen ? 'auto' : 'none',
        willChange: 'transform, opacity',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-glow)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-popover)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        padding: '16px',
        color: 'var(--text-primary)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
          <Sliders size={15} style={{ color: 'var(--accent)' }} />
          <span>Interface Customizer</span>
        </div>
        <button
          onClick={() => {
            sound.playClick();
            setIsOpen(false);
          }}
          onMouseEnter={() => sound.playHover()}
          style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '2px 6px', borderRadius: '4px' }}
        >
          Done
        </button>
      </div>

      {/* Theme Mode */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Color Appearance
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {themes.map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleThemeChange(t.id)}
                onMouseEnter={() => sound.playHover()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '7px 10px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.78rem',
                  background: active ? 'var(--accent-tint)' : 'var(--bg-muted)',
                  border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-secondary)'}`,
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: active ? 600 : 400
                }}
              >
                <Icon size={13} style={{ color: active ? 'var(--accent)' : 'inherit' }} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Family */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Typographic Rhythm
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
          {fonts.map((f) => {
            const active = font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleFontChange(f.id)}
                onMouseEnter={() => sound.playHover()}
                style={{
                  padding: '6px 4px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.75rem',
                  background: active ? 'var(--accent-tint)' : 'var(--bg-muted)',
                  border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-secondary)'}`,
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  textAlign: 'center',
                  fontWeight: active ? 600 : 400
                }}
              >
                <div>{f.label}</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '2px' }}>{f.preview}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent Color Palette */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Accent Hue
        </div>
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'space-between' }}>
          {palettes.map((p) => {
            const active = palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-label={p.label}
                aria-pressed={active}
                onClick={() => handlePaletteChange(p.id)}
                onMouseEnter={() => sound.playHover()}
                title={p.label}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: p.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  border: active ? '2px solid var(--text-primary)' : '2px solid transparent',
                  boxShadow: active ? `0 0 10px ${p.color}` : 'none',
                  transform: active ? 'scale(1.1)' : 'scale(1)',
                  transition: 'transform 0.15s ease'
                }}
              >
                {active && <Check size={14} color="#000" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio Sound Engine */}
      <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 500 }}>Interface Audio</div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Synthesized haptic sound cues</div>
        </div>
        <button
          type="button"
          aria-pressed={!soundMuted}
          onClick={handleSoundToggle}
          onMouseEnter={() => sound.playHover()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 10px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.75rem',
            background: soundMuted ? 'var(--bg-muted)' : 'var(--accent-tint)',
            border: `1px solid ${soundMuted ? 'var(--border-secondary)' : 'var(--accent-border)'}`,
            color: soundMuted ? 'var(--text-muted)' : 'var(--text-primary)'
          }}
        >
          {soundMuted ? <VolumeX size={13} /> : <Volume2 size={13} style={{ color: 'var(--accent)' }} />}
          <span>{soundMuted ? 'Muted' : 'Enabled'}</span>
        </button>
      </div>
    </motion.div>
  );
}
