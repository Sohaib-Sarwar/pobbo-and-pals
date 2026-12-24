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
