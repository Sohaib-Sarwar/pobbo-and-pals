import { describe, expect, it } from 'vitest';
import { frontOf, RING, settle, spotOn, spring, turnTo } from '@/lib/avatar/ring';

const stage = { width: 360, floor: 400, size: 300 };
describe('the ring', () => {
  it('puts the chosen pal in front, in the middle and biggest', () => RING.forEach((_, i) => { const s = spotOn(i, i, stage); expect(s).toMatchObject({ x: 180, floor: 400, scale: 1, depth: 1 }); RING.forEach((_x, j) => { if (j !== i) expect(spotOn(j, i, stage).scale).toBeLessThan(1); }); }));
  it('looks the same after a whole turn, either way', () => { for (const t of [1, 1.3, 1.8]) for (const k of [-3, 3, 6]) RING.forEach((_, i) => { const a = spotOn(i, t, stage), b = spotOn(i, t + k, stage); expect(b.x).toBeCloseTo(a.x, 6); expect(b.floor).toBeCloseTo(a.floor, 6); }); });
  it('never jumps: a small drag is a small move', () => { for (let t = -4; t < 4; t += 0.01) RING.forEach((_, i) => expect(Math.abs(spotOn(i, t + 0.01, stage).x - spotOn(i, t, stage).x)).toBeLessThan(5)); });
  it('takes the short way round', () => { expect(turnTo('ziggy', 1)).toBe(0); expect(turnTo('snoozle', 1)).toBe(2); expect(turnTo('ziggy', 2)).toBe(3); expect(turnTo('snoozle', 0)).toBe(-1); for (const id of RING) for (const t of [-7, -1, 0, 5]) { expect(frontOf(turnTo(id, t))).toBe(id); expect(Math.abs(turnTo(id, t) - t)).toBeLessThanOrEqual(1); } });
  it('settles on the next pal after a flick, and back after a nudge', () => { expect(settle(1, 1.1, 3)).toBe(2); expect(settle(1, 0.9, -3)).toBe(0); expect(settle(1, 1.2, 0)).toBe(1); expect(settle(1, 1.6, 0)).toBe(2); expect(settle(1, 1.9, 40)).toBe(2); });
  it.each([10, 30, 60, 144])('comes to rest at %i frames a second', (fps) => { const s = { turn: 0, speed: 0 }; let far = 0; for (let t = 0; t < 1.2; t += 1 / fps) { spring(s, 1, 1 / fps); far = Math.max(far, s.turn); } expect(s.turn).toBeCloseTo(1, 2); expect(far).toBeLessThan(1.05); });
});
