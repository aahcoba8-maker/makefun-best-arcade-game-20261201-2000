// Player, bullets, wisps, shards, particles — plain data + updates.
import { CFG } from './config.js';

let nextId = 1;

export function makePlayer() {
  return {
    x: CFG.W / 2,
    y: CFG.H / 2 + 40,
    r: CFG.PLAYER_R,
    vx: 0,
    vy: 0,
    aim: 0,
    lives: CFG.MAX_LIVES,
    invuln: 0,
    fireCd: 0,
    nova: 1,
    shards: 0,
    combo: 0,
    mult: 1,
    multTimer: 0,
    shake: 0,
  };
}

export function makeBullet(x, y, angle) {
  return {
    id: nextId++,
    x,
    y,
    vx: Math.cos(angle) * CFG.BULLET_SPEED,
    vy: Math.sin(angle) * CFG.BULLET_SPEED,
    r: CFG.BULLET_R,
    life: 1.1,
  };
}

// type: cinder | gale | hollow | mini | maw
export function makeWisp(type, x, y, rng) {
  const s = CFG.WISP[type];
  const w = {
    id: nextId++,
    type,
    x,
    y,
    r: s.r,
    hp: s.hp,
    maxHp: s.hp,
    speed: s.speed * rng.range(0.9, 1.15),
    color: s.color,
    angle: rng.range(0, Math.PI * 2),
    t: rng.range(0, 10),
    state: 'chase', // gale: 'warn' then 'dash'
    stateT: 0,
    vx: 0,
    vy: 0,
    flash: 0,
    grazed: false,
    // maw-only
    spawnCd: rng.range(2.5, 4),
    orbitA: rng.range(0, Math.PI * 2),
  };
  return w;
}

export function makeShard(x, y, rng) {
  return {
    id: nextId++,
    x,
    y,
    r: CFG.SHARD_R,
    vx: rng.range(-30, 30),
    vy: rng.range(-70, -20),
    t: rng.range(0, 6),
    life: 9,
  };
}

export function makeParticle(x, y, color, n, speed) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (speed || 140) * (0.3 + Math.random() * 0.9);
    out.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
      color,
      size: 2 + Math.random() * 3.5,
    });
  }
  return out;
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color: color || CFG.COLORS.white, life: 0.9, maxLife: 0.9 };
}

export function edgeSpawn(rng, margin) {
  const m = margin || 30;
  const side = rng.int(0, 3);
  if (side === 0) return { x: rng.range(0, CFG.W), y: -m };
  if (side === 1) return { x: CFG.W + m, y: rng.range(0, CFG.H) };
  if (side === 2) return { x: rng.range(0, CFG.W), y: CFG.H + m };
  return { x: -m, y: rng.range(0, CFG.H) };
}

// --- per-frame updates (pure-ish, mutate the passed objects) ---

export function updateBullets(bullets, dt) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > CFG.W + 20 || b.y < -20 || b.y > CFG.H + 20) {
      bullets.splice(i, 1);
    }
  }
}

export function updateWisp(w, player, dt, rng) {
  w.t += dt;
  if (w.flash > 0) w.flash -= dt;
  const dx = player.x - w.x;
  const dy = player.y - w.y;
  const d = Math.hypot(dx, dy) || 1;
  if (w.type === 'cinder' || w.type === 'mini') {
    // slow drift toward the lantern, with a wobble
    const wob = Math.sin(w.t * 2.2) * 0.6;
    const nx = dx / d;
    const ny = dy / d;
    w.x += (nx * w.speed + -ny * wob * 30) * dt;
    w.y += (ny * w.speed + nx * wob * 30) * dt;
  } else if (w.type === 'gale') {
    if (w.state === 'warn') {
      w.stateT -= dt;
      // shiver in place while telegraphing
      w.x += Math.sin(w.t * 40) * 12 * dt;
      if (w.stateT <= 0) {
        w.state = 'dash';
        w.stateT = 0.55;
        w.vx = (dx / d) * 520;
        w.vy = (dy / d) * 520;
      }
    } else if (w.state === 'dash') {
      w.stateT -= dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      if (w.stateT <= 0) {
        w.state = 'warn';
        w.stateT = 0.9;
      }
    } else {
      w.state = 'warn';
      w.stateT = 0.7;
    }
  } else if (w.type === 'hollow') {
    w.x += (dx / d) * w.speed * dt;
    w.y += (dy / d) * w.speed * dt;
  } else if (w.type === 'maw') {
    // slow orbit around the player, spawning cinders
    w.orbitA += dt * 0.35;
    const wantX = player.x + Math.cos(w.orbitA) * 260;
    const wantY = player.y + Math.sin(w.orbitA) * 130;
    w.x += (wantX - w.x) * 0.5 * dt;
    w.y += (wantY - w.y) * 0.5 * dt;
    w.spawnCd -= dt;
    if (w.spawnCd <= 0) {
      w.spawnCd = rng.range(3.2, 4.5);
      return makeWisp('cinder', w.x + rng.range(-20, 20), w.y + rng.range(-20, 20), rng);
    }
  }
  return null;
}

export function updateShards(shards, player, dt) {
  for (let i = shards.length - 1; i >= 0; i--) {
    const s = shards[i];
    s.t += dt;
    s.life -= dt;
    // magnet toward the player when close
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 110) {
      s.vx += (dx / d) * 900 * dt;
      s.vy += (dy / d) * 900 * dt;
    } else {
      s.vx *= 1 - 2 * dt;
      s.vy *= 1 - 2 * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.life <= 0) shards.splice(i, 1);
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.5 * dt;
    p.vy *= 1 - 2.5 * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 42 * dt;
    p.life -= dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}
