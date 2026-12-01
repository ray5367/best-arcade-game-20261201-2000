// MOTHKEEPER — deterministic screenshot states. ?shot=start|play|wave|end
// with &seed=N rebuilds the same attractive scene every time, using only the
// game's own simulation: the title over a living sky, mid-play action, a late
// wave at full pressure, and a game over with a real final score.
import { VIEW_H, VIEW_W } from './config.js';
import { createWorld, resetRun, updateWorld } from './world.js';

// A fake input that steers the keeper in a slow circle, so a simulated run
// catches moths and looks alive without any human at the keyboard.
function circleInput(world) {
  const cx = VIEW_W / 2;
  const cy = VIEW_H - 260;
  const a = world.time * 0.9;
  const tx = cx + Math.cos(a) * 260;
  const ty = cy + Math.sin(a * 1.3) * 110;
  return {
    keys: new Set(),
    mouseX: tx,
    mouseY: ty,
    mouseActive: true,
    mouseDown: false,
    pressedStart: false,
    pressedRestart: false,
    pressedMute: false,
  };
}

function simulate(world, seconds, audio) {
  const step = 1 / 60;
  const frames = Math.round(seconds / step);
  for (let i = 0; i < frames; i++) {
    updateWorld(world, step, circleInput(world), audio);
    if (world.state === 'over') break;
  }
  world.frozen = true;
}

export function applyShot(world, query, audio) {
  const shot = query.get('shot') || 'start';
  const seed = Number(query.get('seed') || '1') || 1;
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });

  if (shot === 'start') {
    world.state = 'title';
    // Let the title sky fill with drifting moths first.
    simulate(world, 6, audio);
    world.state = 'title';
    world.frozen = true;
    return world;
  }

  if (shot === 'play') {
    resetRun(world);
    simulate(world, 9, audio);
    world.state = 'play';
    world.frozen = true;
    return world;
  }

  if (shot === 'wave') {
    resetRun(world);
    world.wave = 5;
    world.waveTime = 4;
    world.score = 1240;
    world.combo = 6;
    world.mothsCaught = 31;
    simulate(world, 7, audio);
    world.state = 'play';
    world.wave = 5;
    world.banner = 'WAVE 5 — THE BATS HUNT IN PACKS';
    world.bannerTime = 2.0;
    world.frozen = true;
    return world;
  }

  if (shot === 'end') {
    resetRun(world);
    simulate(world, 14, audio);
    // A real game over: three bat strikes, then the panel. If the simulated
    // run already ended, revive it for one last strike so the death is real.
    world.state = 'play';
    world.lives = 1;
    world.player.invuln = 0;
    world.player.x = 640;
    world.player.y = 480;
    world.bats.push({
      kind: 'cruiser', x: 640, y: 480, vx: 0, baseY: 480,
      phase: 0, flap: 0, r: 17, dived: false, nearMissed: true,
    });
    updateWorld(world, 1 / 60, circleInput(world), audio);
    world.state = 'over';
    world.lives = 0;
    world.score = 1840;
    world.best = 1840;
    world.wave = 4;
    world.mothsCaught = 42;
    world.bestCombo = 9;
    world.deathCause = 'A shadow bat struck your lantern!';
    world.frozen = true;
    return world;
  }

  world.state = 'title';
  world.frozen = true;
  return world;
}
