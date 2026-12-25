// Lip sync from the sounds themselves. The spoken sounds (IPA) are lined up with the finished audio, so each mouth shape lands on the sound that makes it.
// Shared by the live voice (worker.js) and the recorder (scripts/make-mouths.ts).
export const FPS = 50; const HOP = 0.01;
// open, round, wide, usual length in ms, expected loudness, expected hiss
const V = (o, r, w, ms = 95) => [o, r, w, ms, 0.85, 0.08], S = { ɑ: V(1, 0, 0.1, 115), a: V(0.95, 0, 0.2, 105), ɐ: V(0.65, 0, 0.1, 70), æ: V(0.85, 0, 0.5, 115), ʌ: V(0.65, 0, 0.1, 80), ə: V(0.4, 0.05, 0.1, 50), ɚ: V(0.42, 0.4, 0, 80), ɜ: V(0.45, 0.45, 0, 100), ɛ: V(0.6, 0, 0.5, 85), e: V(0.5, 0, 0.75, 80), ɪ: V(0.38, 0, 0.6, 60), ᵻ: V(0.34, 0, 0.5, 50), i: V(0.3, 0, 1, 90), ɔ: V(0.8, 0.7, 0, 110), ɒ: V(0.85, 0.5, 0, 100), o: V(0.6, 0.95, 0, 85), ʊ: V(0.36, 0.85, 0, 60), u: V(0.28, 1, 0, 95),
  m: [0, 0, 0.1, 75, 0.45, 0.02], b: [0, 0, 0.1, 65, 0.15, 0.05], p: [0, 0, 0.1, 85, 0.05, 0.2], f: [0.08, 0, 0.25, 95, 0.12, 0.7], v: [0.08, 0, 0.25, 60, 0.35, 0.2], w: [0.16, 1, 0, 60, 0.55, 0.02], ɹ: [0.28, 0.5, 0, 60, 0.6, 0.05], l: [0.35, 0, 0.25, 60, 0.6, 0.04], θ: [0.2, 0, 0.2, 85, 0.1, 0.6], ð: [0.22, 0, 0.2, 45, 0.4, 0.1], t: [0.18, 0, 0.3, 70, 0.08, 0.6], d: [0.2, 0, 0.3, 55, 0.25, 0.2], ɾ: [0.25, 0, 0.25, 30, 0.45, 0.1], n: [0.2, 0, 0.25, 65, 0.5, 0.03], ŋ: [0.26, 0, 0.1, 75, 0.45, 0.02], s: [0.1, 0, 0.6, 105, 0.2, 0.95], z: [0.12, 0, 0.55, 75, 0.3, 0.7], ʃ: [0.16, 0.7, 0, 105, 0.25, 0.85], ʒ: [0.18, 0.6, 0, 70, 0.3, 0.6], k: [0.26, 0, 0.1, 80, 0.08, 0.35], ɡ: [0.26, 0, 0.1, 60, 0.25, 0.1], g: [0.26, 0, 0.1, 60, 0.25, 0.1], h: [0.4, 0, 0.1, 55, 0.12, 0.35], j: [0.24, 0, 0.8, 50, 0.55, 0.05], ʔ: [0.2, 0, 0, 30, 0.05, 0.1] };
const PAUSE = { ',': 150, ';': 170, ':': 170, '—': 170, '…': 200, '.': 220, '!': 220, '?': 220 }, LIPS = new Set(['m', 'b', 'p']);

/** Turns the sounds of a sentence into steps, and notes where each word begins. */
export function steps(ipa) {
  const out = [{ s: null, ms: 25 }], words = []; let fresh = true, stress = 1;
  for (const c of ipa) {
    if (c === ' ') { fresh = true; continue; } if (PAUSE[c]) { out.push({ s: null, ms: PAUSE[c] }); fresh = true; continue; } if (c === 'ˈ') { stress = 1.25; continue; } if (c === 'ˌ') { stress = 1.1; continue; } if (c === 'ː') { out.at(-1).ms *= 1.45; continue; }
    const s = S[c]; if (!s) continue; if (fresh) { words.push(out.length); fresh = false; } const vowel = s[4] === 0.85; out.push({ c, s, ms: s[3] * (vowel ? stress : 1) }); if (vowel) stress = 1;
  }
  if (out.at(-1).s) out.push({ s: null, ms: 60 }); else out.at(-1).ms = 60; out.forEach((x, i) => { if (x.c === 'h' && out[i + 1]?.s) x.s = [...out[i + 1].s.slice(0, 3).map((v) => v * 0.8), ...x.s.slice(3)]; }); return { list: out, words };
}
/** Loudness and hiss for every 10 ms of sound. */
export function listen(x, rate) {
  const n = Math.max(1, Math.ceil(x.length / rate / HOP)), loud = new Float32Array(n), hiss = new Float32Array(n), k = Math.exp((-2 * Math.PI * 3200) / rate); let l1 = 0, l2 = 0;
  for (let f = 0; f < n; f++) { const a = Math.floor(f * HOP * rate), b = Math.min(x.length, Math.floor((f + 1) * HOP * rate)); let e = 0, h = 0; for (let i = a; i < b; i++) { const v = x[i]; l1 += (v - l1) * (1 - k); const p = v - l1; l2 += (p - l2) * (1 - k); const q = p - l2; e += v * v; h += q * q; } loud[f] = Math.sqrt(e / Math.max(1, b - a)); hiss[f] = e > 1e-7 * (b - a) ? Math.min(1, (h / e) * 2.2) : 0; }
  const top = [...loud].sort((p, q) => q - p)[Math.floor(n * 0.08)] || 1; for (let f = 0; f < n; f++) loud[f] = Math.min(1.2, loud[f] / top); return { loud, hiss, n };
}
/** Finds the start frame of every step: the best fit between what each sound should look like and what was really said. */
export function align(list, { loud, hiss, n }) {
  const m = list.length, total = list.reduce((a, x) => a + x.ms, 0), scale = (n * 10) / total, INF = 1e9, cost = list.map(({ s }) => { const sum = new Float32Array(n + 1), wantLoud = s ? s[4] : 0, wantHiss = s ? s[5] : 0; for (let f = 0; f < n; f++) { const dl = Math.min(1, loud[f]) ** 0.6 - wantLoud ** 0.6, dh = (hiss[f] - wantHiss) * Math.min(1, loud[f] * 6 + 0.1); sum[f + 1] = sum[f] + dl * dl * 1.6 + dh * dh; } return sum; });
  let best = new Float32Array(n + 1).fill(INF); best[0] = 0; const from = [];
  for (let j = 0; j < m; j++) {
    const next = new Float32Array(n + 1).fill(INF), back = new Int16Array(n + 1).fill(-1), want = Math.max(1, (list[j].ms * scale) / 10), pause = !list[j].s, lo = pause ? 0 : 1, hi = Math.min(n, Math.ceil(want * (pause ? 5 : 3.2)) + 2), c = cost[j], pull = new Float32Array(hi + 1); for (let d = lo; d <= hi; d++) pull[d] = (pause ? 0.12 : 0.9) * Math.log(Math.max(0.4, d) / want) ** 2;
    for (let t = 0; t <= n; t++) for (let d = lo; d <= hi && d <= t; d++) { const p = best[t - d]; if (p >= INF) continue; const v = p + c[t] - c[t - d] + pull[d]; if (v < next[t]) { next[t] = v; back[t] = d; } } best = next; from.push(back);
  }
  if (best[n] >= INF) { let at = 0; return list.map((x) => { const s = at; at += (x.ms * scale) / 10; return s; }); } const starts = new Array(m); let t = n; for (let j = m - 1; j >= 0; j--) { t -= from[j][t]; starts[j] = t; } return starts;
}
/** The mouth for a whole line: three bytes (open, round, wide) fifty times a second, and the second each word starts. */
export function lipSync(samples, rate, ipa) {
  const heard = listen(samples, rate), { list, words } = steps(ipa), starts = align(list, heard), n = heard.n, o = new Float32Array(n), r = new Float32Array(n), w = new Float32Array(n), shut = new Float32Array(n);
  list.forEach(({ s, c }, j) => { const a = Math.round(starts[j]), b = Math.round(starts[j + 1] ?? n); for (let f = a; f < b && f < n; f++) { if (!s) continue; const power = Math.min(1, heard.loud[f]); o[f] = s[0] * (s[4] === 0.85 ? 0.45 + 0.65 * power : 1); r[f] = s[1]; w[f] = s[2]; } if (LIPS.has(c)) { const mid = (a + b) / 2, half = Math.max(2, (b - a) / 2 + 1); for (let f = Math.max(0, Math.floor(mid - half - 2)); f < Math.min(n, mid + half + 2); f++) shut[f] = Math.max(shut[f], Math.min(1, Math.max(0, 1.35 - Math.abs(f + 0.5 - mid) / half))); } });
  const soft = (x, radius) => { const y = new Float32Array(n); for (let f = 0; f < n; f++) { let a = 0, b = 0; for (let d = -radius * 2; d <= radius * 2; d++) { const k = Math.exp(-(d * d) / (2 * radius * radius)); if (f + d >= 0 && f + d < n) { a += x[f + d] * k; b += k; } else b += k; } y[f] = a / b; } return y; }, so = soft(o, 2), sr = soft(r, 4), sw = soft(w, 4), size = Math.ceil(n * HOP * FPS), track = new Uint8Array(size * 3), byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let i = 0; i < size; i++) { const f = Math.min(n - 1, i * 2); track[i * 3] = byte(so[f] * (1 - shut[f])); track[i * 3 + 1] = byte(sr[f]); track[i * 3 + 2] = byte(sw[f]); } return { track, words: words.map((j) => Math.round(starts[j]) * HOP) };
}
