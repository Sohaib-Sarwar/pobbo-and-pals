/** Records every fixed line in each pal's own voice. usage: VOICE_CACHE=<dir> npx tsx scripts/make-audio.ts [pal]. Lines already recorded are kept. */
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { clipKey, recordedLines } from '../lib/pals/recorded'; import { PAL_IDS, type PalId } from '../lib/types';
// @ts-expect-error plain JavaScript helpers shared with the browser worker
import { level, openVoice, wav } from './voice-lib.mjs';
// @ts-expect-error see above
import { RECIPES } from '../lib/speech/worker/recipes.js';
const only = process.argv[2] as PalId | undefined, tmp = path.join(os.tmpdir(), `clip-${process.pid}.wav`), say = await openVoice() as (r: unknown, t: string, e: string) => Promise<{ samples: Float32Array; rate: number }>;
for (const pal of only ? [only] : PAL_IDS) {
  const { whole, openers, sounds } = recordedLines(pal), dir = `public/audio/${pal}`, list = `lib/speech/clips/${pal}.json`; fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync('lib/speech/clips', { recursive: true }); const old = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) as Record<string, [string, number, string]> : {}, out: Record<string, [string, number, string]> = {}, recipe = JSON.stringify(RECIPES[pal]); let made = 0;
  for (const [kind, lines] of [['w', whole], ['o', openers], ['s', sounds]] as const) for (const { text, emotion } of lines) {
    const key = kind === 's' ? `~${emotion}` : clipKey(text), file = `${createHash('sha256').update(recipe + emotion + text + (/\bm{2,}|\bhm+|\baww/i.test(text) ? 'real sounds' : '') + 'clean 3').digest('hex').slice(0, 10)}.mp3`; if (out[key]) continue; if (old[key]?.[0] === file && fs.existsSync(`${dir}/${file}`)) { out[key] = old[key]!; continue; }
    const a = await say(RECIPES[pal], text, emotion); fs.writeFileSync(tmp, wav(level(a.samples, 0.14), a.rate)); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-af', 'aresample=44100', '-ac', '1', '-b:a', '64k', `${dir}/${file}`]); out[key] = [file, Math.round((a.samples.length / a.rate) * 1000), kind]; made++; if (made % 10 === 0) { console.log(pal, made); fs.writeFileSync(list, JSON.stringify({ ...old, ...out })); }
  }
  const keep = new Set(Object.values(out).map((c) => c[0])); for (const f of fs.readdirSync(dir)) if (f.endsWith('.mp3') && !keep.has(f)) fs.rmSync(`${dir}/${f}`); fs.writeFileSync(list, JSON.stringify(out)); console.log(pal, 'done:', Object.keys(out).length, 'clips,', made, 'new');
}
fs.rmSync(tmp, { force: true });
