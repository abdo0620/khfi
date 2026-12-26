// Original music for the video, made only of numbers: plucked strings in the hijaz mode, a hand drum and a soft drone. 100 beats a minute.
import fs from 'fs';
const R = 44100, BEAT = .6, LEN = 61.6, N = Math.round(R * LEN), L = new Float32Array(N), Q = new Float32Array(N);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
const put = (buf, t, gain, pan) => { const o = Math.round(t * R); for (let i = 0; i < buf.length && o + i < N; i++) { L[o + i] += buf[i] * gain * Math.cos((pan + 1) * Math.PI / 4); Q[o + i] += buf[i] * gain * Math.sin((pan + 1) * Math.PI / 4); } };
const hz = n => 440 * 2 ** ((n - 69) / 12);
const pluck = (f, s, soft = .5) => { // a string: noise going round a short loop that keeps losing its high tones
  const n = Math.round(R * s), p = Math.round(R / f), loop = new Float32Array(p), out = new Float32Array(n); let y = 0;
  for (let i = 0; i < p; i++) { y += (rnd() - y) * (1 - soft * .8); loop[i] = y; }
  const keep = .5 ** (1 / (f * .55));
  for (let i = 0; i < n; i++) { const a = loop[i % p], b = loop[(i + 1) % p]; out[i] = a * Math.min(1, (n - i) / 2000); loop[i % p] = (a + b) * .5 * keep; }
  return out;
};
const doum = () => Float32Array.from({ length: R * .4 }, (_, i) => { const t = i / R; return Math.sin(2 * Math.PI * (72 * t + 5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11) * Math.min(1, i / 60); });
const tek = (d = 60) => { let a = 0; return Float32Array.from({ length: R * .12 }, (_, i) => { const x = rnd(), h = x - a; a += h * .35; return (h * .6 + Math.sin(2 * Math.PI * 410 * i / R) * .35) * Math.exp(-i / R * d); }); };
// Drone: the root and the fifth, breathing slowly
for (let i = 0; i < N; i++) { const t = i / R, e = Math.min(1, t / 3) * Math.min(1, (LEN - t) / 3) * .035; for (const [f, k, p] of [[73.42, 1, 0], [110, .7, 1], [146.83, .5, 2], [220.4, .16, 3]]) { const v = Math.sin(2 * Math.PI * f * t + p) * k * e * (1 + .3 * Math.sin(t * .8 + p)); L[i] += v; Q[i] += v * (1 - .2 * Math.sin(t * .3 + p)); } }
// Melody in D hijaz: D Eb F# G A Bb C. Each line is four beats of eighths; 0 is a rest.
const A = [62, 0, 66, 67, 69, 0, 67, 66], B = [67, 66, 63, 0, 62, 0, 63, 66], C = [69, 70, 69, 67, 66, 0, 67, 69], D = [74, 0, 72, 70, 69, 67, 66, 63], E = [62, 0, 0, 69, 0, 0, 67, 0], F = [66, 0, 67, 0, 63, 0, 62, 0];
const song = [E, F, E, A, A, B, A, B, C, D, C, B, A, C, B, A, C, D, B, C, D, A, B, C, F], bass = [38, 38, 38, 38, 38, 39, 38, 39, 43, 38, 43, 39, 38, 43, 39, 38, 43, 38, 39, 43, 38, 38, 39, 43, 38];
song.forEach((line, bar) => {
  const t0 = bar * 4 * BEAT, full = bar >= 3 && bar < 24;
  line.forEach((n, k) => { if (n) { put(pluck(hz(n), 1.5), t0 + k * BEAT / 2 + rnd() * .006, k % 4 ? .24 : .32, k % 2 ? .28 : -.22); if (full && k % 4 === 0) put(pluck(hz(n + 12), 1, .7), t0 + k * BEAT / 2 + .012, .07, .5); } });
  if (bar > 1) for (const [k, up] of [[0, 0], [3, 0], [4, 7], [6, 0]]) put(pluck(hz(bass[bar] + up), 1.3, .95), t0 + k * BEAT / 2, k ? .3 : .42, 0);
  if (full) { for (const k of [0, 4]) put(doum(), t0 + k * BEAT / 2, .4, 0); for (const k of [1, 3, 6]) put(tek(), t0 + k * BEAT / 2, .16, .2); for (let k = 0; k < 16; k++) if (bar > 7) put(tek(130), t0 + k * BEAT / 4, k % 2 ? .035 : .055, -.35); }
});
for (const [k, n] of [62, 66, 69, 74].entries()) put(pluck(hz(n), 3.2), 59.4 - .6 + k * .07, .3, k * .2 - .3);
// A small courtyard: a few echoes that feed each other
for (const [ch, other, ds] of [[L, Q, [1687, 2143, 2791, 3391]], [Q, L, [1753, 2251, 2683, 3517]]]) { const wet = new Float32Array(N); for (const d of ds) { const b = new Float32Array(N); for (let i = d; i < N; i++) { b[i] = ch[i - d] + b[i - d] * .74; wet[i] += b[i] * .05; } } for (let i = 0; i < N; i++) ch[i] += wet[i]; }
let top = 0; for (let i = 0; i < N; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(Q[i]));
const w = Buffer.alloc(44 + N * 4); w.write('RIFF', 0); w.writeUInt32LE(36 + N * 4, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(2, 22); w.writeUInt32LE(R, 24); w.writeUInt32LE(R * 4, 28); w.writeUInt16LE(4, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { const out = Math.min(1, (LEN - i / R) / 1.5); w.writeInt16LE(Math.tanh(L[i] / top * 1.5) * 29000 * out, 44 + i * 4); w.writeInt16LE(Math.tanh(Q[i] / top * 1.5) * 29000 * out, 46 + i * 4); }
fs.mkdirSync(new URL('public/', import.meta.url), { recursive: true }); fs.writeFileSync(new URL('public/music.wav', import.meta.url), w); console.log('music', LEN, 's, peak before levelling', top.toFixed(2));
