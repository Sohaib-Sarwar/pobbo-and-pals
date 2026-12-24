/** Measures the real models: time to first token, time to first whole sentence, and how well they follow the format. usage: npx tsx --env-file=.env.local scripts/bench-llm.ts [runs] */
import fs from 'node:fs';
import { openAiHost } from '../lib/llm/provider';
import { ReplyParser } from '../lib/llm/replyParser';
import { systemPrompt } from '../lib/llm/prompt';
import { outputIsSafe } from '../lib/safety/filter';

const runs = Number(process.argv[2] ?? 10), key = process.env.LLM_API_KEY!, url = process.env.LLM_BASE_URL!; const ASK = ['Why is the sky blue?', 'I feel sad today.', 'I got a gold star at school!', 'Can you tell me a joke?', 'What do frogs eat?', 'Are you a real bear?', 'I am scared of the dark.', 'How big is a dinosaur?', 'Can we play a game?', 'I love you Pobbo!'];
const models: [string, Record<string, unknown>, number][] = [[process.env.LLM_MODEL!, { reasoning_effort: 'none' }, 1], [process.env.LLM_SECOND_MODEL!, { reasoning_effort: 'low' }, 3]]; const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] ?? null; const report = [];
for (const [model, extra, tokenFactor] of models) {
  const host = openAiHost({ id: model, url, key, model, extra, tokenFactor }), ttft: number[] = [], first: number[] = [], samples: string[] = []; let tagged = 0, sentences = 0, unsafe = 0, failed = 0; const feelings = new Set<string>();
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now(), parser = new ReplyParser(4); let raw = '', gotFirst = false; const out = [];
    try { for await (const c of host.stream({ maxTokens: 140, messages: [{ role: 'system', content: systemPrompt({ pal: 'pobbo', mode: 'chat' }) }, { role: 'user', content: ASK[i % ASK.length]! }] }, AbortSignal.timeout(12000))) { if (!raw) ttft.push(performance.now() - t0); raw += c; const s = parser.push(c); if (s.length && !gotFirst) { gotFirst = true; first.push(performance.now() - t0); } out.push(...s); } out.push(...parser.end()); } catch (e) { failed++; samples.push(String((e as Error).message)); continue; }
    sentences += out.length; tagged += Math.min(out.length, (raw.match(/\[(neutral|happy|excited|laughing|thinking|surprised|sad|sleepy|love)\]/g) ?? []).length); out.forEach((s) => { feelings.add(s.emotion); if (!outputIsSafe(s.text)) unsafe++; }); if (i < 4) samples.push(`${ASK[i % ASK.length]} → ${out.map((s) => `[${s.emotion}] ${s.text}`).join(' ')}`); await new Promise((r) => setTimeout(r, 400));
  }
  const r = { model, runs, failed, ttftMs: { p50: Math.round(q(ttft, 0.5) ?? -1), p95: Math.round(q(ttft, 0.95) ?? -1) }, firstSentenceMs: { p50: Math.round(q(first, 0.5) ?? -1), p95: Math.round(q(first, 0.95) ?? -1) }, sentences, tagged, unsafe, feelings: [...feelings] }; report.push({ ...r, samples }); console.log(JSON.stringify(r)); samples.forEach((s) => console.log('  ', s));
}
fs.mkdirSync('docs/benchmarks', { recursive: true }); fs.writeFileSync('docs/benchmarks/llm.json', JSON.stringify({ when: new Date().toISOString(), where: 'developer laptop, Pakistan', report }, null, 1));
