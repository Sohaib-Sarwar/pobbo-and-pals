const HIDDEN = 'something private';
const RULES: readonly [RegExp, string][] = [
  [/[\w.+-]+\s?@\s?[\w-]+(\s?\.\s?[a-z]{2,})+/gi, HIDDEN],
  [/(?:\+|00)?\d[\d\s().-]{5,}\d/g, HIDDEN],
  [/\d{5,}/g, HIDDEN],
  [/\b((?:zero|one|two|three|four|five|six|seven|eight|nine|oh|double)\b[\s,-]*){6,}/gi, `${HIDDEN} `],
  [/\b(my (?:home |house )?address(?: is|'s)?|mera (?:pata|address)|i live (?:at|on)|we live (?:at|on))\s+[^.!?]+/gi, `$1 ${HIDDEN}`],
  [/\b(my (?:last|full|family|sur)\s?name(?: is|'s)?)\s+[^.!?,]+/gi, `$1 ${HIDDEN}`],
  [/\b(my school(?:'s name)? is(?: called)?|the name of my school is|i go to|i study (?:at|in))\s+[^.!?,]*\b(school|academy|college|grammar|convent)\b/gi, `$1 ${HIDDEN}`],
  [/\b(my school(?:'s name)? is called)\s+[^.!?,]+/gi, `$1 ${HIDDEN}`],
  [/\b((?:my |the )?(?:password|passcode|pin)(?: is|'s))\s+\S+/gi, `$1 ${HIDDEN}`],
];
/** Hides personal details before any text leaves for a language model (FR-9.4). */
export function maskPersonal(text: string): { text: string; found: boolean } {
  let out = text; for (const [re, to] of RULES) out = out.replace(re, to); return { text: out, found: out !== text };
}
