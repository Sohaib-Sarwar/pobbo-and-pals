/** Stands between the conversation and the live pal. Remembers what the pal should be doing, so a pal that loads late joins in mid-sentence. */
import { SHUT, type Mouth } from '../speech/mouth';
import type { Body } from '../state/conversation';
import type { Emotion, Pose } from '../types';
import type { Reaction } from './expressions';
import type { Pal } from './rig';

export class Actor implements Body {
  #mouth: (dt: number) => Mouth = () => SHUT; #pal: Pal | null = null; #pose: Pose = 'idle'; #face: Emotion = 'neutral'; #strength = 1; #colour = 'natural';
  attach(pal: Pal | null) { this.#pal = pal; if (!pal) return; pal.setPose(this.#pose); pal.setExpression(this.#face, this.#strength); if (this.#colour !== 'natural') pal.setColour(this.#colour); }
  pose(p: Pose) { this.#pose = p; this.#pal?.setPose(p); }
  face(e: Emotion, strength = 1) { this.#face = e; this.#strength = strength; this.#pal?.setExpression(e, strength); }
  react(r: Reaction) { this.#pal?.react(r); }
  /** Where the mouth shape comes from while speaking. */
  speakWith(mouth: (dt: number) => Mouth) { this.#mouth = mouth; }
  calm() { this.#pal?.calm(); }
  colour(name: string) { this.#colour = name; this.#pal?.setColour(name); }
  colourNow() { return this.#colour; }
  look(x: number, y: number) { this.#pal?.lookAt(x, y); }
  frame(dt: number) { const m = this.#mouth(dt); this.#pal?.setMouth(m.open, m.round, m.wide); this.#pal?.update(dt); }
}
