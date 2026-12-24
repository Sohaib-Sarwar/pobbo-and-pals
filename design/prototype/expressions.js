// The one list of emotions, plus poses, reactions and the event table from the SRS.
// Every value is a target; springs in the rig do the movement, so any event can interrupt any other.
export const NEUTRAL = {
  lid: 58, lidSkew: 0, slant: 0, low: -64, browY: 0, browSkew: 0, browA: 0, gx: 0, gy: 0, pupil: 1,
  smile: 0.85, open: 0.3, mw: 0.95, round: 0, skew: 0, wob: 0, blush: 0.4,
  ear: 0, tilt: 0, turn: 0, nod: 0, sq: 0, hop: 0, roll: 0, spin: 0,
  hL: 'rest', hR: 'rest',
};

export const EMOTIONS = {
  neutral: {},
  happy: { lid: 50, low: -36, browY: 0.3, smile: 1, open: 0.5, mw: 1.1, blush: 0.75, ear: 0.25, sq: 0.015, tilt: 0.05, hL: 'low', hR: 'low' },
  excited: { lid: 66, low: -48, browY: 0.9, pupil: 1.15, smile: 1.05, open: 1, mw: 1.2, blush: 0.85, ear: 0.75, sq: 0.05, hop: 1, nod: -0.1, hL: 'up', hR: 'up' },
  laughing: { lid: 26, low: 24, browY: 0.55, smile: 1.1, open: 0.95, mw: 1.2, blush: 0.95, ear: 0.2, nod: -0.16, tilt: -0.07, sq: -0.03, shake: 1, hL: 'belly', hR: 'belly' },
  thinking: { lid: 44, low: -40, browY: 0.35, browSkew: 0.55, gx: 0.55, gy: 0.7, smile: 0.05, open: 0, mw: 0.5, skew: 0.25, blush: 0.3, ear: 0.15, tilt: 0.12, turn: 0.14, hL: 'rest', hR: 'chin' },
  surprised: { lid: 80, low: -82, browY: 1.15, pupil: 0.66, smile: 0, open: 0.62, mw: 0.42, round: 1, blush: 0.3, ear: 0.9, sq: 0.07, nod: -0.1, hL: 'out', hR: 'out' },
  sad: { lid: 20, slant: 0.42, low: -40, browY: 0.1, browA: 0.5, pupil: 1.22, gx: 0, gy: -0.4, smile: -0.75, open: 0, mw: 0.62, blush: 0.12, ear: -0.95, nod: 0.17, sq: -0.045, hL: 'front', hR: 'front' },
  sleepy: { lid: 9, slant: 0.24, low: -36, browY: 0.12, smile: 0.35, open: 0.02, mw: 0.7, blush: 0.5, ear: -0.55, tilt: 0.13, nod: 0.12, sq: -0.025, hL: 'rest', hR: 'rest' },
  love: { lid: 48, low: -32, browY: 0.4, browA: 0.18, pupil: 1.2, smile: 1, open: 0.12, mw: 0.95, blush: 1, ear: 0.1, tilt: -0.13, nod: 0.03, sparkle: 1, hL: 'chest', hR: 'chest' },
};

export const POSES = {
  idle: {},
  listening: { lid: 64, low: -62, browY: 0.45, pupil: 1.1, smile: 0.75, open: 0.12, ear: 1, nod: 0.09, tilt: 0.12, hL: 'rest', hR: 'ear' },
  thinking: EMOTIONS.thinking,
  speaking: {},
  sleeping: { lid: -24, low: -24, browY: 0.15, smile: 0.4, open: 0, mw: 0.6, blush: 0.6, ear: -0.8, nod: 0.24, tilt: 0.1, sq: -0.05, asleep: 1, hL: 'front', hR: 'front' },
};

const ease = (x) => { const k = Math.min(Math.max(x, 0), 1); return k * k * (3 - 2 * k); };
const bump = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));

/** Reactions are short timelines. t is seconds since they began; `at` is the best moment for a still. */
export const REACTIONS = {
  dizzy: { length: 2.4, at: 0.9, f: (t) => { const k = bump(t, 0, 0.15, 1.7, 2.4), a = t * 9; return { gx: Math.cos(a) * 0.9 * k, gy: Math.sin(a) * 0.9 * k, cross: k, lid: 58, low: -58, roll: Math.sin(t * 5.2) * 0.2 * k, tilt: Math.cos(t * 5.2) * 0.2 * k, smile: 0, open: 0.1, mw: 0.85, wob: 0.03 * k, browY: 0.5, browSkew: 0.7, ear: -0.4, hL: ['out', k], hR: ['out', k] }; } },
  sneeze: { length: 2.1, at: 1.16, f: (t) => { const up = bump(t, 0, 0.75, 0.95, 1.02), go = bump(t, 1.0, 1.06, 1.3, 1.8); return { nod: -0.32 * up + 0.42 * go, lid: 40 - 34 * up - 58 * go, low: -62 + 34 * up + 46 * go, browY: 0.9 * up - 0.3 * go, open: 0.55 * up + 0.7 * go, round: up, mw: 0.5 + 0.35 * go, smile: 0.1, sq: 0.09 * up - 0.13 * go, ear: 0.5 * up - 1.2 * go, hL: ['out', 0.35 * up + 0.9 * go], hR: ['mouth', up * 0.6 + go * 0.2], blush: 0.6 }; } },
  blush: { length: 2.2, at: 1.0, f: (t) => { const k = bump(t, 0, 0.2, 1.6, 2.2); return { blush: 0.4 + 1.1 * k, gx: -0.6 * k, gy: -0.5 * k, lid: 40 - 14 * k, low: -62 + 44 * k, smile: 0.9, open: 0.05, mw: 0.7, nod: 0.12 * k, tilt: 0.16 * k, hL: ['cheek', k], hR: ['cheek', k], browY: 0.3 }; } },
  mischievous: { length: 2.6, at: 1.0, f: (t) => { const k = bump(t, 0, 0.2, 2.1, 2.6); return { lid: 40 - 20 * k, lidSkew: 14 * k, low: -62 + 32 * k, browSkew: 0.95 * k, gx: 0.6 * k, smile: 0.6, skew: 0.42 * k, open: 0.05, mw: 0.95, turn: -0.16 * k, tilt: -0.08 * k, ear: 0.2 }; } },
  giggle: { length: 1.6, at: 0.6, f: (t) => { const k = bump(t, 0, 0.1, 1.1, 1.6); return { ...EMOTIONS.laughing, shake: k }; } },
  wave: { length: 2.4, at: 0.75, f: (t) => { const k = bump(t, 0, 0.25, 1.9, 2.4); return { ...EMOTIONS.happy, hR: ['up', k, Math.sin(t * 12) * 0.36 * k] }; } },
  stretch: { length: 2.0, at: 0.8, f: (t) => { const k = bump(t, 0, 0.55, 1.1, 1.7); return { lid: 40 - 56 * k, low: -62 + 48 * k, open: 0.75 * k, round: 0.6 * k, mw: 0.75, hL: ['up', k], hR: ['up', k], sq: 0.11 * k, nod: -0.16 * k, ear: 0.5 * k }; } },
  yawn: { length: 2.4, at: 1.0, f: (t) => { const k = bump(t, 0, 0.6, 1.4, 2.3); return { lid: 24 - 42 * k, low: -40 + 26 * k, open: 0.9 * k, round: 0.85 * k, mw: 0.62, smile: 0.1, nod: -0.2 * k, sq: 0.05 * k, browY: 0.6 * k, ear: -0.4, hR: ['mouth', k] }; } },
  shimmer: { length: 2.6, at: 1.5, f: (t) => { const go = bump(t, 0, 0.2, 0.9, 1.2), proud = bump(t, 1.0, 1.3, 2.2, 2.6); return { shake: go, lid: 58 - 70 * go + 6 * proud, low: -60 + 44 * go, sq: -0.05 * go + 0.05 * proud, browY: 0.8 * proud, smile: 0.7 + 0.4 * proud, open: 0.1 + 0.7 * proud, blush: 0.4 + 0.3 * proud, nod: 0.08 * go - 0.08 * proud, hL: [go > 0.02 ? 'chest' : 'out', Math.max(go, proud)], hR: [go > 0.02 ? 'chest' : 'out', Math.max(go, proud)] }; } },
  oops: { length: 2.4, at: 0.9, f: (t) => { const k = bump(t, 0, 0.2, 1.8, 2.4); return { lid: 48, low: -34, browY: 0.6 * k, browA: 0.35 * k, smile: 0.1, skew: 0.3 * k, mw: 0.7, open: 0.05, tilt: 0.17 * k, hL: ['shrug', k], hR: ['shrug', k], ear: -0.3 }; } },
};

/**
 * What the pal does for each event. `by` names the requirement. Steps run in order:
 * { pose } sets the state, { emotion } sets the face, { colour } repaints Ziggy, { react } plays a short reaction, `after` is a delay in seconds.
 */
export const EVENTS = [
  { id: 'wake', label: 'Tapped awake', by: 'FR-3.5', steps: [{ pose: 'idle', react: 'stretch' }, { after: 2, react: 'wave', emotion: 'happy' }] },
  { id: 'listen', label: 'Child starts talking', by: 'IR-2', steps: [{ pose: 'listening', emotion: 'neutral' }] },
  { id: 'think', label: 'Child stops talking', by: 'FR-1.4', steps: [{ pose: 'thinking' }] },
  { id: 'sadChild', label: 'Child says “I’m sad”', by: 'FR-5.5', steps: [{ pose: 'thinking', emotion: 'sad' }, { after: 1.4, pose: 'speaking', emotion: 'love' }] },
  { id: 'reply', label: 'Reply plays, sentence by sentence', by: 'FR-5.2', steps: [{ pose: 'speaking', emotion: 'surprised' }, { after: 1.6, emotion: 'happy' }, { after: 1.8, emotion: 'laughing' }, { after: 1.8, emotion: 'neutral', pose: 'idle' }] },
  { id: 'interrupt', label: 'Child interrupts', by: 'FR-6.1', steps: [{ pose: 'idle', emotion: 'surprised' }, { after: 0.5, pose: 'listening', emotion: 'neutral' }] },
  { id: 'copy', label: 'Copy me plays back', by: 'FR-7.1', steps: [{ pose: 'speaking', react: 'mischievous' }, { after: 2.4, pose: 'idle', react: 'giggle', emotion: 'happy' }] },
  { id: 'head', label: 'Head poked', by: 'FR-8.1', steps: [{ react: 'dizzy' }] },
  { id: 'belly', label: 'Belly tickled', by: 'FR-8.1', steps: [{ react: 'giggle' }] },
  { id: 'cheek', label: 'Cheek patted', by: 'FR-8.1', steps: [{ react: 'blush' }] },
  { id: 'nose', label: 'Nose booped', by: 'FR-8.1', steps: [{ react: 'sneeze' }] },
  { id: 'quiet30', label: 'Quiet for 30 s', by: 'FR-3.4', steps: [{ react: 'yawn', emotion: 'sleepy' }] },
  { id: 'quiet90', label: 'Quiet for 90 s', by: 'FR-3.5', steps: [{ pose: 'sleeping', emotion: 'neutral' }] },
  { id: 'offline', label: 'Internet or AI fails', by: 'FR-1.10', steps: [{ pose: 'idle', react: 'oops', emotion: 'neutral' }] },
  { id: 'colour', label: 'Child says “turn blue!”', by: 'FR-20.5', only: 'ziggy', steps: [{ pose: 'idle', react: 'shimmer', colour: 'blue' }, { after: 2.6, pose: 'speaking', emotion: 'excited' }, { after: 2, pose: 'idle', emotion: 'happy' }] },
  { id: 'colourAny', label: 'Child says “change your colour!”', by: 'FR-20.5', only: 'ziggy', steps: [{ pose: 'idle', react: 'shimmer', colour: 'rainbow' }, { after: 2.6, pose: 'speaking', emotion: 'laughing' }, { after: 2, pose: 'idle', emotion: 'happy' }] },
  { id: 'time', label: 'Play time is over', by: 'FR-14.3', steps: [{ react: 'yawn', emotion: 'sleepy' }, { after: 2.4, react: 'wave' }, { after: 2.4, pose: 'sleeping', emotion: 'neutral' }] },
];
