import { chatDeps } from '@/lib/chat/deps';
import { createChatHandler } from '@/lib/chat/handler';

export const maxDuration = 15;
export const dynamic = 'force-dynamic';
export const POST = (req: Request) => createChatHandler(chatDeps())(req);
/** Wakes the function while the child is still looking at the screen. Calls no model. */
export function HEAD() { chatDeps(); return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }); }
