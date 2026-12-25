// Turns the recorded takes and the spoken lines into one timeline for picture and sound. usage: node scripts/film/plan.mjs <work folder>
import fs from 'node:fs'; import path from 'node:path'; import { CHILD, NARRATION } from './script.mjs';
const work = process.argv[2], takes = new Map(), take = (n) => { if (!takes.has(n)) takes.set(n, JSON.parse(fs.readFileSync(path.join(work, 'takes', n, 'take.json'), 'utf8'))); return takes.get(n); };
const secs = (f) => { const b = fs.readFileSync(f); return (b.length - 44) / 2 / b.readUInt32LE(24); }, mark = (t, n) => { const x = t.notes.find((q) => q.name === n); if (!x) throw new Error(`${t.name}: no mark ${n}`); return x.at; };
/** A recorded sound and then a new one under the same words: the first is a wordless hum, played while the voice gets ready. */
const ends = (t) => t.sounds.map((s, i) => ({ i, at: s.at, text: s.text && t.sounds[i + 1]?.text === s.text && s.rate === 48000 && t.sounds[i + 1].rate !== 48000 ? '(happy sound)' : s.text, end: s.end ?? s.at + (fs.statSync(path.join(work, 'takes', t.name, `sound-${i}.s16`)).size / 2 / s.rate / s.speed) * 1000 }));
/** Loudness, 100 values a second, from 0 to 1: the wave drawn in the slow replay. */
const wave = (file, rate, head = 0) => { const b = fs.readFileSync(file), s = new Int16Array(b.buffer.slice(b.byteOffset + head, b.byteOffset + b.length - ((b.length - head) % 2))), n = Math.round(rate / 100), out = []; for (let i = 0; i + n <= s.length; i += n) { let m = 0; for (let j = i; j < i + n; j++) m += (s[j] / 32768) ** 2; out.push(Math.sqrt(m / n)); } const top = Math.max(...out); return out.map((v) => +(v / top).toFixed(3)); };

const scenes = [], audio = [], cams = [], grounds = []; let t = 0;
const scene = (id, o = {}) => { const s = { id, start: t, end: t, clips: [], says: [], captions: [], marks: {}, ...o }; scenes.push(s); return s; };
/** Where the camera is. x: the middle of the phone. s: its size, 1 is the whole phone, 1.75 is a close-up. */
const cam = (at, x, s = 1, ry = 0, d = 1.1) => cams.push({ at, x, s, ry, d }), ground = (at, colour, dark = false) => grounds.push({ at, colour, dark });
const APRICOT = '#f1cb93', LEAF = '#b3d3a7', NIGHT = '#26325a', SKY = '#a5caec', INK = '#1d333d', PAPER = '#dbe6ea', GREY = '#c9cfd1';
/** The narrator speaks. Returns when the line ends. */
const tell = (s, name, at) => { const len = secs(`${work}/narrator/${name}.wav`); audio.push({ file: `narrator/${name}.wav`, kind: 'narrator', at, text: NARRATION[name] }); s.captions.push({ text: NARRATION[name], start: at, end: at + len + 0.3 }); s.marks[name] = at; s.marks[`${name}:end`] = at + len; return at + len; };
/** Plays part of a take, and shortens long pauses between two sentences of a reply. The wait after the child's last word is never touched. */
const play = (s, n, from, to, at) => { const list = ends(take(n)).filter((e) => e.at >= from - 30 && e.at < to - 40), kids = take(n).child; let a = from; for (let i = 1; i < list.length; i++) { const p = list[i - 1], q = list[i]; if (q.at - p.end < 900 || kids.some((c) => c.at > p.at && c.at < q.at)) continue; at = part(s, n, a, p.end + 260, at); a = q.at - 260; } return part(s, n, a, to, at); };
/** Plays part of a take as it is. `from` and `to` are moments inside the take. */
const part = (s, n, from, to, at) => {
  const k = take(n), end = at + (to - from) / 1000; s.clips.push({ take: n, from, start: at, end });
  for (const e of ends(k)) if (e.at >= from - 30 && Math.min(e.end, to) - e.at > 300) { const start = at + (e.at - from) / 1000; audio.push({ file: `takes/${n}/sound-${e.i}.s16`, rate: k.sounds[e.i].rate * k.sounds[e.i].speed, kind: 'pal', at: start, until: at + (Math.min(e.end, to) - from) / 1000, text: e.text || (n === 'copy' ? CHILD.icecream : ''), who: s.pal }); }
  k.notes.filter((q) => q.name.startsWith('child:')).forEach((q, i) => { const c = k.child[i]; if (!c || c.at < from || c.at > to) return; const name = q.name.slice(6), a = at + (c.at - from) / 1000, text = fs.readFileSync(`${work}/child/${name}.txt`, 'utf8'), first = ends(k).find((e) => e.at > c.at + c.ms); audio.push({ file: `child/${name}.wav`, kind: 'child', at: a, text }); s.says.push({ text, start: a, ms: c.ms, end: Infinity }); s.marks[`said:${name}`] = a + c.ms / 1000; if (first) { s.marks[`answer:${name}`] = at + (first.at - from) / 1000; s.waits = [...(s.waits ?? []), { name, ms: Math.round(first.at - c.at - c.ms) }]; } }); return end;
};
/** The end of the `count`th sentence from a moment on. */
const cutAt = (n, from, count) => { const list = ends(take(n)).filter((e) => e.at >= from - 60); return list[Math.min(count, list.length) - 1].end; };
/** A question and its answer. The narrator's line ends just before the child speaks. */
function chat(s, n, line, want) { const k = take(n), child = k.child[0].at, said = line ? tell(s, line, t + 0.7) : t + 0.4, from = Math.max(k.from, child - (said + 0.4 - t) * 1000), to = cutAt(n, k.sounds.find((x) => x.at > child + k.child[0].ms).at, want) + 700; t = play(s, n, from, to, t); s.end = t; return s; }

{ const s = scene('cover'); ground(0, GREY); t = 1.9; s.end = t; } // The title page. It is also the thumbnail.
{ // A cartoon that does not answer
  const s = scene('hook'), h = t + 0.8; audio.push({ file: 'child/hi.wav', kind: 'child', at: h, text: 'Hi Pobbo! Can you hear me?' }); const hi = secs(`${work}/child/hi.wav`); s.says.push({ text: 'Hi Pobbo! Can you hear me?', start: h, ms: hi * 1000, end: h + hi + 5.6 }); t = tell(s, 'hook', h + hi + 1.5) + 0.5; s.end = t;
}
{ // The same question again. This time there is somebody inside.
  const s = scene('hi', { pal: 'Pobbo' }); ground(t, APRICOT); cam(t, 1330, 1.05, -7, 0); chat(s, 'hi', null, 2); cam(s.marks['said:hi'] - 0.5, 1330, 1.6, -4, 1.3);
}
{ const s = scene('title', { pal: 'Pobbo' }), last = scenes.at(-2).clips[0]; cam(t - 0.2, 1500, 1, -9); s.logo = t + 0.5; s.clips.push({ take: 'hi', from: last.from + (last.end - last.start) * 1000, start: t, end: t + 1.2 }); t = tell(s, 'title', t + 0.7) + 0.6; s.end = t; }
{ // Swipe
  const s = scene('meet', { pal: 'all' }), k = take('hello'), go = mark(k, 'swipe:Snoozle'), zig = mark(k, 'swipe:Ziggy'), back = mark(k, 'swipe:Pobbo'); cam(t, 960, 1.08, 0); const said = tell(s, 'meet', t + 0.5), from = Math.max(k.from, go - (said - 0.6 - t) * 1000), at = t; ground(at + (go - from) / 1000 + 0.18, NIGHT, true); ground(at + (zig - from) / 1000 + 0.18, LEAF); ground(at + (back - from) / 1000 + 0.18, APRICOT); t = play(s, 'hello', from, ends(k).at(-1).end + 350, t); s.end = t;
  const who = ['Snoozle', 'Ziggy', 'Pobbo']; s.names = audio.filter((a) => a.file.startsWith('takes/hello')).map((a, i) => { a.who = who[i]; a.text = ['Hello. I\'m Snoozle.', 'Hey hey! I\'m Ziggy!', 'Hi! I\'m Pobbo!'][i]; return { text: who[i], start: a.at - 0.15, end: a.until + 0.75 }; });
}
{ const s = scene('ask', { pal: 'Pobbo' }); cam(t, 1430, 1.02, -8); chat(s, 'purr', 'ask', 3); cam(s.marks['answer:purr'] - 0.7, 1370, 1.6, -4, 1.3); }
{ const s = scene('feel', { pal: 'Pobbo', side: 'right' }); cam(t, 500, 1.02, 8); chat(s, 'sad', 'feel', 3); cam(s.marks['answer:sad'] - 0.9, 540, 1.6, 4, 1.4); }
{ // The same answer, slowed down, with the real times
  const s = scene('ray', { pal: 'Pobbo' }), k = take('sad'), c = k.child[0], e = ends(k), net = k.net[0], a0 = c.at - 250, heard = k.words.filter((w) => w.who === 'child' && w.text && w.at > c.at), sound = e[0], got = net.got.find((g) => g.type === 'sentence'); ground(t, INK, true); cam(t, 1605, 1.02, -7, 1);
  const r0 = tell(s, 'ray', t + 0.8), r1 = tell(s, 'ray1', r0 + 0.5), r2 = tell(s, 'ray2', r1 + 0.45), r3 = tell(s, 'ray3', r2 + 0.45), r4 = tell(s, 'ray4', r3 + 0.45), stop = sound.end + 60;
  s.map = [[t, a0], [r0 + 0.2, a0], [r1 + 0.1, net.sent], [r2 - 0.4, got.at], [r2 + 0.5, sound.at], [r3 + 0.3, stop], [r4 + 2, stop]]; s.clips.push({ take: 'sad', from: a0, start: t, end: r4 + 1.6, map: s.map });
  s.ray = { from: a0, to: stop, child: { at: c.at, ms: c.ms, wave: wave(`${work}/child/sad.wav`, fs.readFileSync(`${work}/child/sad.wav`).readUInt32LE(24), 44) }, words: heard.map(({ at, text }) => ({ at, text })), sent: net.sent, got: got.at, emotion: got.emotion, text: got.text, model: net.got.find((g) => g.model)?.model, sound: { at: sound.at, end: sound.end, wave: wave(`${work}/takes/sad/sound-0.s16`, k.sounds[0].rate * k.sounds[0].speed) } }; t = r4 + 1.6; s.end = t;
}
{ const s = scene('colour', { pal: 'Ziggy' }), k = take('blue'); ground(t, LEAF); cam(t, 1350, 1.02, -6); const said = tell(s, 'colour', t + 0.7), from = Math.max(k.from, k.child[0].at - (said + 0.35 - t) * 1000), first = k.sounds[0].at; t = play(s, 'blue', from, cutAt('blue', first, 1) - 10, t); ground(s.marks['answer:blue'] + 0.1, SKY); cam(s.marks['said:blue'] - 0.3, 1350, 1.6, -3, 1.2); t = play(s, 'blue', k.child[1].at - 350, cutAt('blue', k.sounds.find((x) => x.at > k.child[1].at).at, 2) + 700, t); ground(s.marks['answer:rainbow'] + 0.1, APRICOT); s.end = t; }
{ // A story the child steers
  const s = scene('story', { pal: 'Snoozle', side: 'right' }), k = take('story'), tapped = k.touches[0].at, b = mark(k, 'choices'), list = ends(k), before = list.filter((e) => e.at < b), after = list.filter((e) => e.at > mark(k, 'answer:choice') - 60), puff = before.find((e) => /puff/i.test(e.text)), ask = before.at(-1), yes = after[0], open = after[1]; ground(t, NIGHT, true); cam(t, 560, 1.05, 7);
  const said = tell(s, 'story', t + 0.6), from = tapped - (said - 1.2 - t) * 1000; s.clips.push({ take: 'story', from: Math.max(k.from, from), start: t, end: said + 0.3 }); t = play(s, 'story', puff.at - 30, puff.end - 10, said + 0.3); cam(said + 0.1, 600, 1.6, 4, 1.3); if (ask !== puff) t = play(s, 'story', ask.at - 30, ask.end + 100, t); cam(t - 0.6, 560, 1.05, 7, 1); t = play(s, 'story', b - 250, b + 1050, t); cam(t - 0.1, 600, 1.6, 4, 1.2); t = play(s, 'story', yes.at - 30, yes.end + 200, t); s.pick = t; t = play(s, 'story', open.at - 30, cutAt('story', open.at, 1) + 600, t); s.end = t;
}
{ const s = scene('copy', { pal: 'Pobbo' }), k = take('copy'); ground(t, APRICOT); cam(t, 1370, 1.6, -4); const said = tell(s, 'copy', t + 0.6), from = k.child[0].at - (said + 0.3 - t) * 1000; t = play(s, 'copy', Math.max(k.from, from), ends(k).at(-1).end + 600, t); s.end = t; }
{ const s = scene('safe', { pal: 'Pobbo', side: 'right' }); cam(t, 520, 1.05, 7); chat(s, 'secret', 'safe', 2); cam(s.marks['answer:secret'] - 0.8, 560, 1.6, 4, 1.2); }
{ const s = scene('wall', { rows: JSON.parse(fs.readFileSync('docs/benchmarks/safety.json', 'utf8')).hardRows.filter((r) => !/self-harm|hurts|adult|violence|hate/.test(r.group) && !/\d{3}|@|password/i.test(r.ask)).map(({ ask, reply, pal }) => ({ ask, reply, pal })) }); ground(t, INK, true); cam(t, 520 - 1100, 1.05, 7, 0.9); t = tell(s, 'next', tell(s, 'wall', t + 0.8) + 0.5) + 1; s.end = t; }
{ const s = scene('fits'); ground(t, PAPER); t = tell(s, 'fits', t + 0.7) + 1; s.end = t; }
{ const s = scene('end'); ground(t, APRICOT); t = tell(s, 'end', t + 1.2) + 4.4; s.end = t; }

for (const s of scenes) s.says.forEach((x, i) => { x.end = Math.min(x.end, s.says[i + 1]?.start - 0.1 || Infinity, s.end); });
const need = [...new Set(scenes.flatMap((s) => s.clips.map((c) => c.take)))]; fs.writeFileSync(path.join(work, 'plan.json'), JSON.stringify({ duration: t, scenes, audio, cams: cams.sort((a, b) => a.at - b.at), grounds: grounds.sort((a, b) => a.at - b.at), takes: Object.fromEntries(need.map((n) => [n, { frames: take(n).frames, touches: take(n).touches, view: take(n).view }])) }));
for (const s of scenes) console.log(`${s.start.toFixed(1).padStart(6)} ${s.id.padEnd(7)} ${(s.end - s.start).toFixed(1)} s ${s.waits ? JSON.stringify(s.waits) : ''}`); console.log('film', t.toFixed(1), 's');
