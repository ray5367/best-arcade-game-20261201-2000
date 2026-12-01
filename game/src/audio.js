// MOTHKEEPER — all sound is synthesized with WebAudio: oscillators and filtered
// noise, no audio files, no network. Created lazily on the first gesture so the
// browser's autoplay policy never blocks the game, and a tiny step sequencer
// plays a night-time bass line while the game runs.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    musicStep: 0,
    musicTimer: 0,
    started: false,
  };

  audio.ensure = function ensure() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audio.ctx = new Ctor();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.started = true;
  };

  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const len = Math.max(1, Math.floor(audio.ctx.sampleRate * dur));
    const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(t0);
  }

  audio.catchMoth = function catchMoth(combo) {
    const base = 520 + Math.min(combo, 12) * 36;
    tone(base, 0.14, 'sine', 0.28, base * 1.6);
    tone(base * 2, 0.1, 'triangle', 0.12, base * 2.4);
  };

  audio.catchEmber = function catchEmber() {
    tone(660, 0.12, 'triangle', 0.25, 990);
    setTimeout(() => tone(990, 0.18, 'triangle', 0.22, 1320), 70);
  };

  audio.nearMiss = function nearMiss() {
    tone(880, 0.08, 'sine', 0.16, 1200);
  };

  audio.hurt = function hurt() {
    tone(220, 0.35, 'sawtooth', 0.3, 55);
    noiseBurst(0.25, 0.35, 900);
  };

  audio.waveHorn = function waveHorn() {
    tone(196, 0.3, 'triangle', 0.22, 392);
    setTimeout(() => tone(294, 0.3, 'triangle', 0.2, 392), 120);
  };

  audio.gameOver = function gameOver() {
    tone(392, 0.25, 'triangle', 0.25, 330);
    setTimeout(() => tone(330, 0.25, 'triangle', 0.25, 262), 220);
    setTimeout(() => tone(262, 0.55, 'triangle', 0.25, 196), 440);
  };

  audio.startJingle = function startJingle() {
    tone(523, 0.12, 'triangle', 0.22, 523);
    setTimeout(() => tone(659, 0.12, 'triangle', 0.22, 659), 90);
    setTimeout(() => tone(784, 0.2, 'triangle', 0.24, 784), 180);
  };

  // Eight-step night loop: a low bass pulse with a sparse plucked melody.
  const BASS = [110, 0, 130.8, 0, 98, 0, 146.8, 0];
  const PLUCK = [440, 0, 523.25, 659.25, 0, 587.33, 0, 523.25];
  audio.musicTick = function musicTick(dt, playing) {
    if (!audio.ctx || audio.muted || !playing) return;
    audio.musicTimer += dt;
    const stepDur = 0.24;
    while (audio.musicTimer >= stepDur) {
      audio.musicTimer -= stepDur;
      const step = audio.musicStep % 8;
      const bass = BASS[step];
      if (bass) tone(bass, 0.22, 'sine', 0.16, bass);
      const pluck = PLUCK[step];
      if (pluck) tone(pluck, 0.16, 'triangle', 0.07, pluck);
      audio.musicStep += 1;
    }
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
    return audio.muted;
  };

  return audio;
}
