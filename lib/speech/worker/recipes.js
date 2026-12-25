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
/** How far before its first vowel a word can start, in ms, by its first sound: a pop, a breath, a hiss, a hum, or a vowel. */
const LEAD = [[/^[pbtdkɡg]/, 130], [/^[hfvθð]/, 150], [/^[szʃʒ]/, 230], [/^[mnlɹwj]/, 95], [/^/, 18]];
/** Where the first word really starts. At slow speeds Kokoro first hums and clicks for up to a quarter of a second. At normal speed it does not, so there this step is skipped. That noise has no overtones, a spoken vowel does. So we find the first vowel, then step back as far as the word's first sound needs. Returns a position in samples. */
export function firstWord(x, rate = RATE, ipa = '', slow = true) {
  const hop = Math.round(rate * 0.004), size = hop * 5, low = Math.round(rate / 420), high = Math.round(rate / (slow ? 126 : 85)), n = Math.min(Math.floor((x.length - size - high) / hop), 150); if (n < 30) return 0;
  const len = n * hop + size + high, mid = new Float32Array(len); { const a = Math.exp((-2 * Math.PI * 450) / rate), b = 1 - Math.exp((-2 * Math.PI * 3200) / rate); let l1 = 0, l2 = 0, u = 0, v = 0, w = 0, z = 0; for (let i = 0; i < len; i++) { u = a * (u + x[i] - w); w = x[i]; v = a * (v + u - z); z = u; l1 += b * (v - l1); l2 += b * (l1 - l2); mid[i] = l2; } } // keeps 450 to 3200 Hz: the overtones
  const level = (y) => { const out = []; for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < i * hop + size; j++) s += y[j] * y[j]; out.push(10 * Math.log10(s / size + 1e-12)); } const top = [...out].sort((p, q) => p - q)[Math.floor(n * 0.9)]; return out.map((v) => v - top); }, over = level(mid), all = level(x);
  const tone = (i) => { const a = i * hop; let e = 0, best = 0; for (let j = a; j < a + size; j++) e += mid[j] * mid[j]; for (let l = low; l <= high; l++) { let c = 0, f = 0; for (let j = a; j < a + size; j++) { c += mid[j] * mid[j + l]; f += mid[j + l] * mid[j + l]; } best = Math.max(best, c / Math.sqrt(e * f + 1e-12)); } return best; };
  const word = ipa.replace(/^[^a-zæɐɑɒɔəɚɛɜɡɪɹʃʊʌʒθðŋɾʔ]+/i, ''), pop = /^[pbtdkɡg]/.test(word), hum = /^[mnlɹwj]/.test(word);
  if (/^[szʃʒ]/.test(word)) { const sharp = (i) => { let h = 0, m = 0; for (let j = i * hop; j < i * hop + size; j++) { const d = x[j + 1] - x[j]; h += d * d; m += mid[j] * mid[j]; } return h > 3 * m; }; for (let i = 0, run = 0; i < 110; i++) { run = sharp(i) && all[i] > -26 ? run + 1 : 0; if (run === 9) return Math.max(0, i - 11) * hop; } } // a hiss is sharp from its first moment
  // A vowel has pitch in its overtones, or follows a short silence. In slow speech there is always that silence before a pop.
  let vowel = -1; for (let i = 2, run = 0, sung = 0, gap = -99; i < n; i++) { if (Math.max(over[i], over[i - 1]) < (pop ? -27 : -20) && (i > 8 || !pop)) gap = i; if (over[i] < -9) { run = sung = 0; continue; } if (!run) vowel = i; run++; if (i % 2 === 0 && tone(i) > 0.72 && ++sung === 1 && vowel - gap >= 34) vowel = i; if (run >= 12 && (vowel - gap < (pop ? 34 : 16) || (sung >= 5 && !(pop && slow)))) break; if (i === n - 1) vowel = -1; }
  if (vowel < 0) return 0; const lead = LEAD.find(([first]) => first.test(word))[1] / 4; let start = vowel; while (start > 0 && vowel - start < lead && (pop ? over[start - 1] > -29 : all[start - 1] > -23) && (!hum || tone(start - 1) > 0.6)) start--;
  return start * hop;
}
/** Cleans one spoken line: no clicks before the first word, no tail of hiss after the last. A real sound lasts, so we keep only what lasts, fade its edges softly, and cut the silence around it. */
export function trim(x, before = 0.02, after = 0.05, rate = RATE, ipa = '', slow = true) {
  const hop = Math.round(rate * 0.0015), n = Math.floor(x.length / hop); if (n < 40) return x.slice(); const env = new Float32Array(n), ms = (v) => Math.round((v * rate) / 1000 / hop);
  for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let j = Math.max(0, (i - 0.5) * hop | 0); j < Math.min(x.length, (i + 1.5) * hop); j++) { s += x[j] * x[j]; m++; } env[i] = Math.sqrt(s / m); }
  const loud = Float32Array.from(env).sort()[Math.floor(n * 0.9)], floor = Math.max(loud * 0.018, 0.0012), parts = []; // -35 dB under the voice is where the hiss begins
  for (let i = 0; i < n; ) { if (env[i] < floor) { i++; continue; } let z = i; while (z < n && env[z] >= floor) z++; const last = parts.at(-1); if (last && i - last[1] < ms(6)) last[1] = z; else parts.push([i, z]); i = z; }
  const lasts = (p) => p[1] - p[0] >= ms(28), kept = parts.filter((p, i) => { if (lasts(p)) return true; const said = parts.slice(0, i).findLast(lasts); return said !== undefined && p[0] - said[1] < ms(110); }); // a short sound right after a word is its last letter, as in "up"
  if (!kept.some(lasts)) return x.slice(); const cut = slow ? Math.floor(firstWord(x.subarray(kept[0][0] * hop), rate, ipa) / hop) : 0, breath = /^[^a-zɡθð]*[hfvθð]/.test(ipa), swell = slow && (breath || (cut < ms(40) && !/^[^a-zɡ]*[pbtdkɡg]/.test(ipa))) ? Math.round(rate * (breath ? 0.045 : 0.06)) : 0; kept[0][0] += cut; // a breath, or no clear start: the line swells in softly
  while (kept.length > 1 && kept[0][0] >= kept[0][1]) { kept[1][0] = Math.max(kept[0][0], kept[1][0]); kept.shift(); } const y = new Float32Array(x.length), up = Math.round(rate * 0.006), down = Math.round(rate * 0.045);
  const gain = new Float32Array(x.length); for (const [a, b] of kept) { const s = a * hop, e = Math.min(x.length, b * hop); for (let i = Math.max(0, s - up); i < Math.min(x.length, e + down); i++) { const g = i < s ? 0.5 - 0.5 * Math.cos((Math.PI * (i - s + up)) / up) : i < e ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (i - e)) / down); if (g > gain[i]) gain[i] = g; } }
  for (let i = 0; i < x.length; i++) y[i] = x[i] * gain[i];
  for (let i = 0, s = kept[0][0] * hop; i < swell; i++) y[s + i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / swell);
  return y.slice(Math.max(0, kept[0][0] * hop - Math.round(before * rate)), Math.min(x.length, kept.at(-1)[1] * hop + Math.round(after * rate)));
}
/** Kokoro spells "Mmm" as "em em em" and "Shh" as "ess aitch aitch". These are the real sounds. */
export const noises = (ipa) => ipa.replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+həm/g, 'ˈʌmhˈʌm').replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+/g, 'ˈʌmː').replace(/hˈəm/g, 'hˈʌmː').replace(/ˈɔːwə/g, 'ˈɔː').replace(/[ˈˌ]ɛs(?:[ˈˌ]eɪtʃ)+/g, 'ʃːː').replace(/[ˈˌ]?zˌ?iː(?:[ˈˌ]?z[ˈˌ]?iː)+/g, 'zːː').replace(/bˌiːˌɑːɹ(?:ɹˈɑːɹ)+/g, 'bɹˈɜː');
/** Hooks our own blend and sounds into Kokoro. */
export function withBlends(tts, voices) { const run = tts.model, letters = tts.tokenizer; let blend = null, ipa = ''; tts.tokenizer = (p, o) => letters((ipa = noises(p)), o); tts.model = (x) => { if (blend) x.style.data.set(mix(blend, voices, Math.min(Math.max(x.input_ids.dims.at(-1) - 2, 0), 509))); return run(x); }; return async (recipe, text, emotion) => { const { speed, rate } = plan(recipe, emotion); blend = recipe.blend; const a = await tts.generate(text, { voice: Object.keys(recipe.blend)[0], speed }); return { samples: trim(a.audio, 0.02, 0.05, RATE, ipa, speed < 0.9), rate, ipa }; }; }
