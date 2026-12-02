// Web Audio API Synthesizer Sound Engine — minimal universal click
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = typeof window !== 'undefined' ? localStorage.getItem('portfolio-sound-muted') === 'true' : false;
    this.lastClickTime = 0;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      localStorage.setItem('portfolio-sound-muted', this.muted);
    }
    return this.muted;
  }

  // Universal, subtle tactile click for all buttons, links, cards, modals, and toggles
  playClick() {
    if (this.muted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (this.lastClickTime && now - this.lastClickTime < 45) return;
    this.lastClickTime = now;

    try {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime;
      if (!this.clickBuffer) {
        const a = ctx.createBuffer(1, Math.floor(0.007 * ctx.sampleRate), ctx.sampleRate);
        const ch = a.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = (2 * Math.random() - 1) * Math.exp(-i / 42);
        }
        this.clickBuffer = a;
      }
      const n = ctx.createBufferSource();
      n.buffer = this.clickBuffer;
      const o = ctx.createBiquadFilter();
      o.type = 'bandpass';
      o.frequency.value = 3600;
      o.Q.value = 3.2;
      const l = ctx.createGain();
      l.gain.value = 0.16;
      n.connect(o);
      o.connect(l);
      l.connect(ctx.destination);
      n.start(t);
    } catch {}
  }

  // Unified click aliases so all similar interactions share one consistent sound
  playPop() {
    this.playClick();
  }

  playTick() {
    this.playClick();
  }

  playToggle() {
    this.playClick();
  }

  // Hover sounds disabled to keep navigation quiet and minimal
  playWhoosh() {}

  playHover() {}

  playCardHover() {}

  // Subtle confirmation chime for copy actions
  playSuccess() {
    if (this.muted) return;
    try {
      const ctx = this.init();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523.25, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;

        const start = t + 0.06 * idx;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.08, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        osc.stop(start + 0.14);
      });
    } catch {}
  }
}

export const sound = new SoundEngine();

// Auto-unlock AudioContext on first user interaction
if (typeof window !== 'undefined') {
  const events = ['pointerdown', 'keydown', 'touchstart'];
  const unlock = () => {
    sound.init();
    events.forEach((ev) => window.removeEventListener(ev, unlock));
  };
  events.forEach((ev) => window.addEventListener(ev, unlock, { once: true, passive: true }));
}
