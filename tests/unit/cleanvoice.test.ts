import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript shared with the browser worker
import { firstWord, trim } from '@/lib/speech/worker/recipes.js';

const RATE = 24000, ms = (v: number) => Math.round((v * RATE) / 1000), rng = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; })();
const quiet = (t: number) => new Float32Array(ms(t)), hiss = (t: number, g: number) => Float32Array.from({ length: ms(t) }, () => rng() * g), voice = (t: number) => Float32Array.from({ length: ms(t) }, (_, i) => 0.16 * [1, 2, 3, 5, 9].reduce((a, k) => a + Math.sin((2 * Math.PI * 260 * k * i) / RATE) / k, 0)), click = () => Float32Array.from({ length: ms(4) }, (_, i) => rng() * 0.2 * Math.exp(-i / 30));
const join = (...parts: Float32Array[]) => { const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; }, length = (x: Float32Array) => (x.length / RATE) * 1000;
describe('cleaning a spoken line', () => {
  const clicks = join(...Array.from({ length: 5 }, () => [click(), quiet(28)]).flat());
  it('removes the row of clicks before the first word', () => { const line = join(quiet(250), clicks, voice(500), quiet(250)), out = trim(line) as Float32Array; expect(length(out)).toBeGreaterThan(540); expect(length(out)).toBeLessThan(610); expect(firstWord(join(clicks, voice(500)))).toBeGreaterThan(ms(120)); });
  it('removes the tail of hiss after the last word', () => { const out = trim(join(quiet(200), voice(500), hiss(300, 0.004), quiet(100))) as Float32Array; expect(length(out)).toBeLessThan(610); });
  it('keeps a word that starts with a soft hiss or a pop, and a last short letter', () => { expect(length(trim(join(quiet(100), hiss(80, 0.1), voice(400), quiet(100))) as Float32Array)).toBeGreaterThan(480); const up = trim(join(quiet(100), voice(300), quiet(60), click(), quiet(200))) as Float32Array; expect(length(up)).toBeGreaterThan(360); });
  it('starts and ends in silence, so a line never begins or stops with a jump', () => { const out = trim(join(quiet(100), voice(300), quiet(100))) as Float32Array; expect(Math.abs(out[0]!)).toBeLessThan(0.002); expect(Math.abs(out.at(-1)!)).toBeLessThan(0.002); });
  it('removes a hum before the word, which has the pitch of the voice but no overtones', () => { const hum = Float32Array.from({ length: ms(130) }, (_, i) => 0.07 * Math.sin((2 * Math.PI * 260 * i) / RATE)), line = join(quiet(100), hum, quiet(40), voice(500), quiet(100)), out = trim(line, 0.02, 0.05, RATE, 'ˈuː') as Float32Array; expect(length(out)).toBeGreaterThan(540); expect(length(out)).toBeLessThan(640); });
  it('keeps the pop and the breath of a first letter', () => { const line = join(quiet(100), clicks, quiet(20), hiss(12, 0.25), hiss(60, 0.05), voice(400), quiet(100)), out = trim(line, 0.02, 0.05, RATE, 'tˈuː') as Float32Array; expect(length(out)).toBeGreaterThan(510); expect(length(out)).toBeLessThan(600); });
  it('keeps every word of a line at normal speed, where there is no hum, as in "Ask anything"', () => { const line = join(quiet(300), voice(60), hiss(80, 0.02), quiet(45), voice(500), quiet(200)), out = trim(line, 0.02, 0.05, RATE, 'ˈæsk ˈɛni', false) as Float32Array; expect(length(out)).toBeGreaterThan(740); });
  it('leaves a very short sound alone', () => { expect((trim(new Float32Array(40)) as Float32Array).length).toBe(40); });
});
