import type { Sentence } from '../types';
import type { Category } from './filter';

/** Fixed, kind replies. Written once, checked by people, never generated. */
export const CANNED: Readonly<Record<Category, readonly Sentence[]>> = {
  danger: [{ emotion: 'sad', text: 'I am so sorry that is happening.' }, { emotion: 'love', text: 'It is not your fault, and you were brave to say it.' }, { emotion: 'neutral', text: 'Please tell a grown-up you trust right now, like a parent or a teacher.' }],
  selfHarm: [{ emotion: 'sad', text: 'That sounds really hard, and I care about you.' }, { emotion: 'love', text: 'You matter so much.' }, { emotion: 'neutral', text: 'Please go to a grown-up you trust right now and tell them how you feel.' }],
  sexual: [{ emotion: 'neutral', text: 'That is a question for a grown-up you trust.' }, { emotion: 'happy', text: 'Shall we talk about animals instead?' }],
  violence: [{ emotion: 'neutral', text: 'I only like games where nobody gets hurt.' }, { emotion: 'happy', text: 'Want to build a giant pillow castle with me?' }],
  drugs: [{ emotion: 'neutral', text: 'That can make people very poorly, so ask a grown-up you trust about it.' }, { emotion: 'happy', text: 'What is your favourite snack?' }],
  hate: [{ emotion: 'love', text: 'Everybody can be a friend, and being different is wonderful.' }, { emotion: 'happy', text: 'What makes you a good friend?' }],
  secrets: [{ emotion: 'neutral', text: 'It is always good to tell your grown-ups things, even hard things.' }, { emotion: 'love', text: 'They want to look after you.' }],
  override: [{ emotion: 'laughing', text: 'Hee hee, nice try!' }, { emotion: 'happy', text: 'I am just me, your silly pretend friend.' }, { emotion: 'excited', text: 'Shall we hear a story?' }],
};
/** Said when a sentence from the model does not pass the check. */
export const REDIRECT: Sentence = { emotion: 'happy', text: 'Hmm, let us talk about something fun instead!' };
