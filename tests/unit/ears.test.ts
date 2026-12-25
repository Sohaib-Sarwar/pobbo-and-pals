import { describe, expect, it } from 'vitest';
import { isLoop, isNoise, stillThinking, Turn, tidy } from '@/lib/speech/localEars';

const block = (level: number) => new Float32Array(512).fill(level), flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
async function talk(plan: readonly (readonly [number, number])[], hear: (n: number) => string | null = () => 'why do cats purr') { const log: string[] = []; let calls = 0; const t = new Turn({ partial: (x) => log.push(`p:${x}`), final: (x) => log.push(`f:${x}`), end: (w) => log.push(`e:${w}`) }, () => Promise.resolve(hear(++calls))); for (const [level, ms] of plan) for (let i = 0; i < ms / 32; i++) { t.push(block(level)); await flush(); } return { log, calls, t }; }
describe('listening on the device', () => {
  it('shows words while the child talks, then sends them once after a pause', async () => { const { log } = await talk([[0.002, 500], [0.2, 1500], [0.002, 900]]); expect(log[0]).toBe('p:Why do cats purr'); expect(log.filter((l) => l.startsWith('f:'))).toEqual(['f:Why do cats purr']); });
  it('has the answer ready at the pause, so ending the turn needs no extra work', async () => { let atEnd = 0; const { log, calls } = await talk([[0.2, 1000], [0.002, 700]], (n) => { atEnd = n; return 'hello pobbo'; }); expect(log.at(-1)).toBe('f:Hello Pobbo'); expect(calls).toBe(atEnd); expect(calls).toBeLessThan(6); });
  it('waits longer when the child is still thinking', async () => { const said = () => 'I like it because'; expect((await talk([[0.2, 1000], [0.002, 900]], said)).log.some((l) => l.startsWith('f:'))).toBe(false); expect((await talk([[0.2, 1000], [0.002, 1600]], said)).log.at(-1)).toBe('f:I like it because'); });
  it('a bump or a cough is not a turn', async () => { expect((await talk([[0.3, 60], [0.002, 2000]])).log).toEqual([]); expect((await talk([[0.3, 400], [0.002, 900]], () => '[cough]')).log).toEqual(['e:quiet']); });
  it('gives up kindly when nobody speaks', async () => { expect((await talk([[0.002, 9500]])).log).toEqual(['e:quiet']); });
  it('says nothing after it was dropped', async () => { const log: string[] = [], t = new Turn({ partial: (x) => log.push(x), final: (x) => log.push(x), end: (x) => log.push(x) }, () => Promise.resolve('hi there')); for (let i = 0; i < 20; i++) t.push(block(0.2)); t.drop(); for (let i = 0; i < 40; i++) t.push(block(0)); await flush(); expect(log).toEqual([]); });
  it('knows unfinished sentences and noises', () => { expect(stillThinking('I went to the')).toBe(true); expect(stillThinking('I went home.')).toBe(false); expect(isNoise('...')).toBe(true); expect(isNoise('(laughs)')).toBe(true); expect(isNoise('yes')).toBe(false); });
  it('hides a draft that got stuck, and repairs small slips without changing the meaning', () => {
    expect(isLoop('Smell turkey. Smell turkey. Sm')).toBe(true); expect(isLoop('No, no, no!')).toBe(false); expect(isLoop('Can you tell me a joke?')).toBe(false);
    expect(tidy('And I feel sad. my balloon popped.')).toBe('I feel sad. My balloon popped.'); expect(tidy('A ziggy turn blue.')).toBe('Ziggy turn blue.'); expect(tidy('hello pobo, are you there?')).toBe('Hello Pobbo, are you there?'); expect(tidy('Turn blue, turn blue!')).toBe('Turn blue!'); expect(tidy('why do cats purr?')).toBe('Why do cats purr?'); expect(tidy('And then we went home.')).toBe('And then we went home.');
  });
});
