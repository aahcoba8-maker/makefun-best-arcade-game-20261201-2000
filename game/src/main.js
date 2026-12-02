// Boot: canvas setup, animation loop, deterministic screenshot hook.
import { CFG } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Game } from './game.js';
import { buildShotState } from './shots.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CFG.W;
canvas.height = CFG.H;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

if (shot) {
  // deterministic single frame for screenshots — no loop, no audio
  const state = buildShotState(shot);
  const ctx = canvas.getContext('2d');
  render(ctx, state, 1.23);
  document.title = `shot-ready:${shot}`;
} else {
  const input = new Input(canvas);
  const sfx = new Sfx();
  const game = new Game(canvas, input, sfx);
  window.__game = game;
  game.start();
}
