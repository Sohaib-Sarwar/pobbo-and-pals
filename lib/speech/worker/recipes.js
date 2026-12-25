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
/** Cuts the silence the model adds before and after, leaving a short natural breath. */
export function trim(x, before = 0.03, after = 0.09, rate = RATE) { const win = 240, loud = (i) => { let s = 0; for (let j = i; j < i + win && j < x.length; j++) s += x[j] * x[j]; return Math.sqrt(s / win) > 0.006; }; let a = 0, b = x.length; while (a < b - win && !loud(a)) a += win; while (b > a + win && !loud(b - win)) b -= win; const y = x.slice(Math.max(0, a - before * rate), Math.min(x.length, b + after * rate)), f = Math.min(96, y.length >> 1); for (let i = 0; i < f; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f; } return y; }
/** Kokoro spells "Mmm" as "em em em" and "Shh" as "ess aitch aitch". These are the real sounds. */
export const noises = (ipa) => ipa.replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+həm/g, 'ˈʌmhˈʌm').replace(/[ˈˌ]?ɛm(?:[ˈˌ]ɛm)+/g, 'ˈʌmː').replace(/hˈəm/g, 'hˈʌmː').replace(/ˈɔːwə/g, 'ˈɔː').replace(/[ˈˌ]ɛs(?:[ˈˌ]eɪtʃ)+/g, 'ʃːː').replace(/[ˈˌ]?zˌ?iː(?:[ˈˌ]?z[ˈˌ]?iː)+/g, 'zːː').replace(/bˌiːˌɑːɹ(?:ɹˈɑːɹ)+/g, 'bɹˈɜː');
/** Hooks our own blend and sounds into Kokoro. */
export function withBlends(tts, voices) { const run = tts.model, letters = tts.tokenizer; let blend = null, ipa = ''; tts.tokenizer = (p, o) => letters((ipa = noises(p)), o); tts.model = (x) => { if (blend) x.style.data.set(mix(blend, voices, Math.min(Math.max(x.input_ids.dims.at(-1) - 2, 0), 509))); return run(x); }; return async (recipe, text, emotion) => { const { speed, rate } = plan(recipe, emotion); blend = recipe.blend; const a = await tts.generate(text, { voice: Object.keys(recipe.blend)[0], speed }); return { samples: trim(a.audio), rate, ipa }; }; }
