/** When the child is talking and when they have stopped. Adapts to the noise in the room. */
export class SpeechGate {
  #floor = 0.01; #voice = 0; #quiet = 0; started = false; loud = false;
  /** Returns 'stop' once the child has spoken and then been quiet for 0.7 s. */
  push(level: number, dt: number): 'wait' | 'talking' | 'stop' {
    const loud = (this.loud = level > Math.max(0.018, this.#floor * 2.6)); if (!loud) this.#floor += (level - this.#floor) * Math.min(1, dt * 2);
    if (loud) { this.#voice += dt; this.#quiet = 0; if (this.#voice > 0.12) this.started = true; } else { this.#quiet += dt; if (!this.started) this.#voice = 0; } return !this.started ? 'wait' : this.#quiet > 0.7 ? 'stop' : 'talking';
  }
}
