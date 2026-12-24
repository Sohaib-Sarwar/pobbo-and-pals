import 'server-only';
import { serverEnv } from '../env';
import { openAiHost, type LlmProvider } from '../llm/provider';
import { createRouter } from '../llm/router';
import type { ChatDeps } from './handler';

const thinking = (model: string) => (/gpt-oss/.test(model) ? { extra: { reasoning_effort: 'low' }, tokenFactor: 3 } : /qwen/i.test(model) ? { extra: { reasoning_effort: 'none' } } : {});
let deps: ChatDeps | undefined;
/** Hosts in failover order: main model, second model on the same host, then Cloudflare if it is set up. */
export function chatDeps(): ChatDeps {
  if (deps) return deps; const e = serverEnv();
  const providers: LlmProvider[] = [e.LLM_MODEL, e.LLM_SECOND_MODEL].map((model) => openAiHost({ id: `groq:${model}`, url: e.LLM_BASE_URL, key: e.LLM_API_KEY, model, ...thinking(model) }));
  if (e.LLM_FALLBACK_API_KEY && e.CLOUDFLARE_ACCOUNT_ID) providers.push(openAiHost({ id: `cloudflare:${e.LLM_FALLBACK_MODEL}`, url: `https://api.cloudflare.com/client/v4/accounts/${e.CLOUDFLARE_ACCOUNT_ID}/ai/v1`, key: e.LLM_FALLBACK_API_KEY, model: e.LLM_FALLBACK_MODEL, tokensKey: 'max_tokens', tokenFactor: 3 }));
  return (deps = { router: createRouter({ providers }), secret: e.HISTORY_SIGNING_SECRET, enabled: e.CHAT_ENABLED });
}
