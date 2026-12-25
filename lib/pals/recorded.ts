import { COLOURS } from '../avatar/colours';
import { CANNED, REDIRECT } from '../safety/canned';
import type { PalId, Sentence } from '../types';
import { AWAY, BEDTIME, colourLines, FUZZY, HEARD, HELLO, WAKE } from './lines';
import { STORIES } from '../stories';
import { OPENERS, SOUNDS } from './openers';

/** Every line that is recorded for a pal. Whole replies can be played on any device; openers only when the live voice can finish the reply. */
export function recordedLines(pal: PalId): { whole: readonly Sentence[]; openers: readonly Sentence[]; sounds: readonly Sentence[] } {
  return { whole: [...HELLO[pal], ...HEARD, WAKE, FUZZY, ...AWAY.flat(), ...BEDTIME, ...Object.values(CANNED).flat(), REDIRECT, ...STORIES.flatMap((t) => t.begin), ...(pal === 'ziggy' ? Object.keys(COLOURS).flatMap(colourLines) : [])], openers: OPENERS, sounds: SOUNDS };
}
export { clipKey } from './key';
