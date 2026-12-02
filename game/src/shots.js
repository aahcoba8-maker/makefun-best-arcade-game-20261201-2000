// Deterministic states for the four screenshots (fixed seed, no animation).
import { CFG } from './config.js';
import { makeRng } from './random.js';
import { makePlayer, makeBullet, makeWisp, makeShard, makeParticle, makePopup } from './entities.js';
import { makeStars } from './game.js';

function baseState(seed) {
  const rng = makeRng(seed);
  const s = {
    mode: 'playing',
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
    wave: 1,
    wispsLeft: 0,
    bannerT: 0,
    novaFlash: null,
    shake: 0,
    time: 0,
    director: { wave: 1, queue: [], bannerT: 0, active: true },
  };
  return s;
}

function scatterWisps(s, spec) {
  // spec: [[type, x, y], ...]
  for (const [type, x, y] of spec) {
    const w = makeWisp(type, x, y, s.rng);
    if (type === 'gale') {
      w.state = 'warn';
      w.stateT = 0.5;
    }
    s.wisps.push(w);
  }
  s.wispsLeft = s.wisps.length;
}

export function buildShotState(name) {
  if (name === 'title') {
    const s = baseState(7);
    s.mode = 'title';
    s.best = 3420;
    scatterWisps(s, [
      ['cinder', 180, 120],
      ['cinder', 1120, 110],
      ['gale', 980, 380],
      ['hollow', 240, 400],
      ['cinder', 640, 420],
    ]);
    s.player.x = 640;
    s.player.y = 240;
    return s;
  }
  if (name === 'play') {
    const s = baseState(7);
    s.wave = 3;
    s.director.wave = 3;
    s.score = 1240;
    s.best = 3420;
    s.player.x = 560;
    s.player.y = 290;
    s.player.aim = -0.25;
    s.player.mult = 4;
    s.player.combo = 26;
    s.player.nova = 2;
    s.player.lives = 3;
    scatterWisps(s, [
      ['cinder', 820, 150],
      ['cinder', 900, 260],
      ['cinder', 760, 360],
      ['gale', 1020, 180],
      ['gale', 1080, 330],
      ['hollow', 880, 90],
      ['hollow', 700, 420],
      ['cinder', 1180, 240],
      ['cinder', 660, 120],
      ['maw', 1150, 120],
      ['cinder', 980, 420],
      ['mini', 840, 210],
      ['mini', 860, 230],
      ['cinder', 420, 180],
    ]);
    for (let i = 0; i < 8; i++) {
      s.shards.push(makeShard(480 + i * 46, 340 + (i % 2) * 40, s.rng));
    }
    for (let i = 0; i < 9; i++) {
      const a = -0.25 + (i - 4) * 0.06;
      s.bullets.push(makeBullet(600 + i * 38, 282 - i * 4, a));
    }
    s.particles.push(...makeParticle(820, 150, '#ff4fd8', 10, 120));
    s.particles.push(...makeParticle(1020, 180, '#ff8a3d', 8, 120));
    s.popups.push(makePopup(820, 120, '+200', CFG.COLORS.gold));
    s.popups.push(makePopup(700, 380, '+80', CFG.COLORS.white));
    return s;
  }
  if (name === 'nova') {
    const s = baseState(7);
    s.wave = 4;
    s.director.wave = 4;
    s.score = 2860;
    s.best = 3420;
    s.player.x = 640;
    s.player.y = 250;
    s.player.aim = 0.3;
    s.player.mult = 6;
    s.player.combo = 42;
    s.player.nova = 1;
    s.player.lives = 2;
    s.novaFlash = { x: 640, y: 250, t: 0.28, max: 0.45 };
    scatterWisps(s, [
      ['cinder', 780, 160],
      ['cinder', 820, 330],
      ['gale', 900, 250],
      ['hollow', 760, 420],
      ['maw', 1080, 150],
      ['cinder', 1120, 380],
      ['mini', 700, 180],
      ['cinder', 480, 140],
    ]);
    for (let i = 0; i < 6; i++) {
      s.shards.push(makeShard(520 + i * 40, 360, s.rng));
    }
    s.particles.push(...makeParticle(780, 160, '#ff4fd8', 16, 200));
    s.particles.push(...makeParticle(820, 330, '#ff4fd8', 14, 200));
    s.particles.push(...makeParticle(900, 250, '#ff8a3d', 14, 200));
    s.particles.push(...makeParticle(640, 250, '#f5b942', 22, 240));
    s.popups.push(makePopup(780, 130, '+300', CFG.COLORS.gold));
    s.popups.push(makePopup(900, 220, '+480', CFG.COLORS.gold));
    return s;
  }
  // gameover
  const s = baseState(7);
  s.mode = 'gameover';
  s.wave = 5;
  s.director.wave = 5;
  s.score = 3420;
  s.finalScore = 3420;
  s.best = 3420;
  s.newBest = true;
  s.player.lives = 0;
  scatterWisps(s, [
    ['cinder', 200, 100],
    ['cinder', 1100, 90],
    ['gale', 1050, 400],
    ['hollow', 150, 400],
  ]);
  return s;
}
