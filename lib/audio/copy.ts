import { lipsAt, SHUT, type Mouth } from '../speech/mouth';
import { stretch, tidy } from './funny';
import { trackFromSound } from './mouthFromSound';

export interface CopyEvents { heard(): void; playing(): void; done(why: 'played' | 'quiet' | 'blocked'): void }
/** When the child is talking and when they have stopped. Adapts to the noise in the room. */
export class SpeechGate {
  #floor = 0.01; #voice = 0; #quiet = 0; started = false;
  /** Returns 'stop' once the child has spoken and then been quiet for 0.7 s. */
  push(level: number, dt: number): 'wait' | 'talking' | 'stop' {
    const loud = level > Math.max(0.018, this.#floor * 2.6); if (!loud) this.#floor += (level - this.#floor) * Math.min(1, dt * 2);
    if (loud) { this.#voice += dt; this.#quiet = 0; if (this.#voice > 0.12) this.started = true; } else { this.#quiet += dt; if (!this.started) this.#voice = 0; } return !this.started ? 'wait' : this.#quiet > 0.7 ? 'stop' : 'talking';
  }
}
/** Copy me: records in memory only, plays it back higher at the same speed, then forgets it (FR-7.1, FR-7.2). Nothing is uploaded. */
export class CopyMe {
  #ctx: AudioContext | null = null; #stream: MediaStream | null = null; #run = 0; #mouth: (() => Mouth) | null = null; level = 0;
  constructor(private readonly pitch = 1.45, private readonly maxSeconds = 8, private readonly waitSeconds = 7) {}
  mouth = (): Mouth => this.#mouth?.() ?? SHUT;
  async start(on: CopyEvents) {
    this.stop(); const run = ++this.#run, live = () => run === this.#run; let stream: MediaStream;
    try { this.#ctx ??= new AudioContext(); void this.#ctx.resume(); stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { if (live()) on.done('blocked'); return; }
    if (!live()) { stream.getTracks().forEach((t) => t.stop()); return; } this.#stream = stream;
    const ctx = this.#ctx, ear = ctx.createAnalyser(), source = ctx.createMediaStreamSource(stream), wave = new Float32Array((ear.fftSize = 1024)), gate = new SpeechGate(), parts: Blob[] = [], rec = new MediaRecorder(stream); source.connect(ear); rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.start(100);
    const began = performance.now(); let last = began, spokeAt = 0; const heard = await new Promise<boolean>((done) => { const tick = () => {
      if (!live()) return done(false); const now = performance.now(), dt = (now - last) / 1000; last = now; ear.getFloatTimeDomainData(wave); let sum = 0; for (const v of wave) sum += v * v; const rms = Math.sqrt(sum / wave.length); this.level = Math.min(1, rms * 7); const s = gate.push(rms, dt), t = (now - began) / 1000; if (gate.started && !spokeAt) { spokeAt = t; on.heard(); }
      if (s === 'stop' || (spokeAt && t - spokeAt > this.maxSeconds)) return done(true); if (!spokeAt && t > this.waitSeconds) return done(false); setTimeout(tick, 33); }; tick(); });
    const ended = new Promise<void>((r) => { rec.onstop = () => r(); }); if (rec.state !== 'inactive') rec.stop(); await ended; source.disconnect(); this.#release(); if (!live()) return; if (!heard) return on.done('quiet');
    let sound: AudioBuffer; try { sound = await ctx.decodeAudioData(await new Blob(parts, { type: rec.mimeType }).arrayBuffer()); } catch { on.done('quiet'); return; } if (!live()) return;
    const said = tidy(sound.getChannelData(0).slice(), sound.sampleRate, spokeAt), funny = stretch(said, sound.sampleRate, this.pitch), track = trackFromSound(said, sound.sampleRate), play = ctx.createBufferSource(), buffer = ctx.createBuffer(1, funny.length, sound.sampleRate); buffer.copyToChannel(funny, 0); play.buffer = buffer; play.playbackRate.value = this.pitch; play.connect(ctx.destination); const from = ctx.currentTime + 0.01; this.#mouth = () => lipsAt(track, ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) - from + 0.05); on.playing();
    play.onended = () => { this.#mouth = null; if (live()) on.done('played'); }; play.start(from); this.#cut = () => { play.onended = null; try { play.stop(); } catch { /* ended */ } this.#mouth = null; };
  }
  #cut: () => void = () => {};
  stop() { this.#run++; this.#cut(); this.#cut = () => {}; this.#release(); }
  close() { this.stop(); void this.#ctx?.close(); this.#ctx = null; }
  #release() { this.#stream?.getTracks().forEach((t) => t.stop()); this.#stream = null; this.level = 0; }
}
