// MOTHKEEPER — tuning constants. One place for every number the game balances on,
// so a wave's difficulty, the scoring and the look can each be retuned without
// touching the simulation or the renderer.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HUD_H = 84;

export const PLAYER_SPEED = 560;
export const PLAYER_RADIUS = 26;
export const LANTERN_RADIUS = 150;

export const START_LIVES = 3;
export const WAVE_SECONDS = 26;
export const INVULN_SECONDS = 2.0;

export const SCORE = {
  moth: 50,
  ember: 150,
  nearMiss: 25,
  waveBonus: 200,
  comboStep: 10,
};

export const COLOURS = {
  nightTop: '#0b1030',
  nightMid: '#171238',
  nightLow: '#241640',
  ground: '#1c0f33',
  amber: '#ffc857',
  amberHot: '#ffe9a8',
  flame: '#ff9f1c',
  moth: '#7df9ff',
  mothGold: '#ffd94d',
  bat: '#b388ff',
  batEye: '#ff4d6d',
  ember: '#ffb703',
  danger: '#ff4d6d',
  ink: '#0a0618',
  panel: 'rgba(10, 6, 24, 0.72)',
  hudText: '#fff7e0',
  hudDim: '#c9b8ff',
};

// Spawn pacing per wave: moths arrive faster, bats arrive faster and fly faster,
// and from wave 3 the zigzag bats join, from wave 5 the diving bats join.
export function waveTuning(wave) {
  return {
    mothEvery: Math.max(0.42, 1.05 - wave * 0.09),
    batEvery: Math.max(0.9, 2.6 - wave * 0.28),
    batSpeed: 170 + wave * 26,
    mothSpeed: 55 + wave * 9,
    zigzagFrom: 3,
    diverFrom: 5,
    emberEvery: 9,
  };
}
