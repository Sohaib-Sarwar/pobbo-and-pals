// Each pal is data (FR-20.2). Units: about 2.6 high, standing on y = 0. Art and surfaces come from pals/pals.json (scripts/cut-pals.py).
import type { PalId } from '../types';
import type { Face } from './expressions';

type Rgb = readonly [number, number, number]; type Spot = { readonly a: number; readonly b: number; readonly f?: number } | { readonly x: number; readonly y: number; readonly fold?: number };
export interface PalDef {
  readonly name: string; readonly accent: string; readonly colours?: boolean; readonly dangle?: boolean; readonly neck: number; readonly neckBand: number; readonly muzzle: { y: number; r: number; amt: number }; readonly temper?: Partial<Face>;
  readonly eyes: { cx: number; x: number; y: number; rx: number; ry: number; iris: readonly [string, string, string]; drowsy?: number }; readonly brow: { x: number; y: number; w: number; t: number; tone: Rgb };
  readonly nose: { dots?: boolean; y: number; rx: number; ry: number; color: string }; readonly mouth: { y: number; w: number; line: string }; readonly cheeks: { x: number; y: number; rx: number; ry: number; color: string };
  readonly earAt: readonly [number, number]; readonly trim?: readonly [number, number, number, number]; readonly elbow?: Partial<Elbow>; readonly hands?: Readonly<Record<string, Spot>>;
}
export interface Elbow { readonly at: number; readonly band: number; readonly r: number; readonly slide: number; readonly inset: number }
export type HandSpot = Spot;
export const PALS: Readonly<Record<PalId, PalDef>> = {
  pobbo: {
    name: 'Pobbo', accent: '#c9781a', neck: 1.3, neckBand: 0.45, muzzle: { y: 1.72, r: 0.36, amt: 0.17 },
    eyes: { cx: -0.012, x: 0.345, y: 1.9, rx: 0.168, ry: 0.178, iris: ['#2a1109', '#5f2e14', '#b8743a'] }, brow: { x: 0.375, y: 2.165, w: 0.078, t: 0.027, tone: [0.64, 0.45, 0.34] },
    nose: { y: 1.795, rx: 0.088, ry: 0.06, color: '#c08069' }, mouth: { y: 1.6, w: 0.17, line: '#6d3520' }, cheeks: { x: 0.5, y: 1.62, rx: 0.135, ry: 0.105, color: '#f08a6c' }, earAt: [0.86, 2.12], trim: [0.825, 0.785, 1.2, 1.62],
  },
  ziggy: {
    name: 'Ziggy', accent: '#3f7d4c', colours: true, neck: 1.14, neckBand: 0.1, muzzle: { y: 1.5, r: 0.5, amt: 0.14 }, temper: { browSkew: 0.4, gx: 0.2, skew: 0.12, open: 0.25 },
    eyes: { cx: 0.005, x: 0.405, y: 1.755, rx: 0.128, ry: 0.142, iris: ['#1d1d0b', '#6b5a1c', '#c9a545'] }, brow: { x: 0.355, y: 1.962, w: 0.074, t: 0.024, tone: [0.56, 0.66, 0.52] },
    nose: { dots: true, y: 1.585, rx: 0.062, ry: 0.016, color: '#000000' }, mouth: { y: 1.435, w: 0.27, line: '#33502d' }, cheeks: { x: 0.445, y: 1.5, rx: 0.1, ry: 0.075, color: '#ee8f78' }, earAt: [0.66, 1.62], elbow: { band: 0.2, r: 0.085, slide: 0.03, inset: 0.05 }, hands: { up: { a: 98, b: 46 }, out: { a: 62, b: 62 }, shrug: { a: 40, b: 58 }, talk: { a: 24, b: 72 } },
  },
  snoozle: {
    name: 'Snoozle', accent: '#4f658c', dangle: true, neck: 1.2, neckBand: 0.12, muzzle: { y: 1.6, r: 0.32, amt: 0.15 }, temper: { smile: 0.75, open: 0.05, ear: -0.1, tilt: 0.04 },
    eyes: { cx: 0, x: 0.315, y: 1.745, rx: 0.146, ry: 0.156, iris: ['#121726', '#2b3a5c', '#7088b4'], drowsy: 20 }, brow: { x: 0.335, y: 1.965, w: 0.072, t: 0.024, tone: [0.55, 0.57, 0.66] },
    nose: { y: 1.665, rx: 0.08, ry: 0.055, color: '#5c6689' }, mouth: { y: 1.49, w: 0.145, line: '#2f3a5c' }, cheeks: { x: 0.465, y: 1.52, rx: 0.12, ry: 0.09, color: '#e795a6' }, earAt: [0.8, 1.86], elbow: { r: 0.18, slide: 0.07 },
  },
};
