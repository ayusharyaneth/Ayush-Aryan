import React, { useRef } from 'react';
import { Sun, Moon, Volume2, VolumeX, Sliders, Check } from 'lucide-react';
import CenteredPopupOverlay from '../../components/CenteredPopupOverlay';
import { sound } from '../../utils/soundEffects';
import './SettingsBar.css';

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
  const doneBtnRef = useRef(null);

  const themes = [
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'light', label: 'Light', icon: Sun }
  ];

  const fonts = [
    { id: 'geist', label: 'Geist', preview: 'Geist · Mono', sampleFont: '"Geist", sans-serif' },
    { id: 'space', label: 'Space Grotesk', preview: 'Space · DM Sans', sampleFont: '"Space Grotesk", sans-serif' },
    { id: 'sora', label: 'Sora', preview: 'Sora · Manrope', sampleFont: '"Sora", sans-serif' },
    { id: 'bricolage', label: 'Bricolage', preview: 'Bricolage · Jakarta', sampleFont: '"Bricolage Grotesque", sans-serif' }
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

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <CenteredPopupOverlay
      isOpen={isOpen}
      onClose={handleClose}
      ariaLabelledBy="settings-modal-title"
      initialFocusRef={doneBtnRef}
      cardClassName="settings-popup-card"
    >
      {/* Header */}
      <div className="settings-header">
        <div className="settings-title-group">
          <div className="settings-title-row">
            <Sliders size={15} className="settings-title-icon" aria-hidden="true" />
            <h2 id="settings-modal-title" className="settings-title">
              Interface Customizer
            </h2>
          </div>
          <p className="settings-subtitle">
            Personalize appearance, typography, accent hue, and audio cues.
          </p>
        </div>

        <button
          ref={doneBtnRef}
          type="button"
          className="settings-done-btn"
          onClick={() => {
            sound.playClick();
            handleClose();
          }}
          onMouseEnter={() => sound.playHover()}
          title="Close (Esc)"
        >
          Done
        </button>
      </div>

      {/* Theme Mode */}
      <div className="settings-group">
        <div className="settings-group-label">Color Appearance</div>
        <div className="settings-grid-2">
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
                className={`settings-option-btn ${active ? 'is-active' : ''}`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Family */}
      <div className="settings-group">
        <div className="settings-group-label">Typographic Rhythm</div>
        <div className="settings-grid-2">
          {fonts.map((f) => {
            const active = font === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleFontChange(f.id)}
                onMouseEnter={() => sound.playHover()}
                className={`settings-option-btn settings-font-btn ${active ? 'is-active' : ''}`}
              >
                <span style={{ fontFamily: f.sampleFont }}>{f.label}</span>
                <span className="settings-font-preview">{f.preview}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accent Color Palette */}
      <div className="settings-group">
        <div className="settings-group-label">Accent Hue</div>
        <div className="settings-palette-row">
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
                className={`settings-swatch-btn ${active ? 'is-active' : ''}`}
                style={{
                  background: p.color,
                  boxShadow: active ? `0 0 10px ${p.color}` : 'none'
                }}
              >
                {active && <Check size={14} color="#000" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio Sound Engine */}
      <div className="settings-audio-row">
        <div>
          <div className="settings-audio-title">Interface Audio</div>
          <div className="settings-audio-desc">Synthesized haptic sound cues</div>
        </div>
        <button
          type="button"
          aria-pressed={!soundMuted}
          onClick={handleSoundToggle}
          onMouseEnter={() => sound.playHover()}
          className={`settings-audio-btn ${!soundMuted ? 'is-enabled' : ''}`}
        >
          {soundMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          <span>{soundMuted ? 'Muted' : 'Enabled'}</span>
        </button>
      </div>
    </CenteredPopupOverlay>
  );
}
