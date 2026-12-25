// The owner runs this once: signs in to Vercel, links the project, and copies the settings from .env.local to Vercel. It prints names only, never values.
import { spawnSync } from 'node:child_process'; import fs from 'node:fs';
const NAMES = ['LLM_API_KEY', 'LLM_BASE_URL', 'LLM_MODEL', 'LLM_SECOND_MODEL', 'LLM_FALLBACK_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'LLM_FALLBACK_MODEL', 'CHAT_ENABLED', 'HISTORY_SIGNING_SECRET'], SECRET = new Set(['LLM_API_KEY', 'LLM_FALLBACK_API_KEY', 'HISTORY_SIGNING_SECRET']);
const vercel = (args, input) => spawnSync(`npx -y vercel@latest ${args}`, { shell: true, input, stdio: input === undefined ? 'inherit' : ['pipe', 'pipe', 'pipe'], encoding: 'utf8' });
const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim().replace(/^(["'])(.*)\1$/, '$2')]));
if (vercel('whoami', '').status !== 0) { console.log('Signing in to Vercel. A browser page opens; approve it there.'); if (vercel('login').status !== 0) { console.log('Sign-in did not finish. Run this command again.'); process.exit(1); } }
if (vercel('link --yes --project pobbo-and-pals').status !== 0) { console.log('Could not link the project.'); process.exit(1); }
let bad = 0; for (const n of NAMES) { const v = env[n]; if (!v || v.startsWith('YOUR_')) { console.log('skipped (not set):', n); continue; } const r = vercel(`env add ${n} production --force${SECRET.has(n) ? ' --sensitive' : ''}`, v); if (r.status !== 0) bad++; console.log(r.status === 0 ? 'saved: ' : 'FAILED:', n); }
console.log(bad ? `${bad} settings failed. Run this command again.` : 'All done. You can sleep now.');
