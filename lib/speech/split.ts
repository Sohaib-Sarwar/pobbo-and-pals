/** Cuts a long sentence at a natural pause, so the first part can be spoken while the rest is still being made. Words are never lost or changed. */
export function splitForSpeech(text: string, most = 11): string[] {
  const words = text.trim().split(/\s+/); if (words.length <= most) return [words.join(' ')]; let best = -1, score = Infinity;
  for (let i = 4; i <= words.length - 4; i++) { const pause = /[,;:–—]$/.test(words[i - 1]!) ? 0 : /^(and|but|so|because|when|while|then|or)$/i.test(words[i]!) ? 2 : Infinity, s = pause + Math.abs(i - words.length * 0.42) * 0.5; if (s < score) { score = s; best = i; } }
  if (best < 0) return [words.join(' ')]; return [words.slice(0, best).join(' '), ...splitForSpeech(words.slice(best).join(' '), most)];
}
/** Word times found by the lip sync. When the counts differ ("25" is two spoken words), fall back to an estimate. */
export function heardWords(text: string, heard: readonly number[] | undefined, seconds: number): number[] { const words = text.split(/\s+/), real = words.map((w) => /[\p{L}\p{N}]/u.test(w)); if (!heard || real.filter(Boolean).length !== heard.length) return wordTimes(text, seconds); let i = 0; return real.map((r) => heard[Math.min(heard.length - 1, r ? i++ : i)]!); }
/** When each word starts, in seconds. Longer words take longer, and a comma or full stop adds a breath. */
export function wordTimes(text: string, seconds: number): number[] { const words = text.split(/\s+/), w = words.map((x) => 1.6 + x.replace(/[^\p{L}\p{N}]/gu, '').length + (/[,;:]$/.test(x) ? 2.2 : /[.!?…]$/.test(x) ? 3 : 0)); if (w.length) w[w.length - 1] = 1.6 + words.at(-1)!.length; const all = w.reduce((a, b) => a + b, 0); let t = 0; return w.map((x) => { const at = t; t += (x / all) * seconds; return at; }); }
