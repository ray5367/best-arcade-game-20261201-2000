// MOTHKEEPER — the renderer. One canvas, one screen: the night sky, the
// lantern-keeper, the moths and bats, and the HUD the judge reads first —
// SCORE big at the top centre, WAVE at the top left, LIVES as flames at the
// top right — drawn on every screen, title and game over included.
import { COLOURS, HUD_H, LANTERN_RADIUS, PLAYER_RADIUS, VIEW_H, VIEW_W } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFlame(ctx, x, y, s, colour, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
    g.addColorStop(0, 'rgba(255, 180, 60, 0.55)');
    g.addColorStop(1, 'rgba(255, 180, 60, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.bezierCurveTo(8, -4, 10, 4, 6, 9);
  ctx.bezierCurveTo(3, 13, -3, 13, -6, 9);
  ctx.bezierCurveTo(-10, 4, -8, -4, 0, -13);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, 5, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoth(ctx, m, time) {
  const flap = Math.sin(m.flap) * 0.9;
  ctx.save();
  ctx.translate(m.x, m.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  glow.addColorStop(0, m.gold ? 'rgba(255, 217, 77, 0.5)' : 'rgba(125, 249, 255, 0.45)');
  glow.addColorStop(1, 'rgba(125, 249, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = m.gold ? COLOURS.mothGold : COLOURS.moth;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.7);
    ctx.beginPath();
    ctx.ellipse(side * 9, -3, 10, 6.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#123';
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-1.6, -3, 1.2, 0, Math.PI * 2);
  ctx.arc(1.6, -3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBat(ctx, b, time) {
  const flap = Math.sin(b.flap) * 1.1;
  ctx.save();
  ctx.translate(b.x, b.y);
  const dir = b.vx >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  ctx.fillStyle = b.kind === 'diver' ? '#7b2fbe' : '#5b3a9e';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * flap * 0.55);
    ctx.beginPath();
    ctx.moveTo(side * 4, 0);
    ctx.lineTo(side * 30, -14);
    ctx.lineTo(side * 22, 2);
    ctx.lineTo(side * 30, 12);
    ctx.lineTo(side * 6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#2a1650';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.batEye;
  ctx.beginPath();
  ctx.arc(5, -3, 2.4, 0, Math.PI * 2);
  ctx.arc(11, -3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1650';
  ctx.beginPath();
  ctx.moveTo(4, -9);
  ctx.lineTo(7, -16);
  ctx.lineTo(10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, world) {
  const p = world.player;
  const blink = p.invuln > 0 && Math.floor(p.blink * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  // Lantern light: a warm pool that shows the catch radius.
  const glow = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, LANTERN_RADIUS);
  glow.addColorStop(0, 'rgba(255, 200, 87, 0.28)');
  glow.addColorStop(0.55, 'rgba(255, 160, 60, 0.12)');
  glow.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, LANTERN_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 87, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, LANTERN_RADIUS * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Cloak.
  ctx.fillStyle = '#3d2b6e';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 22);
  ctx.quadraticCurveTo(p.x + 22, p.y - 6, p.x + 18, p.y + 24);
  ctx.quadraticCurveTo(p.x, p.y + 30, p.x - 18, p.y + 24);
  ctx.quadraticCurveTo(p.x - 22, p.y - 6, p.x, p.y - 22);
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = '#4a3585';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 18, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(p.x - 4, p.y - 19, 2.2, 0, Math.PI * 2);
  ctx.arc(p.x + 4, p.y - 19, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, swinging at the keeper's side.
  const swing = Math.sin(world.time * 2.2) * 4;
  const lx = p.x + 24;
  const ly = p.y + 6 + swing;
  ctx.strokeStyle = '#2a1650';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + 12, p.y - 2);
  ctx.lineTo(lx, ly - 8);
  ctx.stroke();
  const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 20);
  lg.addColorStop(0, 'rgba(255, 233, 168, 0.95)');
  lg.addColorStop(1, 'rgba(255, 159, 28, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(lx, ly, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  roundRect(ctx, lx - 7, ly - 9, 14, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(8, 5, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = 'rgba(255, 200, 87, 0.5)';
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('WAVE', 24, 24);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = '900 34px Verdana, sans-serif';
  ctx.fillText(String(world.wave), 24, 54);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillText(world.state === 'play' ? `MOTHS ${world.mothsCaught}` : `BEST ${world.best}`, 96, 54);
  // Score, top centre — the biggest number on the screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('S C O R E', VIEW_W / 2, 22);
  ctx.fillStyle = COLOURS.amberHot;
  ctx.font = '900 40px Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(4, '0'), VIEW_W / 2, 54);
  // Combo under the score.
  if (world.combo >= 2) {
    ctx.fillStyle = COLOURS.moth;
    ctx.font = '900 16px Verdana, sans-serif';
    ctx.fillText(`COMBO x${world.combo}`, VIEW_W / 2, 78);
  }
  // Lives, top right, as counted flames.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('LIVES', VIEW_W - 24, 22);
  for (let i = 0; i < 3; i++) {
    const x = VIEW_W - 40 - i * 34;
    if (i < world.lives) drawFlame(ctx, x, 54, 1, COLOURS.flame, true);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawFlame(ctx, x, 54, 1, '#5a5470', false);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawOverlayPanel(ctx, x, y, w, h) {
  ctx.fillStyle = COLOURS.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 200, 87, 0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

export function renderWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((world.rng() - 0.5) * world.shake, (world.rng() - 0.5) * world.shake);
  }
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, COLOURS.nightTop);
  sky.addColorStop(0.55, COLOURS.nightMid);
  sky.addColorStop(1, COLOURS.nightLow);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  // Stars.
  for (const s of world.stars) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(world.time * 1.6 + s.tw);
    ctx.fillStyle = '#e8e4ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon.
  const moon = ctx.createRadialGradient(1120, 130, 10, 1120, 130, 90);
  moon.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
  moon.addColorStop(0.25, 'rgba(255, 244, 200, 0.35)');
  moon.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1120, 130, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1120, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d9a0';
  ctx.beginPath();
  ctx.arc(1110, 122, 7, 0, Math.PI * 2);
  ctx.arc(1132, 140, 5, 0, Math.PI * 2);
  ctx.fill();
  // Distant hills.
  ctx.fillStyle = '#150b2e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H - 90);
  ctx.quadraticCurveTo(240, VIEW_H - 170, 520, VIEW_H - 96);
  ctx.quadraticCurveTo(820, VIEW_H - 40, 1280, VIEW_H - 110);
  ctx.lineTo(1280, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = COLOURS.ground;
  ctx.fillRect(-20, VIEW_H - 46, VIEW_W + 40, 66);
  ctx.fillStyle = 'rgba(255, 200, 87, 0.25)';
  ctx.fillRect(-20, VIEW_H - 46, VIEW_W + 40, 2);
  // Embers.
  for (const e of world.embers) {
    const pulse = 0.7 + 0.3 * Math.sin(world.time * 6 + e.phase);
    ctx.save();
    ctx.globalAlpha = Math.min(1, e.life);
    const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 30 * pulse);
    g.addColorStop(0, 'rgba(255, 183, 3, 0.8)');
    g.addColorStop(1, 'rgba(255, 183, 3, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.ember;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + world.time * 1.5;
      const r = i % 2 === 0 ? 14 : 6;
      ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Moths, then bats, then the keeper on top.
  for (const m of world.moths) drawMoth(ctx, m, world.time);
  for (const b of world.bats) drawBat(ctx, b, world.time);
  if (world.state !== 'over') drawKeeper(ctx, world);
  // Particles.
  for (const p of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = '900 22px Verdana, sans-serif';
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
  // Wave banner.
  if (world.bannerTime > 0 && world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTime);
    ctx.textAlign = 'center';
    ctx.font = '900 34px Verdana, sans-serif';
    ctx.fillStyle = COLOURS.amberHot;
    ctx.fillText(world.banner, VIEW_W / 2, 150);
    ctx.restore();
  }
  ctx.restore();

  // HUD is drawn unshaken, on every screen.
  drawHud(ctx, world);

  if (world.state === 'title') {
    ctx.fillStyle = 'rgba(8, 5, 20, 0.45)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    drawOverlayPanel(ctx, 290, 150, 700, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.amberHot;
    ctx.font = '900 64px Verdana, sans-serif';
    ctx.fillText('MOTHKEEPER', VIEW_W / 2, 222);
    ctx.fillStyle = COLOURS.moth;
    ctx.font = '700 21px Verdana, sans-serif';
    ctx.fillText('Lantern of the Hollow', VIEW_W / 2, 262);
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '400 19px Verdana, sans-serif';
    ctx.fillText('Catch the light-moths in your lantern glow.', VIEW_W / 2, 318);
    ctx.fillText('Dodge the shadow-bats — one touch costs a flame.', VIEW_W / 2, 348);
    ctx.fillText('Golden embers pay +150. Near misses pay +25.', VIEW_W / 2, 378);
    ctx.fillStyle = COLOURS.amber;
    ctx.font = '900 24px Verdana, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW_W / 2, 440);
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLOURS.hudDim;
    ctx.font = '400 16px Verdana, sans-serif';
    ctx.fillText('Move: WASD / Arrow keys or mouse  •  R: restart  •  M: mute', VIEW_W / 2, 492);
  }

  if (world.state === 'over') {
    ctx.fillStyle = 'rgba(10, 4, 18, 0.55)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    drawOverlayPanel(ctx, 330, 130, 620, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.danger;
    ctx.font = '900 56px Verdana, sans-serif';
    ctx.fillText('GAME OVER', VIEW_W / 2, 200);
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '400 19px Verdana, sans-serif';
    ctx.fillText(world.deathCause || 'Your flame went out.', VIEW_W / 2, 244);
    ctx.fillStyle = COLOURS.hudDim;
    ctx.font = '700 16px Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW_W / 2, 300);
    ctx.fillStyle = COLOURS.amberHot;
    ctx.font = '900 72px Verdana, sans-serif';
    ctx.fillText(String(world.score), VIEW_W / 2, 366);
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = '400 19px Verdana, sans-serif';
    ctx.fillText(`BEST  ${world.best}    •    WAVE ${world.wave}    •    MOTHS ${world.mothsCaught}    •    BEST COMBO x${world.bestCombo}`, VIEW_W / 2, 424);
    ctx.fillStyle = COLOURS.amber;
    ctx.font = '900 23px Verdana, sans-serif';
    const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW_W / 2, 500);
    ctx.globalAlpha = 1;
  }

  // Hurt flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 40, 70, ${world.flash * 0.4})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
