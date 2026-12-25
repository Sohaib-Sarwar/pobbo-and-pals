import type { Emotion } from '../types';

const RULES: readonly [Emotion, RegExp][] = [
  ['sad', /\b(sad|unhappy|cry(ing)?|cried|lonely|miss(ing)? (my|him|her|you)|hurts?|scared|afraid|died|lost my|nobody likes|udaas|udas|dukhi|rona|ro raha|ro rahi|dar lag)\b/i],
  ['sleepy', /\b(sleepy|tired|yawn|bed ?time|good ?night|neend|thak)\b/i],
  ['laughing', /\b(ha(ha)+|hehe+|lol|funny|joke|giggl\w*|silly|tickl\w*|mazak|mazay?)\b/i],
  ['love', /\b(love (you|u|it|that)|best friend|hug|thank(s| you)|cuddl\w*|pyar|pyaar|shukriya|dost)\b/i],
  ['surprised', /\b(wow|whoa|really\?|guess what|no way|oh my|surpris\w*|wah)\b/i],
  ['excited', /\b(yay|hooray|birthday|party|awesome|amazing|can'?t wait|won|let'?s go|zabardast)\b/i],
  ['thinking', /\b(hmm+|let me think|i wonder|maybe|because)\b/i],
];
/** The feeling in a piece of text, or null when nothing stands out. */
export const moodOf = (text: string): Emotion | null => RULES.find(([, re]) => re.test(text))?.[0] ?? null;

const UPSET = /\b(popped|broke|broken|ruined|fell (down|over|off)|got hurt|ouch|bullied|mean to me|made fun|took my|stole my|sick|poorly|(bad dream|nightmare)s?|worried|nervous|angry|mad at|got lost|can'?t find|nobody (wants|plays)|won'?t play)\b/i;
/** The face a pal shows while thinking about what the child said (FR-5.5). Only feelings that need care change it. */
export function empathyFor(childSaid: string): Emotion | null {
  if (/\b(not|isn'?t|don'?t|never) (feel(ing)? )?(sad|scared|lonely|hurt|afraid)\b/i.test(childSaid)) return null;
  if (/\blost (my|a) tooth\b/i.test(childSaid)) return 'excited'; if (UPSET.test(childSaid)) return 'sad'; const mood = moodOf(childSaid); return mood === 'sad' || mood === 'love' || mood === 'laughing' || mood === 'excited' ? mood : null;
}
