/** Mouth shapes from letters. Used alone with the device voice, and to refine loudness when we have the sound itself (FR-4.2, FR-4.4). */
export interface Mouth { readonly open: number; readonly round: number; readonly wide: number }
export const SHUT: Mouth = { open: 0, round: 0, wide: 0 };
const SHAPES: Readonly<Record<string, readonly [number, number, number]>> = { a: [0.9, 0, 0.2], e: [0.5, 0, 0.7], i: [0.38, 0, 0.9], y: [0.35, 0, 0.7], o: [0.72, 0.9, 0], u: [0.4, 1, 0], w: [0.28, 1, 0], m: [0, 0, 0.1], b: [0, 0, 0.1], p: [0, 0, 0.1], f: [0.12, 0, 0.3], v: [0.12, 0, 0.3], l: [0.4, 0, 0.3], r: [0.32, 0.4, 0], h: [0.45, 0, 0.1], s: [0.16, 0, 0.6], z: [0.16, 0, 0.6], t: [0.22, 0, 0.4], d: [0.24, 0, 0.3], n: [0.2, 0, 0.3], k: [0.3, 0, 0.2], g: [0.3, 0, 0.2] };
export function shapeAt(text: string, at: number): Mouth { const c = text[Math.floor(at)]?.toLowerCase(); const s = c ? SHAPES[c] : undefined; return s ? { open: s[0], round: s[1], wide: s[2] } : SHUT; }
const FPS = 50;
/** The mouth at one moment of a prepared track. */
export function lipsAt(track: Uint8Array, seconds: number): Mouth { const f = seconds * FPS, i = Math.floor(f), n = track.length / 3; if (f <= -1 || i >= n) return SHUT; const k = f - i, v = (j: number, c: number) => (j < 0 || j >= n ? 0 : track[j * 3 + c]! / 255), at = (c: number) => v(i, c) + (v(i + 1, c) - v(i, c)) * k; return { open: at(0), round: at(1), wide: at(2) }; }
/** Opens fast and closes a little slower, like a real mouth. */
export function ease(from: Mouth, to: Mouth, dt: number): Mouth { const k = (a: number, b: number) => a + (b - a) * (1 - Math.exp(-dt / (b > a ? 0.035 : 0.075))); return { open: k(from.open, to.open), round: k(from.round, to.round), wide: k(from.wide, to.wide) }; }
/** Where each word starts, so a character position can light up the right word. */
export const wordStarts = (text: string): number[] => [...text.matchAll(/\S+/g)].map((m) => m.index);
export const wordAt = (starts: readonly number[], char: number): number => { let i = 0; while (i + 1 < starts.length && starts[i + 1]! <= char) i++; return i; };
