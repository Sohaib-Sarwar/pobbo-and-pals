import { describe, expect, it } from 'vitest';
import { ReplyParser } from '@/lib/llm/replyParser';
import { empathyFor, moodOf } from '@/lib/llm/mood';

const run = (text: string, cuts: number[] = [], max = 9) => { const p = new ReplyParser(max), out = []; let at = 0; for (const c of [...cuts, text.length]) { out.push(...p.push(text.slice(at, c))); at = c; } return [...out, ...p.end()]; };
const REPLY = '[surprised] Ooh, I love that question! [happy] Mr. Sun is 4.5 times warm… [excited]What is "blue"? [love] Bye.';

describe('reply parser', () => {
  it('splits tagged sentences', () => expect(run(REPLY)).toEqual([{ emotion: 'surprised', text: 'Ooh, I love that question!' }, { emotion: 'happy', text: 'Mr. Sun is 4.5 times warm…' }, { emotion: 'excited', text: 'What is "blue"?' }, { emotion: 'love', text: 'Bye.' }]));
  it('gives the same result for every single cut', () => { const want = run(REPLY); for (let i = 1; i < REPLY.length; i++) expect(run(REPLY, [i])).toEqual(want); });
  it('gives the same result one character at a time', () => expect(run(REPLY, [...REPLY].map((_, i) => i))).toEqual(run(REPLY)));
  it('gives the same result for 300 random cuts', () => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let n = 0; n < 300; n++) expect(run(REPLY, Array.from({ length: 6 }, () => Math.floor(rnd() * REPLY.length)).sort((a, b) => a - b))).toEqual(run(REPLY)); });
  it('drops unknown tags, markdown, links and emoji', () => expect(run('[grumpy] **Yay**, it is your birthday 🎉! See https://x.y/z now.')).toEqual([{ emotion: 'excited', text: 'Yay, it is your birthday!' }, { emotion: 'excited', text: 'See now.' }]));
  it('drops an unfinished end, but not an only sentence', () => { expect(run('[happy] One. [sad] And th')).toHaveLength(1); expect(run('[sad] Oh no')).toEqual([{ emotion: 'sad', text: 'Oh no' }]); });
  it('stops at the limit', () => expect(run('A one. B two. C three.', [], 2)).toHaveLength(2));
  it('returns nothing for nothing', () => { expect(run('')).toEqual([]); expect(run('[happy] ... !')).toEqual([]); });
});
describe('mood', () => {
  it.each([['I feel sad today', 'sad'], ['main udaas hoon', 'sad'], ['I love you Pobbo', 'love'], ['hahaha that is funny', 'laughing'], ['it is my birthday', 'excited']])('%s → %s', (t, m) => expect(empathyFor(t)).toBe(m));
  it.each(['I am not sad', "I don't feel scared", 'What is two plus two?', 'Why is the sky blue?'])('stays calm for: %s', (t) => expect(empathyFor(t)).toBeNull());
  it('has no opinion on plain text', () => expect(moodOf('The cat sat on a mat.')).toBeNull());
});
