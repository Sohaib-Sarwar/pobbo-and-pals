import 'server-only';
import { serverEnv } from '../env';
import { openAiHost, type LlmProvider } from '../llm/provider';
import { createRouter } from '../llm/router';
import type { ChatDeps } from './handler';
import { createLimit } from './limit';

/** Every host answers without a long think, so the child does not wait. */
const thinking = (model: string) => (/gpt-oss/.test(model) ? { extra: { reasoning_effort: 'low' }, tokenFactor: 3 } : model.startsWith('@cf/') ? { extra: { chat_template_kwargs: { enable_thinking: false } } } : /qwen/i.test(model) ? { extra: { reasoning_effort: 'none' } } : {});
let deps: ChatDeps | undefined;
/** Open models in failover order. Each has its own free daily limit, so together they keep the pals talking all day. */
export function chatDeps(): ChatDeps {
  if (deps) return deps; const e = serverEnv(), cloudflare = `https://api.cloudflare.com/client/v4/accounts/${e.CLOUDFLARE_ACCOUNT_ID}/ai/v1`;
  const providers: LlmProvider[] = [e.LLM_MODEL, e.LLM_SECOND_MODEL, e.LLM_THIRD_MODEL].map((model) => openAiHost({ id: `groq:${model}`, url: e.LLM_BASE_URL, key: e.LLM_API_KEY, model, ...thinking(model) }));
  if (e.LLM_FALLBACK_API_KEY && e.CLOUDFLARE_ACCOUNT_ID) for (const model of [e.LLM_FALLBACK_FIRST_MODEL, e.LLM_FALLBACK_MODEL]) providers.push(openAiHost({ id: `cloudflare:${model}`, url: cloudflare, key: e.LLM_FALLBACK_API_KEY, model, tokensKey: 'max_tokens', ...thinking(model) }));
  return (deps = { router: createRouter({ providers }), secret: e.HISTORY_SIGNING_SECRET, enabled: e.CHAT_ENABLED, limit: createLimit(e.RATE_LIMIT_PER_MIN) });
}
