// All canvas drawing: background, entities, HUD, title / game-over screens.
import { CFG } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, state, t) {
  const { W, H } = CFG;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, CFG.COLORS.bg0);
  g.addColorStop(1, CFG.COLORS.bg1);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // dim stars with a slow twinkle
  for (const s of state.stars) {
    const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cdd6ff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

export function drawWisp(ctx, w, t) {
  ctx.save();
  ctx.translate(w.x, w.y);
  const flash = w.flash > 0;
  const body = flash ? '#ffffff' : w.color;
  ctx.shadowColor = w.color;
  ctx.shadowBlur = flash ? 26 : 16;
  ctx.fillStyle = body;
  if (w.type === 'gale' && w.state === 'warn') {
    // telegraph: pulsing ring + shrinking core so the dash reads clearly
    const pulse = 0.5 + 0.5 * Math.sin(t * 18);
    ctx.globalAlpha = 0.55 + 0.35 * pulse;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, w.r + 10 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, w.r * (0.7 + 0.2 * pulse), 0, Math.PI * 2);
    ctx.fill();
  } else if (w.type === 'hollow') {
    // ring with a hollow core
    ctx.lineWidth = 5;
    ctx.strokeStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, w.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (w.type === 'maw') {
    // big spiked maw: outer ring + inner eye
    ctx.lineWidth = 6;
    ctx.strokeStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, w.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0505';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    // hp arc on top
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, w.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (w.hp / w.maxHp));
    ctx.stroke();
  } else {
    // cinder / mini: solid glowing orb with a bright core
    ctx.beginPath();
    ctx.arc(0, 0, w.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, w.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPlayer(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const blink = p.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  // lantern glow
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 30;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r + 14);
  g.addColorStop(0, '#fff3c4');
  g.addColorStop(0.45, CFG.COLORS.gold);
  g.addColorStop(1, 'rgba(245,185,66,0.15)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, p.r + 10, 0, Math.PI * 2);
  ctx.fill();
  // flame core
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.ellipse(0, -1, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // aim tick toward the mouse
  ctx.rotate(p.aim);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.r + 8, 0);
  ctx.lineTo(p.r + 18, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawBullets(ctx, bullets) {
  for (const b of bullets) {
    ctx.save();
    ctx.shadowColor = CFG.COLORS.cyan;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CFG.COLORS.cyan;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawShards(ctx, shards, t) {
  for (const s of shards) {
    const bob = Math.sin(t * 3 + s.t) * 2;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(t * 1.5 + s.t);
    ctx.shadowColor = CFG.COLORS.gold;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CFG.COLORS.goldSoft;
    // ember diamond
    ctx.beginPath();
    ctx.moveTo(0, -s.r);
    ctx.lineTo(s.r * 0.7, 0);
    ctx.lineTo(0, s.r);
    ctx.lineTo(-s.r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, sans-serif';
  for (const p of popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawFlameIcon(ctx, x, y, scale, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = lit ? 10 : 0;
  ctx.fillStyle = lit ? CFG.COLORS.gold : 'rgba(139,147,184,0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.bezierCurveTo(6, -2, 7, 3, 4, 7);
  ctx.bezierCurveTo(2, 9.5, -2, 9.5, -4, 7);
  ctx.bezierCurveTo(-7, 3, -6, -2, 0, -9);
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state) {
  const { W } = CFG;
  const p = state.player;
  ctx.textAlign = 'center';
  // score, big, top center
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(state.score).padStart(6, '0'), W / 2, 52);
  ctx.shadowBlur = 0;
  // multiplier + nova under the score
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = p.mult > 1 ? CFG.COLORS.gold : CFG.COLORS.dim;
  ctx.fillText(`x${p.mult}  MULTIPLIER`, W / 2 - 90, 82);
  ctx.fillStyle = CFG.COLORS.cyan;
  ctx.fillText(`NOVA ${'◆'.repeat(p.nova)}${'◇'.repeat(CFG.NOVA_MAX - p.nova)}`, W / 2 + 110, 82);
  // lives, top left
  ctx.textAlign = 'left';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.dim;
  ctx.fillText('LIGHT', 24, 30);
  for (let i = 0; i < CFG.MAX_LIVES; i++) {
    drawFlameIcon(ctx, 40 + i * 30, 52, 1.15, i < p.lives);
  }
  // wave, top right
  ctx.textAlign = 'right';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText(`WAVE ${state.wave}`, W - 24, 44);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.dim;
  const left = state.wispsLeft;
  ctx.fillText(left > 0 ? `${left} wisps left` : 'clear the wave', W - 24, 68);
  ctx.textAlign = 'center';
}

export function drawLight(ctx, state) {
  // the lantern's radial light over the darkness
  const p = state.player;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 250);
  g.addColorStop(0, 'rgba(245,185,66,0.16)');
  g.addColorStop(0.5, 'rgba(245,185,66,0.06)');
  g.addColorStop(1, 'rgba(245,185,66,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p.x - 250, p.y - 250, 500, 500);
  ctx.restore();
  // vignette
  const v = ctx.createRadialGradient(640, 240, 180, 640, 240, 720);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(2,4,12,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CFG.W, CFG.H);
}

export function drawNovaFlash(ctx, flash) {
  // expanding gold ring + white flash at the nova moment
  const k = 1 - flash.t / flash.max;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, flash.t / flash.max) * 0.5;
  ctx.fillStyle = '#fff2c0';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = CFG.COLORS.gold;
  ctx.lineWidth = 10;
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(flash.x, flash.y, 20 + k * CFG.NOVA_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawWaveBanner(ctx, state) {
  if (state.bannerT <= 0) return;
  const a = Math.min(1, state.bannerT / 0.5);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.fillText(`WAVE ${state.wave}`, CFG.W / 2, CFG.H / 2 - 8);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.shadowBlur = 0;
  ctx.fillStyle = CFG.COLORS.goldSoft;
  ctx.fillText('hold the light — they are coming', CFG.W / 2, CFG.H / 2 + 28);
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,18,0.55)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.shadowColor = CFG.COLORS.gold;
  ctx.shadowBlur = 26;
  ctx.fillText('LUMENKEEPER', CFG.W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.goldSoft;
  ctx.fillText('Hold the Last Light', CFG.W / 2, 232);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = '#c9d2f2';
  ctx.fillText('WASD / arrows — move      mouse — aim      click / Space — shoot', CFG.W / 2, 292);
  ctx.fillText('Shift / right-click — NOVA blast      shards feed your multiplier (max x8)', CFG.W / 2, 322);
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = CFG.COLORS.white;
    ctx.fillText('click or press Enter to begin', CFG.W / 2, 384);
  }
  if (state.best > 0) {
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = CFG.COLORS.dim;
    ctx.fillText(`best score  ${state.best}`, CFG.W / 2, 424);
  }
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,6,18,0.72)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.red;
  ctx.shadowColor = CFG.COLORS.red;
  ctx.shadowBlur = 18;
  ctx.fillText('THE LIGHT FADES', CFG.W / 2, 128);
  ctx.shadowBlur = 0;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.dim;
  ctx.fillText('FINAL SCORE', CFG.W / 2, 178);
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.white;
  ctx.fillText(String(state.finalScore).padStart(6, '0'), CFG.W / 2, 268);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = CFG.COLORS.goldSoft;
  const bestLine = state.newBest ? '  ★ NEW BEST' : '';
  ctx.fillText(`reached WAVE ${state.wave}      best ${state.best}${bestLine}`, CFG.W / 2, 316);
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (blink) {
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = CFG.COLORS.white;
    ctx.fillText('press R or click to play again', CFG.W / 2, 380);
  }
  ctx.restore();
}

export function render(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 8;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, state, t);
  if (state.mode === 'title') {
    for (const w of state.wisps) drawWisp(ctx, w, t);
    drawTitle(ctx, state);
    ctx.restore();
    return;
  }
  for (const s of state.shards) drawShards(ctx, [s], t);
  for (const w of state.wisps) drawWisp(ctx, w, t);
  drawBullets(ctx, state.bullets);
  drawParticles(ctx, state.particles);
  if (state.mode === 'playing') drawPlayer(ctx, state.player, t);
  drawPopups(ctx, state.popups);
  drawLight(ctx, state);
  if (state.novaFlash) drawNovaFlash(ctx, state.novaFlash);
  if (state.mode === 'playing') drawHud(ctx, state);
  drawWaveBanner(ctx, state);
  if (state.mode === 'gameover') drawGameOver(ctx, state);
  ctx.restore();
}
