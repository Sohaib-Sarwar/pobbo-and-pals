import { ease, SHUT, type Mouth } from '../speech/mouth';

/** Loudness opens the mouth; bright sounds make it wide and dark sounds make it round (FR-4.1, FR-4.2). `hint` adds the letter being said, when we know it. */
export function mouthFromSound(node: AnalyserNode): (dt: number, hint?: Mouth) => Mouth {
  node.fftSize = 1024; node.smoothingTimeConstant = 0.25; const wave = new Float32Array(node.fftSize), bins = new Uint8Array(node.frequencyBinCount), hz = node.context.sampleRate / node.fftSize; let now = SHUT;
  return (dt, hint) => {
    node.getFloatTimeDomainData(wave); let sum = 0; for (const v of wave) sum += v * v; const loud = Math.min(1, Math.max(0, (Math.sqrt(sum / wave.length) - 0.012) * 6.5)); if (loud <= 0) return (now = ease(now, SHUT, dt));
    node.getByteFrequencyData(bins); let e = 0, m = 0; for (let i = 2; i * hz < 5000; i++) { const p = bins[i]! ** 2; e += p; m += p * i * hz; } const bright = e ? m / e : 900, wide = Math.min(1, Math.max(0, (bright - 1100) / 1300)), round = Math.min(1, Math.max(0, (900 - bright) / 550));
    return (now = ease(now, hint ? { open: Math.min(1, loud * (0.45 + 0.75 * hint.open)), round: 0.35 * round + 0.65 * hint.round, wide: 0.35 * wide + 0.65 * hint.wide } : { open: loud, round, wide }, dt));
  };
}
/** The same shapes for a whole sound at once, so the lips can be on time instead of a moment late. Three bytes, fifty times a second. */
export function trackFromSound(x: Float32Array, rate: number): Uint8Array {
  const hop = rate / 50, n = Math.ceil(x.length / hop), loud = new Float32Array(n), bright = new Float32Array(n); for (let f = 0; f < n; f++) { let e = 0, flips = 0; const a = Math.max(0, Math.floor((f - 0.4) * hop)), b = Math.min(x.length - 1, Math.floor((f + 1.4) * hop)); for (let i = a; i < b; i++) { e += x[i]! ** 2; if (x[i]! * x[i + 1]! < 0) flips++; } loud[f] = Math.sqrt(e / Math.max(1, b - a)); bright[f] = (flips * rate) / 2 / Math.max(1, b - a); }
  const top = [...loud].sort((p, q) => q - p)[Math.floor(n * 0.08)] || 1, out = new Uint8Array(n * 3), byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255); for (let f = 0; f < n; f++) { const l = loud[f]! / top, hiss = Math.min(1, Math.max(0, (bright[f]! - 2600) / 1800)); out[f * 3] = byte((l < 0.1 ? 0 : l ** 0.75) * (1 - 0.75 * hiss)); out[f * 3 + 1] = byte(l > 0.1 ? (700 - bright[f]!) / 450 : 0); out[f * 3 + 2] = byte(l > 0.1 ? (bright[f]! - 1100) / 1500 : 0); } return out;
}
