(function () {
  try {
    const allowedThemes = ['dark', 'light'];
    const allowedFonts = ['geist', 'space', 'sora', 'bricolage'];
    const allowedPalettes = ['azure', 'violet', 'amber', 'rose', 'monochrome'];

    const rawTheme = localStorage.getItem('portfolio-theme');
    const savedTheme = allowedThemes.includes(rawTheme) ? rawTheme : 'dark';

    const rawFont = localStorage.getItem('portfolio-font');
    const savedFont = allowedFonts.includes(rawFont) ? rawFont : 'geist';

    let rawPalette = localStorage.getItem('portfolio-palette');
    if (rawPalette === 'emerald') rawPalette = 'azure';
    const savedPalette = allowedPalettes.includes(rawPalette) ? rawPalette : 'azure';

    const html = document.documentElement;
    html.className = `theme-${savedTheme} font-${savedFont} palette-${savedPalette}`;
    html.style.colorScheme = savedTheme === 'dark' ? 'dark' : 'light';
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
})();
