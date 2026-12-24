import { serverEnv } from '@/lib/env';

export const dynamic = 'force-dynamic';
/** Settings check only. It never calls a model and never shows a value that is secret. */
export function GET() {
  try { const e = serverEnv(); return Response.json({ status: e.CHAT_ENABLED ? 'ok' : 'off', model: e.LLM_MODEL, backup: Boolean(e.LLM_FALLBACK_API_KEY && e.CLOUDFLARE_ACCOUNT_ID) }, { headers: { 'cache-control': 'public, s-maxage=60' } }); }
  catch { return Response.json({ status: 'settings' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
}
