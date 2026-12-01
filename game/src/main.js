// MOTHKEEPER — the main loop. Wires the canvas, input, audio, simulation and
// renderer together, runs the frame clock, and publishes the debug handle the
// playtest reads: window.__game.
import { VIEW_H, VIEW_W } from './config.js';
import { consumeEdges, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, resetRun, updateWorld } from './world.js';
import { renderWorld } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(20261201);
const query = new URLSearchParams(window.location.search);
const hasShot = query.has('shot');

if (hasShot) applyShot(world, query, audio);

let last = performance.now();
let announced = '';

function announce(text) {
  if (text === announced) return;
  announced = text;
  if (status) status.textContent = text;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const edges = consumeEdges(input);
  if (edges.mute) audio.toggleMute();
  if (edges.start || edges.restart) audio.ensure();

  if (world.frozen && (edges.start || edges.restart)) {
    // A frozen screenshot state is still the real game: starting from it
    // unfreezes into a fresh run, exactly like the title screen does.
    world.frozen = false;
    resetRun(world);
    audio.startJingle();
    announce('A new night begins. Wave 1.');
  }

  if (!world.frozen) {
    if (world.state === 'title' && edges.start) {
      resetRun(world);
      audio.startJingle();
      announce('Wave 1. Catch the moths, dodge the bats.');
    } else if (world.state === 'over' && (edges.start || edges.restart)) {
      resetRun(world);
      audio.startJingle();
      announce('A new night begins. Wave 1.');
    } else if (world.state === 'play' && edges.restart) {
      resetRun(world);
      announce('Restarted. Wave 1.');
    }
    updateWorld(world, dt, input, audio);
    audio.musicTick(dt, world.state === 'play');
    for (const event of world.events) {
      if (event === 'catch') audio.catchMoth(world.combo);
      if (event === 'ember') audio.catchEmber();
      if (event === 'near') audio.nearMiss();
      if (event === 'hurt') audio.hurt();
      if (event === 'wave') audio.waveHorn();
      if (event === 'over') audio.gameOver();
    }
    if (world.state === 'play') {
      announce(`Score ${world.score}, wave ${world.wave}, ${world.lives} lives.`);
    }
  } else {
    // Frozen screenshot states still shimmer: advance the clock so stars
    // twinkle and wings flap, without moving the simulation.
    world.time += dt;
  }

  renderWorld(ctx, world);

  window.__game = {
    state: world.state,
    score: world.score,
    best: world.best,
    lives: world.lives,
    wave: world.wave,
    combo: world.combo,
    mothsCaught: world.mothsCaught,
    mothsMissed: world.mothsMissed,
    embersCaught: world.embersCaught,
    batsDodged: world.batsDodged,
    moths: world.moths.length,
    bats: world.bats.length,
    player: { x: Math.round(world.player.x), y: Math.round(world.player.y) },
    frozen: world.frozen,
  };

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
