// Every sound is made on the spot by Web Audio oscillators and noise, as a sound chip would:
// no recordings. The music is a loop of four bars in A minor, written for this game.
let ctx = null, out = null, musicGain = null, noise = null, on = true, music = null;

export function startSound() {
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(out);
  const n = ctx.sampleRate;
  noise = ctx.createBuffer(1, n, n);
  const d = noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
}
export function setSound(yes) { on = yes; if (out) out.gain.setTargetAtTime(yes ? 0.5 : 0, ctx.currentTime, 0.02); }
export const soundOn = () => on;

function tone({ type = "square", from, to = from, time = 0.1, gain = 0.2, at = 0, dest = out, attack = 0.002 }) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + time);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + time + 0.02);
}
function hiss({ time = 0.3, gain = 0.3, from = 3000, to = 200, at = 0, dest = out, q = 0.7 }) {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; f.type = "lowpass"; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + time);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + time + 0.02);
}

let lastFire = 0;
export function sfx(what, o = {}) {
  if (!ctx || !on) return;
  const now = ctx.currentTime;
  switch (what) {
    case "fire": if (now - lastFire < 0.05) return; lastFire = now; tone({ from: 1400, to: 380, time: 0.07, gain: 0.07 }); break;
    case "enemy-fire": tone({ type: "triangle", from: 520, to: 260, time: 0.12, gain: 0.08 }); break;
    case "boss-fire": tone({ type: "sawtooth", from: 220, to: 110, time: 0.25, gain: 0.1 }); hiss({ time: 0.2, gain: 0.08, from: 1500, to: 300 }); break;
    case "ding": tone({ type: "square", from: 2200, to: 1800, time: 0.03, gain: 0.04 }); break;
    case "bubble": tone({ type: "sine", from: 900, to: 1400, time: 0.06, gain: 0.05 }); break;
    case "boom": hiss({ time: o.big ? 1.1 : 0.45, gain: o.big ? 0.5 : 0.28, from: o.big ? 2500 : 4000, to: 60 }); tone({ type: "triangle", from: o.big ? 120 : 200, to: 40, time: o.big ? 0.9 : 0.3, gain: 0.25 }); break;
    case "hurt": hiss({ time: 0.25, gain: 0.35, from: 6000, to: 400, q: 4 }); tone({ type: "sawtooth", from: 160, to: 60, time: 0.2, gain: 0.15 }); break;
    case "merged": [523, 659, 784].forEach((f, i) => tone({ from: f, time: 0.09, gain: 0.07, at: i * 0.05 })); break;
    case "picked": [784, 988, 1175, 1568].forEach((f, i) => tone({ type: "triangle", from: f, time: 0.1, gain: 0.08, at: i * 0.04 })); break;
    case "broken": tone({ type: "sawtooth", from: 330, to: 300, time: 0.25, gain: 0.08 }); tone({ type: "sawtooth", from: 311, to: 280, time: 0.25, gain: 0.08 }); break;
    case "reverted": [784, 659, 523, 392].forEach((f, i) => tone({ from: f, time: 0.08, gain: 0.07, at: i * 0.045 })); break;
    case "star": [1047, 1319, 1568, 2093].forEach((f, i) => tone({ type: "triangle", from: f, time: 0.14, gain: 0.08, at: i * 0.06 })); break;
    case "gate": [392, 494, 587, 784].forEach((f) => tone({ type: "triangle", from: f, time: 0.7, gain: 0.06, attack: 0.03 })); break;
    case "boss": [110, 104, 98].forEach((f, i) => tone({ type: "sawtooth", from: f, time: 0.9, gain: 0.12, at: i * 0.5, attack: 0.05 })); break;
    case "shield-down": hiss({ time: 1.6, gain: 0.4, from: 8000, to: 100 }); [880, 660, 440, 220].forEach((f, i) => tone({ type: "sine", from: f, to: f / 2, time: 0.5, gain: 0.12, at: i * 0.12 })); break;
    case "shield-up": tone({ type: "sine", from: 220, to: 880, time: 0.6, gain: 0.1 }); break;
    case "dead": tone({ type: "sawtooth", from: 400, to: 40, time: 1.6, gain: 0.18 }); break;
    case "won": [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ from: f, time: 0.22, gain: 0.08, at: i * 0.13 })); break;
    case "edit": tone({ type: "triangle", from: 660, to: 990, time: 0.08, gain: 0.05 }); break;
    case "bad-edit": tone({ type: "square", from: 140, time: 0.15, gain: 0.06 }); break;
  }
}

/* ---- the music: bass, an arpeggio, a lead and drums, scheduled a little ahead */
const A = 440, note = (n) => A * 2 ** ((n - 69) / 12);
// Am, F, C, G, then Am, F, G, E: the roots, and the chord each bar arpeggiates.
const BARS = [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [40, [56, 59, 64]]];
const LEAD = [76, null, 74, 76, 79, null, 76, null, 77, null, 76, 74, 72, null, 74, null, 72, null, 71, 72, 74, null, 76, null, 74, null, 72, 71, 69, null, null, null];
export function startMusic({ boss = false } = {}) {
  if (!ctx) return;
  stopMusic();
  const bpm = boss ? 150 : 132, step = 60 / bpm / 4;
  let i = 0, next = ctx.currentTime + 0.1;
  const tick = () => {
    while (next < ctx.currentTime + 0.25) {
      const bar = BARS[Math.floor(i / 16) % BARS.length], s = i % 16, at = next - ctx.currentTime;
      if (s % 2 === 0) tone({ type: "triangle", from: note(bar[0] + (s % 8 === 6 ? 12 : 0)), time: step * 1.8, gain: 0.32, at, dest: musicGain });
      tone({ type: "square", from: note(bar[1][s % 3] + (boss ? 0 : 12)), time: step * 0.8, gain: 0.05, at, dest: musicGain });
      const lead = LEAD[(Math.floor(i / 2)) % LEAD.length];
      if (i % 2 === 0 && lead && Math.floor(i / 128) % 2 === 1) tone({ type: "square", from: note(lead - (boss ? 12 : 0)), time: step * 1.9, gain: 0.07, at, dest: musicGain });
      if (s % 4 === 0) { tone({ type: "sine", from: 150, to: 45, time: 0.12, gain: 0.5, at, dest: musicGain }); }
      if (s % 8 === 4) hiss({ time: 0.12, gain: 0.25, from: 5000, to: 1500, at, dest: musicGain });
      if (s % 2 === 1) hiss({ time: 0.03, gain: 0.07, from: 9000, to: 7000, at, dest: musicGain, q: 3 });
      i++; next += step;
    }
  };
  tick();
  music = setInterval(tick, 60);
}
export function stopMusic() { if (music) clearInterval(music); music = null; }
