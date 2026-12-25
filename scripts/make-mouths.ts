/** Lines up every recording with its sounds, so the lips match. Run after make-audio. usage: VOICE_CACHE=<dir> npx tsx scripts/make-mouths.ts */
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
import { clipKey, recordedLines } from '../lib/pals/recorded'; import { PAL_IDS } from '../lib/types';
// @ts-expect-error plain JavaScript helpers shared with the browser worker
import { openSounds } from './voice-lib.mjs';
// @ts-expect-error see above
import { lipSync } from '../lib/speech/worker/lipsync.js';
const sounds = await openSounds() as (text: string) => Promise<string>, RATE = 24000;
for (const pal of PAL_IDS) {
  const list = JSON.parse(fs.readFileSync(`lib/speech/clips/${pal}.json`, 'utf8')) as Record<string, [string, number, string]>, { whole, openers, sounds: noises } = recordedLines(pal), out: Record<string, [string, number[]]> = {};
  for (const [lines, tiny] of [[[...whole, ...openers], false], [noises, true]] as const) for (const l of lines) { const clip = list[tiny ? `~${l.emotion}` : clipKey(l.text)]; if (!clip) continue; const name = clip[0].slice(0, -4); if (out[name]) continue; const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `public/audio/${pal}/${clip[0]}`, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-']), x = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), { track, words } = lipSync(x, RATE, await sounds(l.text)) as { track: Uint8Array; words: number[] }; out[name] = [Buffer.from(track).toString('base64'), words.map((w) => Math.round(w * 100) / 100)]; }
  fs.writeFileSync(`public/audio/${pal}/mouths.json`, JSON.stringify(out)); console.log(pal, Object.keys(out).length, 'mouths', Math.round(fs.statSync(`public/audio/${pal}/mouths.json`).size / 1024), 'KB');
}
