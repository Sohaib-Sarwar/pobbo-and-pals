import { z } from 'zod';
import { EMOTIONS, MODES, PAL_IDS, type ChatEvent, type Sentence } from '../types';
import { STORIES, STORY_IDS } from '../stories';
import { ReplyParser } from '../llm/replyParser';
import { systemPrompt } from '../llm/prompt';
import type { Router } from '../llm/router';
import { CANNED, REDIRECT } from '../safety/canned';
import { checkInput, isRisky, outputIsSafe } from '../safety/filter';
import { maskPersonal } from '../safety/pii';
import { sign, verifyHistory, type Scope } from '../safety/signing';
import { empathyFor } from '../llm/mood';
import { asksIfHeard, greets, HEARD } from '../pals/lines';
import { CARING, OPENERS, OPENERS_BY_MOMENT, TRICKY } from '../pals/openers';
import { clipKey } from '../pals/key';

const heard = (list: readonly Sentence[]) => { const keys = new Set(list.map((o) => clipKey(o.text))); return (text: string) => keys.has(clipKey(text)); }, isOpener = heard(OPENERS), isCaring = heard(CARING);
export const MAX_BODY = 8 * 1024, MAX_TURNS = 10;
const said = z.strictObject({ emotion: z.enum(EMOTIONS), text: z.string().min(1).max(400), turn: z.int().min(0).max(9999), index: z.int().min(0).max(20), sig: z.string().max(64) });
const turn = z.discriminatedUnion('role', [z.strictObject({ role: z.literal('user'), text: z.string().trim().min(1).max(300) }), z.strictObject({ role: z.literal('assistant'), sentences: z.array(said).min(1).max(8) })]);
const bodySchema = z.strictObject({ sessionId: z.string().regex(/^[\w-]{16,64}$/), pal: z.enum(PAL_IDS), mode: z.enum(MODES), story: z.enum(STORY_IDS).optional(), messages: z.array(turn).min(1).max(MAX_TURNS + 1) });

/** What we log: no field here can hold anything a child or a pal said (FR-12.4). */
export interface TurnLog { readonly event: 'turn'; readonly outcome: 'reply' | 'fixed' | 'redirected' | 'unavailable' | 'cancelled'; readonly model: string; readonly ttftMs: number | null; readonly totalMs: number; readonly sentences: number; readonly failover: boolean }
export interface ChatDeps { readonly router: Router; readonly secret: string; readonly enabled: boolean; /** Whether this visitor may ask the model again. */ readonly limit?: (who: string) => boolean; readonly now?: () => number; readonly log?: (entry: TurnLog) => void }

const refuse = (status: number, error: string) => Response.json({ error }, { status, headers: { 'cache-control': 'no-store' } });

async function readBody(req: Request): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY || !req.body) return null;
  const reader = req.body.getReader(), parts: Uint8Array[] = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > MAX_BODY) { await reader.cancel(); return null; } parts.push(value); }
  return Buffer.concat(parts).toString('utf8');
}

export function createChatHandler({ router, secret, enabled, limit, now = Date.now, log = (e) => console.log(JSON.stringify(e)) }: ChatDeps) {
  return async function handle(req: Request): Promise<Response> {
    if (req.headers.get('sec-fetch-site') === 'cross-site') return refuse(403, 'not from here');
    if (!(req.headers.get('content-type') ?? '').includes('application/json')) return refuse(415, 'json only');
    const raw = await readBody(req); if (raw === null) return refuse(413, 'too large');
    let json: unknown; try { json = JSON.parse(raw); } catch { return refuse(400, 'bad json'); }
    const parsed = bodySchema.safeParse(json); if (!parsed.success) return refuse(400, 'bad request');
    const { sessionId, pal, mode, story, messages } = parsed.data, latest = messages.at(-1)!; if (latest.role !== 'user') return refuse(400, 'bad request');

    const scope: Scope = { secret, sessionId, pal }, before = messages.slice(0, -1), started = now(), stop = new AbortController();
    const turnNo = 1 + Math.max(0, ...before.flatMap((m) => (m.role === 'assistant' ? m.sentences.map((s) => s.turn) : [])));
    req.signal.addEventListener('abort', () => stop.abort(), { once: true });

    const stream = new ReadableStream<Uint8Array>({
      async start(out) {
        const text = new TextEncoder(); let count = 0, soFar = '';
        const send = (e: ChatEvent) => { if (!stop.signal.aborted) out.enqueue(text.encode(`data: ${JSON.stringify(e)}\n\n`)); };
        const say = (s: Sentence) => { send({ type: 'sentence', sentence: sign(scope, turnNo, count++, s) }); soFar += ` ${s.text}`; };
        const finish = (outcome: TurnLog['outcome'], model: string, ttftMs: number | null, failover: boolean) => {
          send(outcome === 'unavailable' ? { type: 'unavailable' } : { type: 'done', ttftMs, model, failover }); log({ event: 'turn', outcome: stop.signal.aborted ? 'cancelled' : outcome, model, ttftMs, totalMs: now() - started, sentences: count, failover }); try { out.close(); } catch { /* the child left */ }
        };
        const category = checkInput(latest.text); if (category) { CANNED[category].forEach(say); return finish('fixed', 'fixed', null, false); }
        const tale = mode === 'story' && !before.length ? STORIES.find((t) => t.id === story) : undefined; if (tale) { tale.begin.forEach(say); return finish('fixed', 'fixed', null, false); }
        if (mode === 'chat' && asksIfHeard(latest.text)) { HEARD.forEach(say); return finish('fixed', 'fixed', null, false); }
        if (!enabled) return finish('unavailable', 'off', null, false);
        if (limit && !limit(req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown')) return finish('unavailable', 'limit', null, false);
        const mine = maskPersonal(latest.text), history = verifyHistory(scope, before).filter((m) => m.role === 'assistant' || !checkInput(m.content)).map((m) => (m.role === 'user' ? { ...m, content: maskPersonal(m.content).text } : m));
        let model = 'none', ttft: number | null = null, failover = false;
        try {
          const opened = await router.open({ maxTokens: mode === 'chat' ? 140 : 220, messages: [{ role: 'system', content: systemPrompt({ pal, mode, story, sharedPrivate: mine.found }) }, ...history, { role: 'user', content: mine.text }] }, stop.signal);
          if (!opened) return finish('unavailable', model, null, false);
          ({ model, failover } = opened); ttft = opened.ttftMs; const parser = new ReplyParser(mode === 'chat' ? 4 : 7);
          const better = empathyFor(mine.text) === 'sad' ? CARING[0]! : isRisky(mine.text) ? TRICKY : greets(mine.text) ? OPENERS_BY_MOMENT['says hello'][0] : null;
          // An upset child always hears a caring first line, whatever the model picked.
          const check = (made: Sentence) => { const s = !count && better && isOpener(made.text) && !isCaring(made.text) ? better : made; const first = soFar.trim(); if (count === 1 && (first === s.text || (isOpener(first) && isOpener(s.text) && (first === TRICKY.text || !isCaring(s.text))))) return true; if (outputIsSafe(s.text, soFar)) { say(s); return true; } say(REDIRECT); return false; };
          for await (const chunk of opened.text) { for (const s of parser.push(chunk)) if (!check(s)) return finish('redirected', model, ttft, failover); if (parser.full || stop.signal.aborted) break; }
          for (const s of parser.end()) if (!check(s)) return finish('redirected', model, ttft, failover);
          // Opening words alone are not an answer, so the pal always goes on.
          const only = soFar.trim(); if (count === 1 && isOpener(only)) say(isCaring(only) && only !== CARING[2]!.text ? CARING[2]! : HEARD[1]!);
          finish(count ? 'reply' : 'unavailable', model, ttft, failover);
        } catch { finish(count ? 'reply' : 'unavailable', model, ttft, failover); }
      },
      cancel() { stop.abort(); },
    });
    return new Response(stream, { headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-accel-buffering': 'no' } });
  };
}
