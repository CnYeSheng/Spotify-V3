/**
 * Theme Importer - Dynamic Theme Loader for Spotify-V2
 * Fetches JSON theme configs from GitHub URLs and applies them live
 */
class ThemeImporter {
  constructor() {
    this.elements = {
      input: null,
      button: null,
      loading: null,
      themeContainer: null,
      savedThemes: null
    };
    this.init();
  }

  init() {
    // Find elements - fallback to defaults
    this.elements.input = document.querySelector('.theme-input') || document.querySelector('#theme-url');
    this.elements.button = document.querySelector('.theme-trigger') || document.querySelector('#import-btn') || document.querySelector('button');
    this.elements.loading = document.querySelector('.theme-loading') || document.querySelector('.is-loading');
    this.elements.themeContainer = document.querySelector('#spotify-container') || document.body;

    // Bind events
    if (this.elements.button && this.elements.input) {
      this.elements.button.addEventListener('click', () => this.loadTheme());
    }

    // Keyboard shortcut (Ctrl/Cmd+K)
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        this.elements.input?.focus();
      }
    });

    // Auto-apply current theme to input for preview
    this.elements.input?.value = this.getCurrentThemeName();
  }

  async loadTheme() {
    const url = this.elements.input?.value || '';
    
    if (!url) {
      console.warn('ThemeImporter: Empty URL entered');
      return;
    }

    // Show loading state
    this.elements.loading?.classList.add('visible');

    try {
      // Fetch the theme config
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${url}`);
      }

      const themeData = await response.json();
      
      // Apply the theme
      await this.applyThemeConfig(themeData);

      // Save to local storage for "current theme" reference
      localStorage.setItem('spotifyTheme', JSON.stringify(themeData));

      // Show success message
      const message = document.querySelector('.theme-success');
      if (message) {
        message.textContent = `✓ Imported: ${this.extractThemeName(themeData) || 'Untitled Theme'}`;
        message.style.opacity = '1';
        setTimeout(() => {
          message.style.opacity = '1';
        }, 3000);
      }

    } catch (error) {
      console.error('ThemeImporter load error:', error);
      
      // Handle common GitHub page scenario
      if (error.message.includes('404')) {
        console.warn('ThemeImporter: Try fetching /raw/main/config.json instead');
        // Fallback: fetch raw content
        try {
          const rawUrl = url.replace('/tree/', '/raw/');
          if (url.endsWith('.json')) {
            const response = await fetch(rawUrl);
            const themeData = await response.json();
            await this.applyThemeConfig(themeData);
          }
        } catch (fetchedError) {
          console.error('Raw fetch also failed:', fetchedError);
        }
      }
    } finally {
      this.elements.loading?.classList.remove('visible');
    }
  }

  async applyThemeConfig(config) {
    // Method 1: Direct config object (from your current JSON)
    if (config.settings && config.exportedAt) {
      this.applySettings(config.settings);
    }
    // Method 2: Direct top-level properties
    else if (config.distortion && config.swirl) {
      this.applySimpleTheme(config);
    }
    // Method 3: Color palette theme
    else if (config.colors || config.palette) {
      this.applyColorTheme(config);
    }
  }

  applySettings(settings) {
    const vars = document.documentElement.style;
    
    // Apply to main container if exists, otherwise html
    const container = document.querySelector('#spotify-container') || 
                     document.querySelector('#app') || 
                     document.body;

    // Kawarp shader settings
    if (settings.shaderType === 'kawarp') {
      container.style.filter = `blur(${settings.kawarpBlurPasses || 7}px) contrast(${settings.distortion}) saturate(${settings.kawarpSaturation}) rotate(${settings.rotation}deg) scale(${settings.scale})`;
      
      // Dynamic SVG filter for the actual warp effect
      this.injectSVGFilter(settings);
    }
    // Simple shader
    else {
      container.style.filter = `blur(${settings.blurPasses || 5}px)`;
    }

    // Animation and movement
    if (settings.enableAnimatedArt) {
      container.style.animation = `${settings.animationSpeed || '0.3s'} linear infinite`;
    }

    // Audio responsiveness
    if (settings.audioResponsive) {
      container.addEventListener('beat-detection', () => {
        const currentScale = parseFloat(container.style.scale) || 1;
        container.style.scale = `${currentScale * (settings.audioSpeedMultiplier || 1)}`;
      });
    }

    // Color boosting
    if (settings.boostDullColors) {
      const vibrate = settings.vibrantSaturationThreshold || 30;
      const ratio = settings.vibrantRatioThreshold || 50;
      container.style.mixBlendMode = 'color-dodge';
    }
  }

  applySimpleTheme(config) {
    const container = document.querySelector('#spotify-container') || document.body;
    
    container.style.filter = `blur(${config.blurPasses || 5}px) contrast(${config.distortion}) saturate(${config.saturate || 1}) rotate(${config.rotation || 0}deg) scale(${config.scale || 1})`;
    
    if (config.swirl) {
      container.style.background = `radial-gradient(circle at ${config.swirl}% ${config.swirl}%, rgba(0,0,0,0.3), transparent)`;
    }

    // Apply any top-level properties
    Object.entries(config).forEach(([key, value]) => {
      if (!['blur', 'scale', 'rotation', 'opacity', 'swirl', 'saturate'].includes(key)) {
        container.style.setProperty(`--theme-${key}`, value);
      }
    });
  }

  applyColorTheme(config) {
    const container = document.querySelector('#spotify-container') || document.body;
    
    if (config.colors) {
      const { primary, secondary, background, surface } = config.colors;
      
      container.style.setProperty('--primary', primary);
      container.style.setProperty('--secondary', secondary);
      container.style.setProperty('--background', background);
      container.style.setProperty('--surface', surface);
      
      // Add smooth transitions
      container.style.transition = 'all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
    }

    if (config.palette) {
      // Handle palette-based themes
      const { warm, cool, neutral } = config.palette;
      
      document.documentElement.style.setProperty('--warm-tone', warm);
      document.documentElement.style.setProperty('--cool-tone', cool);
      document.documentElement.style.setProperty('--neutral-tone', neutral);
    }
  }

  injectSVGFilter(settings) {
    // Create or update the SVG filter
    let filterId = 'spotify-warp-filter';
    let existing = document.getElementById(filterId);

    if (!existing) {
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('id', filterId);
      svg.setAttribute('width', '100');
      svg.setAttribute('height', '100');
      svg.setAttribute('x', '0');
      svg.setAttribute('y', '0');
      svg.style.pointerEvents = 'none';

      // Displacement map for warp effect
      const displace = document.createElementNS(svgNS, 'feDisplacementMap');
      displace.setAttribute('in', 'SourceGraphic');
      displace.setAttribute('scale', settings.kawarpWarpIntensity || 1);
      displace.setAttribute('stdDeviation', '30');
      displace.setAttribute('channelOrder', 'SourceAlpha');

      // Blur passes for smoothness
      const blur = document.createElementNS(svgNS, 'feGaussianBlur');
      blur.setAttribute('in', 'SourceGraphic');
      blur.setAttribute('stdDeviation', '3');

      // Color saturation boost
      const saturate = document.createElementNS(svgNS, 'feColorMatrix');
      saturate.setAttribute('type', 'saturate');
      saturate.setAttribute('values', settings.kawarpSaturation || 2);

      svg.appendChild(displace);
      svg.appendChild(blur);
      svg.appendChild(saturate);

      document.documentElement.appendChild(svg);
      container.style.filter = `url(#${filterId})`;
    }
  }

  getCurrentThemeName() {
    const stored = localStorage.getItem('spotifyTheme');
    if (!stored) return 'Default (Kawarp)';
    
    try {
      const theme = JSON.parse(stored);
      return theme.exportedAt || theme.name || 'Custom Import';
    } catch {
      return 'Custom Import';
    }
  }

  extractThemeName(config) {
    // Extract human-readable name from various config structures
    return (
      config.name ||
      config.title ||
      config.exportedAt?.split('T')[0] ||
      this.extractThemeName(config.settings) ||
      'Untitled Theme'
    );
  }

  extractThemeName(settings) {
    // Handle nested settings object
    const prefixes = ['kawarp', 'vibrant', 'cinematic', 'warm', 'neon'];
    
    for (const prefix of prefixes) {
      if (settings[prefix]) return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    return 'Custom';
  }
}

// Export as module for ES6 systems
if (typeof module !== 'undefined') {
  module.exports = ThemeImporter;
}

// Auto-initialize if a container exists
document.addEventListener('DOMContentLoaded', () => {
  if (!window.themeImporter && document.querySelector('#spotify-container')) {
    window.themeImporter = new ThemeImporter();
  }
});