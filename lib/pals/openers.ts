import type { Sentence } from '../types';

/** First words of a reply. Every pal has them recorded, so the voice starts the moment the AI has chosen one (FR-1.11). */
export const OPENERS: readonly Sentence[] = [
  { emotion: 'surprised', text: 'Ooh, I love that question!' }, { emotion: 'surprised', text: 'Wow, really?' }, { emotion: 'surprised', text: 'Oh my goodness!' }, { emotion: 'excited', text: 'Yay, that is amazing!' }, { emotion: 'excited', text: 'That is so cool!' }, { emotion: 'excited', text: 'Yes, let us do it!' }, { emotion: 'excited', text: 'I am so proud of you!' },
  { emotion: 'happy', text: 'Hi there, friend!' }, { emotion: 'happy', text: 'I am so happy you asked!' }, { emotion: 'happy', text: 'That sounds lovely!' }, { emotion: 'happy', text: 'I know this one!' }, { emotion: 'laughing', text: 'Hee hee, that is so funny!' }, { emotion: 'laughing', text: 'Ha ha, you are silly!' }, { emotion: 'laughing', text: 'I have a good joke!' },
  { emotion: 'sad', text: 'Oh no, I am so sorry.' }, { emotion: 'sad', text: 'Aww, that sounds hard.' }, { emotion: 'love', text: 'I am right here with you.' }, { emotion: 'love', text: 'Aww, that is so sweet!' }, { emotion: 'love', text: 'I love that!' }, { emotion: 'love', text: 'You are so kind.' }, { emotion: 'thinking', text: 'Hmm, let me think.' }, { emotion: 'thinking', text: 'Hmm, that is a tricky one.' }, { emotion: 'sleepy', text: 'Mmm, that makes me sleepy.' }, { emotion: 'neutral', text: 'Thank you for telling me.' },
];
/** Tiny sounds that fill the moment before a sentence that is still being made. */
export const SOUNDS: readonly Sentence[] = [{ emotion: 'surprised', text: 'Ooh!' }, { emotion: 'excited', text: 'Yay!' }, { emotion: 'happy', text: 'Mm-hmm!' }, { emotion: 'laughing', text: 'Hee hee!' }, { emotion: 'sad', text: 'Aww.' }, { emotion: 'love', text: 'Aww!' }, { emotion: 'thinking', text: 'Hmm.' }, { emotion: 'sleepy', text: 'Mmm.' }, { emotion: 'neutral', text: 'Okay!' }];
