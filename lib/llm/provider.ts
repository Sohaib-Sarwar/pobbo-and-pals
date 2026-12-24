export interface Message { readonly role: 'system' | 'user' | 'assistant'; readonly content: string }
export interface LlmRequest { readonly messages: readonly Message[]; readonly maxTokens: number }
export interface LlmProvider { readonly id: string; stream(request: LlmRequest, signal: AbortSignal): AsyncIterable<string> }
export class ProviderError extends Error { constructor(readonly status: number, readonly retryAfterMs?: number) { super(`provider answered ${status}`); } }

/** Text from an OpenAI-style event stream. Reasoning text is ignored. */
export async function* readDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader(); let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read(); buffer += value ?? ''; const lines = buffer.split(/\r?\n/); buffer = done ? '' : lines.pop()!;
      for (const line of lines) { if (!line.startsWith('data:')) continue; const data = line.slice(5).trim(); if (data === '[DONE]') return; try { const text = (JSON.parse(data) as { choices?: { delta?: { content?: string | null } }[] }).choices?.[0]?.delta?.content; if (text) yield text; } catch { /* a broken line is skipped */ } }
      if (done) return;
    }
  } finally { await reader.cancel().catch(() => {}); }
}

export interface HostOptions { readonly id: string; readonly url: string; readonly key: string; readonly model: string; readonly extra?: Readonly<Record<string, unknown>>; readonly tokensKey?: string; readonly tokenFactor?: number; readonly fetch?: typeof fetch }
/** Any host that speaks the OpenAI chat format: Groq and Cloudflare Workers AI today. */
export function openAiHost({ id, url, key, model, extra, tokensKey = 'max_completion_tokens', tokenFactor = 1, fetch: f = fetch }: HostOptions): LlmProvider {
  return { id, async *stream({ messages, maxTokens }, signal) {
    const res = await f(`${url}/chat/completions`, { method: 'POST', signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify({ model, messages, stream: true, temperature: 0.7, [tokensKey]: Math.round(maxTokens * tokenFactor), ...extra }) });
    if (!res.ok || !res.body) { const wait = Number(res.headers.get('retry-after')); await res.body?.cancel().catch(() => {}); throw new ProviderError(res.status, Number.isFinite(wait) && wait > 0 ? wait * 1000 : undefined); }
    yield* readDeltas(res.body);
  } };
}
