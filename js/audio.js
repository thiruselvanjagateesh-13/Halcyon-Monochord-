let audioCtx = null;

function ensureContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function unlockAudio() {
  ensureContext();
}

function playTone(freq, duration = 0.25, type = 'triangle', gainPeak = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playStringTone(ratio) {
  const baseFreq = 220;
  playTone(baseFreq, 0.35, 'triangle', 0.09);
  playTone(baseFreq * ratio, 0.35, 'sine', 0.09);
}

export function playSolvedChime() {
  playTone(440, 0.3, 'sine', 0.10);
  setTimeout(() => playTone(660, 0.4, 'sine', 0.10), 90);
}

export function playWinSound() {
  playTone(523.25, 0.25, 'triangle', 0.12);
  setTimeout(() => playTone(659.25, 0.25, 'triangle', 0.12), 110);
  setTimeout(() => playTone(783.99, 0.45, 'triangle', 0.12), 220);
}

export function playLoseSound() {
  playTone(220, 0.3, 'sawtooth', 0.08);
  setTimeout(() => playTone(164.81, 0.45, 'sawtooth', 0.08), 140);
}
