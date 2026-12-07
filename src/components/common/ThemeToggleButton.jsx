import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { sound } from '../../utils/soundEffects';

export default function ThemeToggleButton({
  theme = 'dark',
  onToggle,
  className = 'btn-icon theme-toggle-btn',
  style,
  iconSize = 15,
  title
}) {
  const isDark = theme === 'dark';

  const handleClick = () => {
    sound.playToggle();
    onToggle?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => sound.playHover()}
      className={className}
      style={style}
      title={title || `Switch to ${isDark ? 'light' : 'dark'} mode (D)`}
      aria-label="Toggle color theme"
      aria-pressed={!isDark}
    >
      <span className={`theme-toggle-icon ${isDark ? 'is-dark' : 'is-light'}`}>
        {isDark ? <Sun size={iconSize} /> : <Moon size={iconSize} />}
      </span>
    </button>
  );
}
