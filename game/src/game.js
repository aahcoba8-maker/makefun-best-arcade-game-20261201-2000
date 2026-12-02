// Lumenkeeper state machine: title / playing / gameover, loop, score, lives.
import { CFG } from './config.js';
import { makeRng } from './random.js';
import {
  makePlayer,
  makeBullet,
  makeWisp,
  makeShard,
  makeParticle,
  makePopup,
  updateBullets,
  updateWisp,
  updateShards,
  updateParticles,
  updatePopups,
} from './entities.js';
import { WaveDirector } from './waves.js';
import { render } from './render.js';

export function makeStars(rng, n) {
  const stars = [];
  for (let i = 0; i < n; i++) {
    stars.push({
      x: rng.range(0, CFG.W),
      y: rng.range(0, CFG.H),
      size: rng.range(1, 2.4),
      tw: rng.range(0.6, 2.2),
      ph: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}

export function freshState(seed) {
  const rng = makeRng(seed || 1337);
  return {
    mode: 'title',
    rng,
    stars: makeStars(rng, 90),
    player: makePlayer(),
    bullets: [],
    wisps: [],
    shards: [],
    particles: [],
    popups: [],
    score: 0,
    best: 0,
    newBest: false,
    finalScore: 0,
    wave: 0,
    wispsLeft: 0,
    bannerT: 0,
    novaFlash: null,
    shake: 0,
    time: 0,
    director: new WaveDirector(rng),
  };
}

export class Game {
  constructor(canvas, input, sfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sfx = sfx;
    this.state = freshState(20261202);
    this._last = 0;
    this._raf = 0;
    // ambient wisps drifting behind the title screen
    for (let i = 0; i < 5; i++) {
      const w = makeWisp('cinder', this.state.rng.range(80, CFG.W - 80), this.state.rng.range(60, CFG.H - 60), this.state.rng);
      this.state.wisps.push(w);
    }
  }

  start() {
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this._last) / 1000 || 0.016);
      this._last = ts;
      this.update(dt);
      render(this.ctx, this.state, ts / 1000);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
    // click / Enter starts from title; R / click restarts from game over
    this.canvas.addEventListener('mousedown', () => this._click());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.state.mode === 'title') this.startRun();
      if ((e.key === 'r' || e.key === 'R') && this.state.mode === 'gameover') this.startRun();
    });
  }

  _click() {
    if (this.state.mode === 'title') this.startRun();
    else if (this.state.mode === 'gameover') this.startRun();
  }

  startRun() {
    const best = this.state.best;
    const s = freshState(20261202 + Math.floor(Math.random() * 100000));
    s.best = best;
    s.mode = 'playing';
    s.director.startWave(1);
    s.wave = 1;
    this.state = s;
    this.sfx.wave();
  }

  addScore(base, x, y) {
    const p = this.state.player;
    const pts = base * p.mult;
    this.state.score += pts;
    this.state.popups.push(makePopup(x, y, `+${pts}`, p.mult > 1 ? CFG.COLORS.gold : CFG.COLORS.white));
  }

  collectShard(s) {
    const p = this.state.player;
    p.shards += 1;
    p.combo += 1;
    p.multTimer = CFG.MULT_DECAY_TIME;
    const level = Math.min(CFG.MULT_MAX, 1 + Math.floor(p.combo / CFG.MULT_SHARDS_PER_LEVEL));
    if (level > p.mult) {
      p.mult = level;
      this.state.popups.push(makePopup(p.x, p.y - 26, `MULTIPLIER x${level}`, CFG.COLORS.gold));
    }
    if (p.shards % CFG.NOVA_SHARDS_PER_CHARGE === 0 && p.nova < CFG.NOVA_MAX) {
      p.nova += 1;
      this.state.popups.push(makePopup(p.x, p.y - 48, '+1 NOVA', CFG.COLORS.cyan));
    }
    this.state.score += 10 * p.mult;
    this.sfx.shard();
  }

  fireNova() {
    const s = this.state;
    const p = s.player;
    if (p.nova <= 0) return;
    p.nova -= 1;
    p.mult = Math.max(1, p.mult - 2);
    p.combo = Math.max(0, p.combo - CFG.MULT_SHARDS_PER_LEVEL * 2);
    s.novaFlash = { x: p.x, y: p.y, t: 0.45, max: 0.45 };
    s.shake = 0.7;
    let cleared = 0;
    for (let i = s.wisps.length - 1; i >= 0; i--) {
      const w = s.wisps[i];
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < CFG.NOVA_RADIUS + w.r) {
        this.killWisp(i, false);
        cleared += 1;
      }
    }
    if (cleared > 0) this.addScore(25 * cleared, p.x, p.y - 60);
    this.sfx.nova();
  }

  killWisp(i, byBullet) {
    const s = this.state;
    const w = s.wisps[i];
    s.wisps.splice(i, 1);
    s.particles.push(...makeParticle(w.x, w.y, w.color, w.type === 'maw' ? 26 : 12, 170));
    this.addScore(CFG.SCORE[w.type] || 50, w.x, w.y - 10);
    // shard drops: maw always drops 3, hollow 2, others 1 (75%)
    const drops = w.type === 'maw' ? 3 : w.type === 'hollow' ? 2 : this.state.rng.chance(0.75) ? 1 : 0;
    for (let k = 0; k < drops; k++) {
      s.shards.push(makeShard(w.x + this.state.rng.range(-14, 14), w.y + this.state.rng.range(-14, 14), this.state.rng));
    }
    if (w.type === 'hollow') {
      // splits into two minis
      for (let k = 0; k < 2; k++) {
        const m = makeWisp('mini', w.x + (k === 0 ? -16 : 16), w.y, this.state.rng);
        s.wisps.push(m);
      }
    }
    if (byBullet) this.sfx.hit();
  }

  hurtPlayer(w) {
    const s = this.state;
    const p = s.player;
    if (p.invuln > 0) return;
    p.lives -= 1;
    p.invuln = CFG.INVULN_TIME;
    p.mult = 1;
    p.combo = 0;
    s.shake = 1;
    w.flash = 0.6;
    s.particles.push(...makeParticle(p.x, p.y, CFG.COLORS.red, 20, 200));
    this.sfx.hurt();
    if (p.lives <= 0) {
      s.mode = 'gameover';
      s.finalScore = s.score;
      s.newBest = s.score > s.best;
      if (s.score > s.best) s.best = s.score;
      this.sfx.over();
    }
  }

  update(dt) {
    const s = this.state;
    s.time += dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.2);
    if (s.novaFlash) {
      s.novaFlash.t -= dt;
      if (s.novaFlash.t <= 0) s.novaFlash = null;
    }
    updateParticles(s.particles, dt);
    updatePopups(s.popups, dt);
    if (s.mode === 'title') {
      for (const w of s.wisps) updateWisp(w, s.player, dt, s.rng);
      return;
    }
    if (s.mode === 'gameover') return;
    // --- playing ---
    const p = s.player;
    if (p.invuln > 0) p.invuln -= dt;
    // multiplier decay
    if (p.mult > 1) {
      p.multTimer -= dt;
      if (p.multTimer <= 0) {
        p.mult = Math.max(1, p.mult - 1);
        p.combo = Math.max(0, p.combo - CFG.MULT_SHARDS_PER_LEVEL);
        p.multTimer = CFG.MULT_DECAY_TIME;
      }
    }
    // movement + aim
    const mv = this.input.moveVector();
    p.x = Math.max(p.r, Math.min(CFG.W - p.r, p.x + mv.x * CFG.PLAYER_SPEED * dt));
    p.y = Math.max(p.r, Math.min(CFG.H - p.r, p.y + mv.y * CFG.PLAYER_SPEED * dt));
    p.aim = Math.atan2(this.input.mouseY - p.y, this.input.mouseX - p.x);
    // firing
    p.fireCd -= dt;
    if ((this.input.mouseDown || this.input.down(' ')) && p.fireCd <= 0) {
      p.fireCd = CFG.FIRE_INTERVAL;
      const bx = p.x + Math.cos(p.aim) * (p.r + 8);
      const by = p.y + Math.sin(p.aim) * (p.r + 8);
      s.bullets.push(makeBullet(bx, by, p.aim));
      this.sfx.shoot();
    }
    // nova on Shift or right click (edge-triggered)
    const novaKey = this.input.down('Shift');
    if ((novaKey && !this._novaHeld) || (this.input.rightDown && !this._novaRightHeld)) {
      this.fireNova();
    }
    this._novaHeld = novaKey;
    this._novaRightHeld = this.input.rightDown;
    // waves
    const born = s.director.update(dt);
    for (const w of born) s.wisps.push(w);
    s.bannerT = s.director.bannerT;
    // wisps
    for (let i = s.wisps.length - 1; i >= 0; i--) {
      const w = s.wisps[i];
      const child = updateWisp(w, p, dt, s.rng);
      if (child) s.wisps.push(child);
      // graze: close call without a hit
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (!w.grazed && d < p.r + w.r + CFG.GRAZE_DIST && d > p.r + w.r) {
        w.grazed = true;
        s.score += CFG.GRAZE_SCORE;
        s.popups.push(makePopup(p.x, p.y - 30, `GRAZE +${CFG.GRAZE_SCORE}`, CFG.COLORS.cyan));
      }
      // hit the player?
      if (d < p.r + w.r - 2) {
        if (w.type === 'maw') {
          this.hurtPlayer(w);
        } else {
          // the wisp dies on impact, player takes the hit
          s.wisps.splice(i, 1);
          s.particles.push(...makeParticle(w.x, w.y, w.color, 14, 180));
          this.hurtPlayer(w);
        }
        if (s.mode !== 'playing') return;
      }
    }
    // bullets vs wisps
    updateBullets(s.bullets, dt);
    for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
      const b = s.bullets[bi];
      let consumed = false;
      for (let wi = s.wisps.length - 1; wi >= 0; wi--) {
        const w = s.wisps[wi];
        if (Math.hypot(b.x - w.x, b.y - w.y) < b.r + w.r) {
          w.hp -= 1;
          w.flash = 0.12;
          s.particles.push(...makeParticle(b.x, b.y, CFG.COLORS.cyan, 4, 120));
          s.bullets.splice(bi, 1);
          consumed = true;
          if (w.hp <= 0) this.killWisp(wi, true);
          break;
        }
      }
      if (consumed) continue;
    }
    // shards
    updateShards(s.shards, p, dt);
    for (let i = s.shards.length - 1; i >= 0; i--) {
      const sh = s.shards[i];
      if (Math.hypot(sh.x - p.x, sh.y - p.y) < p.r + sh.r + 4) {
        s.shards.splice(i, 1);
        s.particles.push(...makeParticle(sh.x, sh.y, CFG.COLORS.gold, 6, 120));
        this.collectShard(sh);
      }
    }
    // wave cleared?
    s.wispsLeft = s.wisps.length + s.director.queue.length;
    if (s.director.active && s.director.queue.length === 0 && s.wisps.length === 0) {
      s.director.startBreather();
      s.score += 100 * s.wave;
      s.popups.push(makePopup(CFG.W / 2, 120, `WAVE ${s.wave} CLEAR  +${100 * s.wave}`, CFG.COLORS.gold));
      this.sfx.wave();
    }
    s.wave = s.director.wave;
  }
}
