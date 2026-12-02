// Wave director: readable escalation, banner + breather between waves.
import { CFG } from './config.js';
import { makeWisp, edgeSpawn } from './entities.js';

// Composition for wave n: list of [type, count]
export function waveComposition(n) {
  const out = [];
  out.push(['cinder', 5 + 3 * n]);
  if (n >= 2) out.push(['gale', 1 + n]);
  if (n >= 3) out.push(['hollow', Math.min(2 + Math.floor(n / 2), 6)]);
  if (n >= 4) out.push(['maw', Math.min(1 + Math.floor((n - 4) / 3), 2)]);
  return out;
}

export function waveTotal(n) {
  return waveComposition(n).reduce((s, [, c]) => s + c, 0);
}

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.queue = []; // types left to spawn
    this.spawnT = 0;
    this.breather = 0;
    this.bannerT = 0;
    this.active = false;
  }

  startWave(n) {
    this.wave = n;
    this.queue = [];
    for (const [type, count] of waveComposition(n)) {
      for (let i = 0; i < count; i++) this.queue.push(type);
    }
    // shuffle queue (Fisher-Yates with seeded rng)
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.spawnT = 0.4;
    this.bannerT = CFG.WAVE_BANNER_TIME;
    this.active = true;
  }

  startBreather() {
    this.active = false;
    this.breather = CFG.WAVE_BREATHER;
  }

  // returns newly spawned wisps (may be empty)
  update(dt) {
    const spawned = [];
    if (this.bannerT > 0) this.bannerT -= dt;
    if (!this.active) {
      if (this.breather > 0) {
        this.breather -= dt;
        if (this.breather <= 0) this.startWave(this.wave + 1);
      }
      return spawned;
    }
    if (this.queue.length === 0) return spawned;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      // spawn 1-2 at a time, faster on later waves
      const batch = this.wave >= 5 && this.rng.chance(0.4) ? 2 : 1;
      for (let i = 0; i < batch && this.queue.length > 0; i++) {
        const type = this.queue.pop();
        const p = edgeSpawn(this.rng, 30);
        spawned.push(makeWisp(type, p.x, p.y, this.rng));
      }
      const interval = Math.max(0.35, 0.9 - this.wave * 0.05);
      this.spawnT = this.rng.range(interval * 0.7, interval * 1.3);
    }
    return spawned;
  }
}
