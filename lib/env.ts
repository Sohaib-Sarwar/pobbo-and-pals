import 'server-only';
import { z } from 'zod';

const real = (name: string) => z.string({ error: `${name} is missing` }).min(1, `${name} is empty`).refine((v) => !v.startsWith('YOUR_'), `${name} still holds the placeholder`);
const optional = z.string().optional().transform((v) => (v && !v.startsWith('YOUR_') ? v : undefined));

const schema = z.object({
  LLM_API_KEY: real('LLM_API_KEY'),
  LLM_BASE_URL: z.url().default('https://api.groq.com/openai/v1'),
  LLM_MODEL: z.string().default('qwen/qwen3.8-27b'),
  LLM_SECOND_MODEL: z.string().default('openai/gpt-oss-20b'),
  LLM_THIRD_MODEL: z.string().default('openai/gpt-oss-120b'),
  LLM_FALLBACK_API_KEY: optional,
  CLOUDFLARE_ACCOUNT_ID: optional,
  LLM_FALLBACK_FIRST_MODEL: z.string().default('@cf/google/gemma-4-26b-a4b-it'),
  LLM_FALLBACK_MODEL: z.string().default('@cf/openai/gpt-oss-20b'),
  RATE_LIMIT_PER_MIN: z.coerce.number().int().min(1).default(20),
  CHAT_ENABLED: z.string().default('true').transform((v) => v !== 'false'),
  HISTORY_SIGNING_SECRET: real('HISTORY_SIGNING_SECRET').refine((v) => v.length >= 32, 'HISTORY_SIGNING_SECRET must be at least 32 characters'),
});
export type ServerEnv = z.infer<typeof schema>;

let cached: ServerEnv | undefined;
/** Reads the settings once. The error names the setting and never its value. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const r = schema.safeParse(process.env);
  if (!r.success) throw new Error(`Settings problem: ${r.error.issues.map((i) => i.message).join('; ')}. See .env.example.`);
  return (cached = r.data);
}
