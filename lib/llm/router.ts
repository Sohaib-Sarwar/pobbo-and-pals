import { ProviderError, type LlmProvider, type LlmRequest } from './provider';

export interface Opened { readonly model: string; readonly failover: boolean; readonly ttftMs: number; readonly text: AsyncIterable<string> }
export interface RouterOptions { readonly providers: readonly LlmProvider[]; readonly firstTokenMs?: number; readonly now?: () => number }

/** Tries hosts in order until one starts talking (IR-13). Once a word has been sent we never switch, so nothing is said twice. */
export function createRouter({ providers, firstTokenMs = 3000, now = Date.now }: RouterOptions) {
  const resting = new Map<string, number>(); // hosts that said "too many requests" are skipped until their quota returns
  return { async open(request: LlmRequest, signal: AbortSignal): Promise<Opened | null> {
    const ready = providers.filter((p) => (resting.get(p.id) ?? 0) <= now());
    for (const p of ready) {
      if (signal.aborted) return null;
      const own = new AbortController(), stop = () => own.abort(); signal.addEventListener('abort', stop, { once: true }); const started = now();
      const it = p.stream(request, own.signal)[Symbol.asyncIterator](); let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const first = await Promise.race([it.next(), new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('slow')), firstTokenMs); })]);
        if (first.done) throw new Error('empty');
        const text = (async function* () { try { yield first.value; for (;;) { const n = await it.next(); if (n.done) return; yield n.value; } } finally { signal.removeEventListener('abort', stop); own.abort(); } })();
        return { model: p.id, failover: p !== providers[0], ttftMs: now() - started, text };
      } catch (e) {
        own.abort(); signal.removeEventListener('abort', stop);
        if (e instanceof ProviderError && (e.status === 429 || e.status === 401 || e.status === 403)) resting.set(p.id, now() + Math.min(e.retryAfterMs ?? 60_000, 600_000));
      } finally { clearTimeout(timer); }
    }
    return null;
  } };
}
export type Router = ReturnType<typeof createRouter>;
