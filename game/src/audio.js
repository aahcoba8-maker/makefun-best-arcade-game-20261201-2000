// Synthesized WebAudio blips. Everything is guarded so a missing or
// suspended AudioContext can never break the game or a headless render.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) {
          this.enabled = false;
          return null;
        }
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      this.enabled = false;
      return null;
    }
  }

  beep(freq, dur, type, vol, slideTo) {
    try {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // sound is garnish; never fail the game
    }
  }

  shoot() {
    this.beep(880, 0.06, 'square', 0.03, 520);
  }
  hit() {
    this.beep(320, 0.09, 'sawtooth', 0.05, 90);
  }
  shard() {
    this.beep(1320, 0.07, 'sine', 0.05, 1980);
  }
  nova() {
    this.beep(220, 0.35, 'sawtooth', 0.07, 880);
  }
  wave() {
    this.beep(523, 0.12, 'triangle', 0.06);
    setTimeout(() => this.beep(784, 0.16, 'triangle', 0.06), 110);
  }
  hurt() {
    this.beep(180, 0.3, 'sawtooth', 0.08, 60);
  }
  over() {
    this.beep(392, 0.25, 'triangle', 0.07, 196);
    setTimeout(() => this.beep(262, 0.4, 'triangle', 0.07, 131), 220);
  }
}
