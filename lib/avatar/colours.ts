// Ziggy's colour change (FR-20.5). Runs in the browser, so it is instant and works even when the AI is unavailable.
export const COLOURS: Readonly<Record<string, string | null>> = { red: '#d8574c', orange: '#e58a3e', yellow: '#e6bd4c', green: null, blue: '#4f8ccb', purple: '#8d70bf', pink: '#e591ad', brown: '#9c7050', black: '#4d535c', white: '#eceee8', grey: '#9aa3a8', turquoise: '#46a9a4', rainbow: 'rainbow' };
const WORDS: Readonly<Record<string, string>> = { gray: 'grey', violet: 'purple', lilac: 'purple', teal: 'turquoise', aqua: 'turquoise', cyan: 'turquoise', gold: 'yellow', golden: 'yellow' };
const NAMES = [...Object.keys(COLOURS), ...Object.keys(WORDS)], ONE = new RegExp(`\\b(${NAMES.join('|')})\\b`, 'g');
const ASKS = /\b(turn|turned|turning|changed|be|become|change|changing|switch|go|make|paint|colou?r|colou?rs|into|show me|can you|could you|do)\b/, SELF = /\b(change|switch|new|different|another|other)\b.*\bcolou?rs?\b|\bcolou?rs?\b.*\b(change|switch)\b/;
const NOT = /\b(don'?t|do not|never|stop)\b/, ABOUT_OTHER = /\b(my|his|her|their|mum'?s|mom'?s|dad'?s|the|a|an)\s+(\w+\s+)?(is|are|was|were)\b|\b(i|we|they)\s+(like|love|have|had|saw|see)\b|\b(why|what|which|how|where)\b/;

/** What colour, if any, is the child asking for? Returns a colour name, 'surprise', or null. */
export function colourRequest(said: string): string | null {
  const t = said.toLowerCase().replace(/[‘’]/g, "'").replace(/[^\w\s']/g, ' ').replace(/\s+/g, ' ').trim(); if (!t || NOT.test(t)) return null;
  const found = t.match(ONE); if (!found) return SELF.test(t) ? 'surprise' : null;
  const last = found.at(-1)!, name = WORDS[last] ?? last; if (t.split(' ').length <= 3 && !ABOUT_OTHER.test(t)) return name;
  return ASKS.test(t) && !ABOUT_OTHER.test(t) ? name : null;
}
/** A colour that differs from the current one. */
export const surprise = (current: string | undefined, random: () => number = Math.random): string => { const pool = ['red', 'orange', 'yellow', 'blue', 'purple', 'pink', 'turquoise', 'rainbow'].filter((c) => c !== current); return pool[Math.floor(random() * pool.length)]!; };
