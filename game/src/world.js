// MOTHKEEPER — the simulation. One world holds the keeper, the falling moths,
// the hunting bats, the golden embers, the particles and the floating score
// popups. updateWorld moves everything one step and reports what happened so
// the main loop can play the matching sound.
import { COLOURS, HUD_H, INVULN_SECONDS, LANTERN_RADIUS, PLAYER_RADIUS, PLAYER_SPEED, SCORE, START_LIVES, VIEW_H, VIEW_W, WAVE_SECONDS, waveTuning } from './config.js';
import { chance, makeRng, pick, range } from './random.js';
import { steerVector } from './input.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * (VIEW_H - 120), r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2) });
  }
  return {
    seed,
    rng,
    state: 'title', // title | play | over
    time: 0,
    waveTime: 0,
    wave: 1,
    score: 0,
    best: 0,
    lives: START_LIVES,
    combo: 0,
    bestCombo: 0,
    mothsCaught: 0,
    mothsMissed: 0,
    embersCaught: 0,
    batsDodged: 0,
    player: { x: VIEW_W / 2, y: VIEW_H - 170, vx: 0, vy: 0, invuln: 0, blink: 0 },
    moths: [],
    bats: [],
    embers: [],
    particles: [],
    popups: [],
    stars,
    mothTimer: 0.4,
    batTimer: 1.6,
    emberTimer: 6,
    shake: 0,
    flash: 0,
    banner: '',
    bannerTime: 0,
    deathCause: '',
    frozen: false,
    events: [],
  };
}

export function resetRun(world) {
  const keepBest = world.best;
  const fresh = createWorld(world.seed + 7);
  fresh.best = keepBest;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.state = 'play';
  world.banner = 'WAVE 1 — CATCH THE MOTHS';
  world.bannerTime = 2.2;
}

function burst(world, x, y, colour, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: range(world.rng, 0.35, 0.8), maxLife: 0.8,
      r: range(world.rng, 2, 5), colour,
    });
  }
}

function popup(world, x, y, text, colour) {
  world.popups.push({ x, y, text, colour, life: 1.1, maxLife: 1.1 });
}

function spawnMoth(world, tuning) {
  const gold = chance(world.rng, 0.18);
  world.moths.push({
    x: range(world.rng, 40, VIEW_W - 40),
    y: -20,
    vy: range(world.rng, tuning.mothSpeed * 0.8, tuning.mothSpeed * 1.4),
    sway: range(world.rng, 20, 70),
    phase: world.rng() * Math.PI * 2,
    flap: world.rng() * Math.PI * 2,
    r: gold ? 15 : 12,
    gold,
    value: gold ? SCORE.moth * 2 : SCORE.moth,
  });
}

function spawnBat(world, tuning) {
  const kind = world.wave >= tuning.diverFrom && chance(world.rng, 0.3)
    ? 'diver'
    : world.wave >= tuning.zigzagFrom && chance(world.rng, 0.45) ? 'zigzag' : 'cruiser';
  const fromLeft = chance(world.rng, 0.5);
  world.bats.push({
    kind,
    x: fromLeft ? -30 : VIEW_W + 30,
    y: range(world.rng, HUD_H + 40, VIEW_H - 220),
    vx: (fromLeft ? 1 : -1) * range(world.rng, tuning.batSpeed * 0.85, tuning.batSpeed * 1.25),
    baseY: 0,
    phase: world.rng() * Math.PI * 2,
    flap: world.rng() * Math.PI * 2,
    r: kind === 'diver' ? 20 : 17,
    dived: false,
    nearMissed: false,
  });
  const bat = world.bats[world.bats.length - 1];
  bat.baseY = bat.y;
}

function spawnEmber(world) {
  world.embers.push({
    x: range(world.rng, 60, VIEW_W - 60),
    y: range(world.rng, HUD_H + 60, VIEW_H - 260),
    phase: world.rng() * Math.PI * 2,
    r: 13,
    life: 7,
  });
}

function killPlayer(world, cause) {
  world.lives -= 1;
  world.combo = 0;
  world.deathCause = cause;
  world.shake = 16;
  world.flash = 0.55;
  world.player.invuln = INVULN_SECONDS;
  burst(world, world.player.x, world.player.y, COLOURS.danger, 26, 260);
  burst(world, world.player.x, world.player.y, COLOURS.amber, 14, 180);
  world.events.push('hurt');
  if (world.lives <= 0) {
    world.state = 'over';
    world.best = Math.max(world.best, world.score);
    world.events.push('over');
  }
}

export function updateWorld(world, dt, input, audio) {
  world.events = [];
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.bannerTime > 0) world.bannerTime -= dt;

  // Particles and popups always drift, even on the title screen.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) {
    p.y -= 46 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);

  if (world.state === 'title') {
    // A living backdrop behind the title: moths drift, no bats yet.
    world.mothTimer -= dt;
    if (world.mothTimer <= 0) {
      world.mothTimer = 0.9;
      spawnMoth(world, waveTuning(1));
    }
    for (const m of world.moths) {
      m.y += m.vy * 0.6 * dt;
      m.x += Math.sin(world.time * 1.4 + m.phase) * m.sway * dt;
      m.flap += dt * 9;
    }
    world.moths = world.moths.filter((m) => m.y < VIEW_H + 30);
    return;
  }

  if (world.state !== 'play') return;

  const tuning = waveTuning(world.wave);
  world.waveTime += dt;
  if (world.waveTime >= WAVE_SECONDS) {
    world.waveTime = 0;
    world.wave += 1;
    const bonus = SCORE.waveBonus + world.wave * 25;
    world.score += bonus;
    world.banner = `WAVE ${world.wave} — FASTER!  +${bonus}`;
    world.bannerTime = 2.4;
    world.events.push('wave');
    popup(world, VIEW_W / 2, 220, `WAVE BONUS +${bonus}`, COLOURS.amberHot);
  }

  // --- the keeper ---
  const p = world.player;
  if (p.invuln > 0) p.invuln -= dt;
  const steer = steerVector(input);
  if (steer.byKeys) {
    p.x += steer.x * PLAYER_SPEED * dt;
    p.y += steer.y * PLAYER_SPEED * dt;
    input.mouseActive = false;
  } else if (input.mouseActive) {
    // Mouse steers by position: glide toward the pointer, same frame.
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.min(dist, PLAYER_SPEED * 1.15 * dt);
    if (dist > 1) {
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
    }
  }
  p.x = Math.max(PLAYER_RADIUS, Math.min(VIEW_W - PLAYER_RADIUS, p.x));
  p.y = Math.max(HUD_H + PLAYER_RADIUS, Math.min(VIEW_H - PLAYER_RADIUS - 8, p.y));
  p.blink += dt;

  // --- spawns ---
  world.mothTimer -= dt;
  if (world.mothTimer <= 0) {
    world.mothTimer = tuning.mothEvery * range(world.rng, 0.75, 1.25);
    spawnMoth(world, tuning);
  }
  world.batTimer -= dt;
  if (world.batTimer <= 0) {
    world.batTimer = tuning.batEvery * range(world.rng, 0.8, 1.3);
    spawnBat(world, tuning);
  }
  world.emberTimer -= dt;
  if (world.emberTimer <= 0) {
    world.emberTimer = tuning.emberEvery;
    spawnEmber(world);
  }

  // --- moths: catch them in the lantern light ---
  for (const m of world.moths) {
    m.y += m.vy * dt;
    m.x += Math.sin(world.time * 2.2 + m.phase) * m.sway * dt;
    m.flap += dt * 11;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < LANTERN_RADIUS * 0.62 + m.r) {
      world.combo += 1;
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      const gained = m.value + (world.combo - 1) * SCORE.comboStep;
      world.score += gained;
      world.mothsCaught += 1;
      burst(world, m.x, m.y, m.gold ? COLOURS.mothGold : COLOURS.moth, m.gold ? 16 : 10, 150);
      popup(world, m.x, m.y - 14, `+${gained}${world.combo >= 3 ? '  x' + world.combo : ''}`, m.gold ? COLOURS.mothGold : COLOURS.moth);
      world.events.push('catch');
      m.caught = true;
    }
  }
  const missed = world.moths.filter((m) => !m.caught && m.y > VIEW_H + 24);
  if (missed.length > 0) {
    world.mothsMissed += missed.length;
    if (world.combo >= 4) popup(world, p.x, p.y - 60, 'COMBO LOST', COLOURS.danger);
    world.combo = 0;
  }
  world.moths = world.moths.filter((m) => !m.caught && m.y <= VIEW_H + 24);

  // --- embers: risk the open sky for a big bonus ---
  for (const e of world.embers) {
    e.life -= dt;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < PLAYER_RADIUS + e.r + 10) {
      world.score += SCORE.ember;
      world.embersCaught += 1;
      burst(world, e.x, e.y, COLOURS.ember, 18, 200);
      popup(world, e.x, e.y - 16, `+${SCORE.ember} EMBER!`, COLOURS.ember);
      world.events.push('ember');
      e.caught = true;
    }
  }
  world.embers = world.embers.filter((e) => !e.caught && e.life > 0);

  // --- bats: the reason every death is visible ---
  for (const b of world.bats) {
    b.flap += dt * 10;
    if (b.kind === 'zigzag') {
      b.x += b.vx * dt;
      b.y = b.baseY + Math.sin(world.time * 4 + b.phase) * 90;
    } else if (b.kind === 'diver') {
      b.x += b.vx * dt;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      if (!b.dived && Math.abs(dx) < 190 && dy > 0 && dy < 320) {
        b.dived = true;
        b.vx = Math.sign(dx || 1) * 320;
      }
      if (b.dived) b.y += 300 * dt;
    } else {
      b.x += b.vx * dt;
      b.y = b.baseY + Math.sin(world.time * 2.4 + b.phase) * 46;
    }
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (!b.nearMissed && d < 74 && d >= PLAYER_RADIUS + b.r && p.invuln <= 0) {
      b.nearMissed = true;
      world.score += SCORE.nearMiss;
      world.batsDodged += 1;
      popup(world, b.x, b.y - 24, `CLOSE! +${SCORE.nearMiss}`, COLOURS.bat);
      world.events.push('near');
    }
    if (d < PLAYER_RADIUS + b.r - 4 && p.invuln <= 0) {
      killPlayer(world, b.kind === 'diver' ? 'A diving bat snatched your flame!' : 'A shadow bat struck your lantern!');
      b.gone = true;
    }
  }
  world.bats = world.bats.filter((b) => !b.gone && b.x > -80 && b.x < VIEW_W + 80 && b.y < VIEW_H + 60);
}
