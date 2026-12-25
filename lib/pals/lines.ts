/** Words a pal can say without the AI: hello, colour changes, trouble and touch. Written by people, short, and safe to pre-record. */
import type { PalId, Sentence } from '../types';

const s = (emotion: Sentence['emotion'], text: string): Sentence => ({ emotion, text });
export const HELLO: Readonly<Record<PalId, readonly Sentence[]>> = {
  pobbo: [s('excited', "Hi! I'm Pobbo!"), s('happy', 'Tap the microphone and talk to me.')],
  ziggy: [s('excited', "Hey hey! I'm Ziggy!"), s('laughing', 'Say a colour, and watch me change.')],
  snoozle: [s('happy', "Hello. I'm Snoozle."), s('love', 'Come and sit with me, and tell me about your day.')],
};
/** Pals who have already said their name on this visit, so they do not say it twice. */
export const met = new Set<PalId>();
export const WAKE: Sentence = s('surprised', "Oh! You're back!");
export const BEDTIME: readonly Sentence[] = [s('sleepy', "I'm getting sleepy now."), s('love', "That was so much fun. Let's play again later!")];
export const PRETEND: Sentence = s('happy', "I'm a pretend friend, made with a computer.");
export const FUZZY: Sentence = s('surprised', 'Oops, my ears got fuzzy! Can you say that again?');
/** Used when no AI host answers. The child can still play. */
export const AWAY: readonly (readonly Sentence[])[] = [
  [s('surprised', 'Oh no, my thinking cap fell off!'), s('happy', 'Shall we play the copy game while I look for it?')],
  [s('thinking', 'Hmm, my head is full of clouds right now.'), s('happy', 'Can you tickle my tummy to wake me up?')],
];
export function colourLines(name: string): readonly Sentence[] {
  if (name === 'rainbow') return [s('laughing', "Whoa, I'm all the colours!"), s('love', 'Which one do you like best?')];
  if (name === 'natural' || name === 'green') return [s('happy', 'Back to my own green!'), s('excited', 'What colour is next?')];
  return [s('excited', `Ta-da! I'm ${name}!`), s('happy', `What else is ${name}?`)];
}
