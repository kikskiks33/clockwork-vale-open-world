// Small synthesised sounds — no files, no network. A clunk when a machine
// catches, a bell before the crane sweeps, a soft chime for a gear.

let ac = null;
function ctxAudio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur, type, gain, slideTo) {
  const a = ctxAudio();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur);
}

export const sfx = {
  engage() { tone(120, 0.35, 'triangle', 0.25, 60); setTimeout(() => tone(520, 0.3, 'sine', 0.12, 780), 140); },
  gear() { tone(880, 0.16, 'sine', 0.10, 1320); },
  bell() { tone(1560, 0.5, 'sine', 0.08); tone(2090, 0.4, 'sine', 0.05); },
  thud() { tone(80, 0.3, 'sine', 0.3, 45); },
  board() { tone(340, 0.2, 'triangle', 0.12, 520); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.14), i * 160)); },
};
