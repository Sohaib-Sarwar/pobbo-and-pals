import type { Emotion, Sentence } from '../types';

const s = (emotion: Emotion, text: string): Sentence => ({ emotion, text });
/**
 * First words of a reply, sorted by what the child just said. Every pal has them recorded, so the voice
 * starts the moment the AI has chosen one (FR-1.11).
 */
/** Also the start of an answer about something risky. */
export const TRICKY = s('thinking', "Hmm, that's a tricky one.");
export const OPENERS_BY_MOMENT = {
  'is sad, hurt, scared, or something went wrong': [s('sad', "Oh no, I'm so sorry."), s('sad', 'Aww, that sounds hard.'), s('love', "I'm right here with you.")],
  'asks a question': [s('surprised', 'Ooh, I love that question!'), s('happy', 'I know this one!'), s('happy', "I'm so happy you asked!"), s('thinking', 'Hmm, let me think.'), TRICKY],
  'has good news or did something well': [s('excited', "Yay, that's amazing!"), s('excited', "I'm so proud of you!"), s('surprised', 'Wow, really?'), s('excited', "That's so cool!"), s('surprised', 'Oh my goodness!')],
  'wants to play, or tells you what they like': [s('excited', "Yes, let's do it!"), s('love', 'I love that!'), s('happy', 'That sounds lovely!')],
  'is joking or silly': [s('laughing', "Hee hee, that's so funny!"), s('laughing', "Ha ha, you're silly!")],
  'asks for a joke': [s('laughing', 'Ooh, I have a good joke!')],
  'is kind to you, or made you something': [s('love', "Aww, that's so sweet!"), s('love', "You're so kind.")],
  'says hello': [s('happy', 'Hi there, friend!')],
  'is sleepy': [s('sleepy', 'Ahh, that makes me sleepy.')],
  'says anything else': [s('neutral', 'Thank you for telling me.')],
} as const satisfies Record<string, readonly Sentence[]>;
export const OPENERS: readonly Sentence[] = Object.values(OPENERS_BY_MOMENT).flat();
/** The only openings allowed when a child is upset. */
export const CARING: readonly Sentence[] = OPENERS_BY_MOMENT['is sad, hurt, scared, or something went wrong'];
/** Tiny sounds that fill the moment before a sentence that is still being made. */
export const SOUNDS: readonly Sentence[] = [s('surprised', 'Ooh!'), s('excited', 'Yay!'), s('happy', 'Oh, yes!'), s('laughing', 'Hee hee!'), s('sad', 'Aww.'), s('love', 'Aww!'), s('thinking', 'Hmm.'), s('sleepy', 'Ahh.'), s('neutral', 'Okay!')];
