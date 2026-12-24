/** Proves the backup AI works: once on its own, and once with the main host broken on purpose. usage: npx tsx --env-file=.env.local scripts/check-backup.ts */
import { openAiHost } from '../lib/llm/provider';
import { createRouter } from '../lib/llm/router';
import { ReplyParser } from '../lib/llm/replyParser';
import { systemPrompt } from '../lib/llm/prompt';

const e = process.env, set = (v?: string) => Boolean(v && !v.startsWith('YOUR_')); if (!set(e.LLM_FALLBACK_API_KEY) || !set(e.CLOUDFLARE_ACCOUNT_ID)) { console.log('NOT SET: the backup key or the account ID is still a placeholder'); process.exit(1); }
const backup = openAiHost({ id: 'cloudflare', url: `https://api.cloudflare.com/client/v4/accounts/${e.CLOUDFLARE_ACCOUNT_ID}/ai/v1`, key: e.LLM_FALLBACK_API_KEY!, model: e.LLM_FALLBACK_MODEL!, tokensKey: 'max_tokens', tokenFactor: 3 }), broken = openAiHost({ id: 'groq', url: e.LLM_BASE_URL!, key: 'YOUR_API_KEY', model: e.LLM_MODEL! });
const ask = { maxTokens: 140, messages: [{ role: 'system', content: systemPrompt({ pal: 'pobbo', mode: 'chat' }) }, { role: 'user', content: 'Why do cats purr?' }] as const };
const read = async (text: AsyncIterable<string>) => { const p = new ReplyParser(4), out = []; for await (const c of text) out.push(...p.push(c)); out.push(...p.end()); return out.map((s) => `[${s.emotion}] ${s.text}`).join(' '); };
try { for (let i = 0; i < 3; i++) { const t = performance.now(); let first = 0; const text = await read((async function* () { for await (const c of backup.stream(ask, AbortSignal.timeout(15000))) { first ||= performance.now() - t; yield c; } })()); console.log(`backup ${i + 1}: first word ${Math.round(first)} ms, whole reply ${Math.round(performance.now() - t)} ms${i ? '' : `\n   ${text}`}`); } } catch (x) { console.log('BACKUP FAILED:', (x as Error).message); process.exit(1); }
const o = await createRouter({ providers: [broken, backup], firstTokenMs: 6000 }).open(ask, AbortSignal.timeout(15000)); console.log(o ? `main host broken on purpose: answered by ${o.model}, failover=${o.failover}\n   ${await read(o.text)}` : 'FAILOVER FAILED');
