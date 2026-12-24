/** The pals stand on a turning ring. Pure numbers, shared by the waiting pictures and the live pals. */
import type { PalId } from '../types';

export const RING: readonly PalId[] = ['ziggy', 'pobbo', 'snoozle'];
export interface Spot { readonly x: number; readonly floor: number; readonly scale: number; readonly depth: number }
const wrap = (n: number) => ((n % RING.length) + RING.length) % RING.length;

/** `turn` is the index of the pal in front and may be a fraction while a finger is dragging. */
export function spotOn(index: number, turn: number, stage: { width: number; floor: number; size: number }): Spot {
  const a = ((index - turn) / RING.length) * Math.PI * 2, depth = (1 + Math.cos(a)) / 2, radius = Math.min(stage.width * 0.41, stage.size * 1.2);
  return { x: stage.width / 2 + Math.sin(a) * radius, floor: stage.floor - (1 - depth) * stage.size * 0.13, scale: 0.72 + 0.28 * depth, depth };
}
export const frontOf = (turn: number): PalId => RING[wrap(Math.round(turn))]!;
/** The nearest whole turn that brings this pal to the front, so the ring always takes the short way. */
export function turnTo(id: PalId, turn: number): number { const here = Math.round(turn); let d = wrap(RING.indexOf(id) - here); if (d > RING.length / 2) d -= RING.length; return here + d; }
/** Where the ring settles after a swipe: one pal at most, and a quick flick counts even when it is short. */
export function settle(from: number, turn: number, speed: number): number { return Math.min(from + 1, Math.max(from - 1, Math.round(turn + speed * 0.2))); }

/** One step of a slightly bouncy spring. Sub-stepped, so it feels the same at 30 and 120 frames a second. */
export function spring(s: { turn: number; speed: number }, target: number, dt: number): void {
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { s.speed += ((target - s.turn) * 121 - 2 * 0.8 * 11 * s.speed) * h; s.turn += s.speed * h; }
  if (Math.abs(target - s.turn) < 4e-4 && Math.abs(s.speed) < 4e-3) { s.turn = target; s.speed = 0; }
}
