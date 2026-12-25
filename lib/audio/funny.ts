/** Makes a voice higher without making it faster, so every word stays clear (FR-7.1). */
type Sound = Float32Array<ArrayBuffer>;
/** Longer by `factor` at the same pitch: short overlapping pieces, each moved to where it fits the one before best. */
export function stretch(x: Sound, rate: number, factor: number): Sound {
  const size = Math.round(rate * 0.036) & ~1, hop = size / 2, reach = Math.round(rate * 0.011); if (x.length < size * 3) return x; const out = new Float32Array(Math.ceil(x.length * factor) + size), fade = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)), v = (i: number) => (i >= 0 && i < x.length ? x[i]! : 0); let from = 0;
  for (let k = 0; k * hop + size <= out.length; k++) {
    if (k) { const want = from + hop, ideal = Math.round((k * hop) / factor); let best = -Infinity, at = ideal; for (let d = -reach; d <= reach; d += 3) { let same = 0, power = 1e-6; for (let i = 0; i < size; i += 5) { const a = v(ideal + d + i); same += a * v(want + i); power += a * a; } const score = same / Math.sqrt(power); if (score > best) { best = score; at = ideal + d; } } from = at; }
    for (let i = 0; i < size; i++) out[k * hop + i] = out[k * hop + i]! + v(from + i) * (k || i > hop ? fade[i]! : 1);
  }
  return out.subarray(0, Math.floor(x.length * factor));
}
/** Keeps only the talking, and brings a quiet voice up to a clear level. */
export function tidy(x: Sound, rate: number, startsAt: number): Sound {
  const step = Math.round(rate * 0.02), loud: number[] = []; for (let i = 0; i + step <= x.length; i += step) { let s = 0; for (let j = i; j < i + step; j++) s += x[j]! ** 2; loud.push(Math.sqrt(s / step)); }
  const top = [...loud].sort((a, b) => b - a)[Math.floor(loud.length * 0.05)] ?? 0; if (!top) return x; const gate = top * 0.12, near = Math.max(0, Math.floor((startsAt - 0.5) / 0.02)); let a = loud.findIndex((l, i) => i >= near && l > gate), b = loud.findLastIndex((l) => l > gate); a = Math.max(0, a - 6); b = Math.min(loud.length, b + 9);
  const y = x.slice(a * step, b * step), peak = y.reduce((m, s) => Math.max(m, Math.abs(s)), 0), gain = Math.min(8, 0.85 / Math.max(peak, 0.01)), edge = Math.min(400, y.length >> 1); for (let i = 0; i < y.length; i++) y[i]! *= gain * Math.min(1, i / edge, (y.length - 1 - i) / edge); return y;
}
