// Writes the film's subtitles from the timeline. usage: node scripts/film/subtitles.mjs <work folder> <out.vtt>
import fs from 'node:fs';
const [work, out] = process.argv.slice(2), plan = JSON.parse(fs.readFileSync(`${work}/plan.json`, 'utf8')), stamp = (s) => new Date(Math.max(0, s) * 1000).toISOString().slice(11, 23), secs = (f) => { const b = fs.readFileSync(f); return (b.length - 44) / 2 / b.readUInt32LE(24); };
const WHO = { narrator: 'Narrator', child: 'Child' }, cues = plan.audio.map((a) => { if (!a.text) throw new Error(`no words for ${a.file}`); return { at: a.at, end: a.until ?? a.at + secs(`${work}/${a.file}`), who: WHO[a.kind] ?? a.who, text: a.text }; }).sort((a, b) => a.at - b.at);
for (let i = cues.length - 1; i > 0; i--) if (cues[i].text === cues[i - 1].text && cues[i].who === cues[i - 1].who) { cues[i - 1].end = cues[i].end; cues.splice(i, 1); } // a long sentence is spoken in two parts
cues.forEach((c, i) => { c.end = Math.max(c.at + 0.8, c.end + 0.3); const next = cues[i + 1]; if (next && c.end > next.at) c.end = Math.max(c.at + 0.3, next.at - 0.02); });
fs.writeFileSync(out, `WEBVTT\n\n${cues.map((c, i) => `${i + 1}\n${stamp(c.at)} --> ${stamp(c.end)}\n<v ${c.who}>${c.text}`).join('\n\n')}\n`); console.log(cues.length, 'subtitles');
