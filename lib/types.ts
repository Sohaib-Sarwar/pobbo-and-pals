/** Shared vocabulary. This is the only list of emotions, pals and modes in the app. */
export const EMOTIONS = ['neutral', 'happy', 'excited', 'laughing', 'thinking', 'surprised', 'sad', 'sleepy', 'love'] as const;
export type Emotion = (typeof EMOTIONS)[number];
export const PAL_IDS = ['pobbo', 'ziggy', 'snoozle'] as const;
export type PalId = (typeof PAL_IDS)[number];
export const POSE_NAMES = ['idle', 'listening', 'thinking', 'speaking', 'sleeping'] as const;
export type Pose = (typeof POSE_NAMES)[number];
export const MODES = ['chat', 'story'] as const;
export type Mode = (typeof MODES)[number];

export interface Sentence { readonly emotion: Emotion; readonly text: string }
/** A sentence the server has checked. `sig` proves it came from us when the client sends it back as history. */
export interface SignedSentence extends Sentence { readonly turn: number; readonly index: number; readonly sig: string }
export type Turn = { readonly role: 'user'; readonly text: string } | { readonly role: 'assistant'; readonly sentences: readonly SignedSentence[] };

export type ChatEvent =
  | { readonly type: 'sentence'; readonly sentence: SignedSentence }
  | { readonly type: 'done'; readonly ttftMs: number | null; readonly model: string; readonly failover: boolean }
  | { readonly type: 'unavailable' };

export const isEmotion = (x: string): x is Emotion => (EMOTIONS as readonly string[]).includes(x);
