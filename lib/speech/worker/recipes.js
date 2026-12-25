// How each pal sounds. Shared by the live voice (worker.js) and the recorder (scripts/make-audio.mjs), so both are the same voice.
// blend: Kokoro voices and their share. semitones: raised by playing slightly faster, which also makes the speaker sound smaller. pace: 1 is normal talking speed.
export const RECIPES = {
  pobbo: { blend: { af_heart: 0.7, af_bella: 0.3 }, semitones: 3, pace: 0.76 },
  ziggy: { blend: { am_puck: 0.45, af_bella: 0.55 }, semitones: 4, pace: 0.74 },
  snoozle: { blend: { af_heart: 0.55, af_nicole: 0.45 }, semitones: 1.5, pace: 0.74 },
};
// Feeling changes the voice a little, so it is never flat, and every word stays clear.
export const FEELINGS = { neutral: [1, 0], happy: [1, 0.2], excited: [1.05, 0.8], laughing: [1.03, 0.7], thinking: [0.94, -0.2], surprised: [1, 0.8], sad: [0.92, -0.5], sleepy: [0.86, -0.7], love: [0.95, 0.1] };
export const RATE = 24000;
/** The model speed and the playback rate for one line. */
export function plan({ semitones, pace, most = 4 }, emotion = 'neutral') { const [p, s] = FEELINGS[emotion] ?? FEELINGS.neutral, up = 2 ** (Math.min(most, semitones + s) / 12); return { speed: (pace * p) / up, rate: Math.round(RATE * up) }; }
/** Mixes voices: one 256-number style row per text length. */
export function mix(blend, voices, row) { const out = new Float32Array(256); for (const [name, share] of Object.entries(blend)) { const v = voices[name]; for (let i = 0; i < 256; i++) out[i] += v[row * 256 + i] * share; } return out; }
/** Where the first word really starts. At slow speeds Kokoro begins with a row of clicks ("t-t-t"), up to a quarter of a second long. Between two clicks the high tones drop out; inside a word they do not. Returns a position in samples. */
export function firstWord(x, rate = RATE) {
  const hop = Math.round(rate * 0.002), win = hop * 3, n = Math.min(Math.floor((x.length - win) / hop), 230), hi = [], all = []; for (let i = 0; i < n; i++) { let h = 0, s = 0; for (let j = i * hop; j < i * hop + win; j++) { const d = x[j] - (x[j - 1] ?? 0); h += d * d; s += x[j] * x[j]; } hi.push(10 * Math.log10(h / win + 1e-12)); all.push(10 * Math.log10(s / win + 1e-12)); }
  const top = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length * 0.9)], loud = top(all) - 13, sharp = top(hi) - 7; let start = 0, run = 0;
  for (let i = 1; i < Math.min(n - 1, 150); i++) {
    run = all[i] > loud || hi[i] > sharp ? run + 1 : 0; if (run >= 20) break; // 40 ms of real voice: the word has begun
    const near = (a, b) => Math.max(...hi.slice(Math.max(0, a), b)); if (hi[i] <= hi[i - 1] && hi[i] < hi[i + 1] && Math.min(near(i - 30, i), near(i + 1, i + 31)) - hi[i] >= 8) { start = i; run = 0; }
  }
  return start * hop;
}
/** Cleans one spoken line: no clicks before the first word, no tail of hiss after the last. A real sound lasts, so we keep only what lasts, fade its edges softly, and cut the silence around it. */
export function trim(x, before = 0.02, after = 0.05, rate = RATE) {
  const hop = Math.round(rate * 0.0015), n = Math.floor(x.length / hop); if (n < 40) return x.slice(); const env = new Float32Array(n), ms = (v) => Math.round((v * rate) / 1000 / hop);
  for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, (i - 0.5) * hop | 0); j < Math.min(x.length, (i + 1.5) * hop); j++) { s += x[j] * x[j]; m++; } env[i] = Math.sqrt(s / m); }
  const loud = Float32Array.from(env).sort()[Math.floor(n * 0.9)], floor = Math.max(loud * 0.018, 0.0012), parts = []; // -35 dB under the voice is where the hiss begins
  for (let i = 0; i < n; ) { if (env[i] < floor) { i++; continue; } let z = i; while (z < n && env[z] >= floor) z++; const last = parts.at(-1); if (last && i - last[1] < ms(6)) last[1] = z; else parts.push([i, z]); i = z; }
  const lasts = (p) => p[1] - p[0] >= ms(28), kept = parts.filter((p, i) => { if (lasts(p)) return true; const said = parts.slice(0, i).findLast(lasts); return said !== undefined && p[0] - said[1] < ms(110); }); // a short sound right after a word is its last letter, as in "up"
  if (!kept.some(lasts)) return x.slice(); kept[0][0] += Math.floor(firstWord(x.subarray(kept[0][0] * hop), rate) / hop); while (kept.length > 1 && kept[0][0] >= kept[0][1]) { kept[1][0] = Math.max(kept[0][0], kept[1][0]); kept.shift(); } const y = new Float32Array(x.length), up = Math.round(rate * 0.006), down = Math.round(rate * 0.045);
  const gain = new Float32Array(x.length); for (const [a, b] of kept) { const s = a * hop, e = Math.min(x.length, b * hop); for (let i = Math.max(0, s - up); i < Math.min(x.length, e + down); i++) { const g = i < s ? 0.5 - 0.5 * Math.cos((Math.PI * (i - s + up)) / up) : i < e ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (i - e)) / down); if (g > gain[i]) gain[i] = g; } }
  for (let i = 0; i < x.length; i++) y[i] = x[i] * gain[i];
  return y.slice(Math.max(0, kept[0][0] * hop - Math.round(before * rate)), Math.min(x.length, kept.at(-1)[1] * hop + Math.round(after * rate)));
}
/** Kokoro spells "Mmm" as "em em em" and "Shh" as "ess aitch aitch". These are the real sounds. */
export const noises = (ipa) => ipa.replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+həm/g, 'ˈʌmhˈʌm').replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+/g, 'ˈʌmː').replace(/hˈəm/g, 'hˈʌmː').replace(/ˈɔːwə/g, 'ˈɔː').replace(/[ˈˌ]ɛs(?:[ˈˌ]eɪtʃ)+/g, 'ʃːː').replace(/[ˈˌ]?zˌ?iː(?:[ˈˌ]?z[ˈˌ]?iː)+/g, 'zːː').replace(/bˌiːˌɑːɹ(?:ɹˈɑːɹ)+/g, 'bɹˈɜː');
/** Hooks our own blend and sounds into Kokoro. */
export function withBlends(tts, voices) { const run = tts.model, letters = tts.tokenizer; let blend = null, ipa = ''; tts.tokenizer = (p, o) => letters((ipa = noises(p)), o); tts.model = (x) => { if (blend) x.style.data.set(mix(blend, voices, Math.min(Math.max(x.input_ids.dims.at(-1) - 2, 0), 509))); return run(x); }; return async (recipe, text, emotion) => { const { speed, rate } = plan(recipe, emotion); blend = recipe.blend; const a = await tts.generate(text, { voice: Object.keys(recipe.blend)[0], speed }); return { samples: trim(a.audio), rate, ipa }; }; }
