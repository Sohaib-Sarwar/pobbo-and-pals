/** The live pal. Film-quality art sits on relief surfaces; face, arms, ears and colour are computed every frame. Knows nothing about the page. */
import * as THREE from 'three';
import type { Emotion, PalId, Pose } from '../types';
import { COLOURS } from './colours';
import { FACES, NEUTRAL, POSES, REACTIONS, type Face, type Hand, type Look, type Reaction } from './expressions';
import type { Elbow, HandSpot, PalDef } from './pals';
import { FRAGMENT, VERTEX } from './shader';

const D = Math.PI / 180, { lerp, clamp, smoothstep: smooth } = THREE.MathUtils, ARM_STEPS = 14;
const ARM_KEYS = ['hLa', 'hLb', 'hLf', 'hRa', 'hRb', 'hRf'] as const;
type ArmKey = (typeof ARM_KEYS)[number]; type Key = keyof Face | ArmKey; type Values = Record<Key, number>; type Side = 'hL' | 'hR';
const BODY = new Set<Key>(['tilt', 'turn', 'nod', 'sq', 'roll']), ARMS = new Set<Key>(ARM_KEYS);
const U = <T>(value: T) => ({ value }), V2 = (x = 0, y = 0) => U(new THREE.Vector2(x, y)), V4 = (x = 0, y = 0, z = 0, w = 0) => U(new THREE.Vector4(x, y, z, w)), F = (x = 0) => U(x);
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

interface Layer { name: string; file: string; x: number; y: number; w: number; h: number; cols: number; rows: number; z: number[]; order: number; pivot?: [number, number]; hand?: [number, number] }
interface Arm { s: -1 | 1; S0: THREE.Vector2; H0: THREE.Vector2; L: number; rest: number; S: { value: THREE.Vector2 }; E: THREE.Vector2; H: THREE.Vector2; arm: { value: THREE.Vector4 }; away: { value: number }; inward: { value: THREE.Vector2 }; over: number }
type Triple = [number, number, number];

let layers: Promise<Record<PalId, Layer[]>> | undefined, known: Record<PalId, Layer[]> | undefined; const textures = new Map<string, Promise<THREE.Texture>>(), ready = new Map<string, THREE.Texture>();
/** Loads the art for one pal; a second call costs nothing. */
export async function loadPal(id: PalId): Promise<void> {
  layers ??= fetch('/pals/pals.json').then((r) => { if (!r.ok) throw new Error('pals.json'); return r.json() as Promise<Record<PalId, Layer[]>>; }); known = await layers;
  await Promise.all(known[id].map(({ file }) => { let t = textures.get(file); if (!t) { t = new THREE.TextureLoader().loadAsync(`/pals/${file}`).then((x) => { x.colorSpace = THREE.NoColorSpace; x.premultiplyAlpha = true; x.anisotropy = 8; x.minFilter = THREE.LinearMipmapLinearFilter; ready.set(file, x); return x; }); textures.set(file, t); } return t; }));
}

function surface({ x, y, w, h, cols, rows, z }: Layer): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(x + (i / cols) * w, y - (j / rows) * h, (z[j * (cols + 1) + i] ?? 0) / 1000); uv.push(i / cols, 1 - j / rows); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(index);
}

export interface Step { readonly after?: number; readonly pose?: Pose; readonly emotion?: Emotion; readonly react?: Reaction; readonly colour?: string }

export class Pal {
  readonly root = new THREE.Group(); lift = 0; colour = 'natural'; still = false;
  #pose: Pose = 'idle'; #emotion: Emotion = 'neutral'; #strength = 1; #reaction: { def: (typeof REACTIONS)[Reaction]; t: number; frozen?: boolean } | null = null; #mouth = { open: 0, round: 0, wide: 0 }; #look = { x: 0, y: 0 }; #queue: { step: Step; wait: number }[] = [];
  #v: Values; #vel: Values; #t = Math.random() * 9; #nextBlink = 1.5; #blink = 0; #sway = { a: 0, v: 0 };
  readonly #arms: readonly [Arm, Arm]; readonly #elbow: Elbow; readonly #hands: Record<string, HandSpot>; readonly #u; readonly #parts: Record<string, { uRot: { value: number }; uCurl: { value: number } }> = {};

  constructor(readonly id: PalId, readonly def: PalDef) {
    const own = known?.[id]; if (!own) throw new Error('call loadPal first');
    const d = def, e = d.eyes, m = d.mouth, layer = (n: string) => own.find((l) => l.name === n)!;
    const arm = (s: -1 | 1): Arm => { const l = layer(s < 0 ? 'armL' : 'armR'), S0 = new THREE.Vector2(...l.pivot!), H0 = new THREE.Vector2(...l.hand!); return { s, S0, H0, L: S0.distanceTo(H0), rest: Math.atan2(s * (H0.x - S0.x), S0.y - H0.y), S: V2(), E: new THREE.Vector2(), H: new THREE.Vector2(), arm: V4(0, 0, 1, 0), away: F(), inward: V2(), over: 0 }; };
    this.#arms = [arm(-1), arm(1)]; this.#elbow = { at: 0.5, band: 0.3, r: 0.17, slide: 0.13, inset: 0, ...d.elbow };
    this.#u = {
      uHead: U(new THREE.Vector3()), uBodyTurn: F(), uSq: F(), uRoll: F(), uNeck: V2(d.neck, d.neckBand), uBump: V4(0, d.muzzle.y, d.muzzle.r, d.muzzle.amt), uDangle: F(),
      uEyeL: V4(e.cx - e.x, e.y, e.rx, e.ry), uEyeR: V4(e.cx + e.x, e.y, e.rx, e.ry), uLidL: V4(), uLidR: V4(), uGazeL: V4(), uGazeR: V4(), uIris0: U(rgb(e.iris[0])), uIris1: U(rgb(e.iris[1])), uIris2: U(rgb(e.iris[2])),
      uBrow: V4(e.cx, d.brow.y, d.brow.w, d.brow.t), uBrowX: F(d.brow.x), uBrowPose: V4(), uBrowTone: U(new THREE.Vector3(...d.brow.tone)), uNose: V4(e.cx, d.nose.y, d.nose.rx, d.nose.ry), uNoseTone: U(rgb(d.nose.color)),
      uMouthAt: V2(e.cx, m.y), uMouth: V4(), uMouthMore: V2(), uLine: U(rgb(m.line)), uCheek: V4(d.cheeks.x, d.cheeks.y, d.cheeks.rx, d.cheeks.ry), uCheekTone: U(rgb(d.cheeks.color)), uBlush: F(),
      uFrom: V4(), uTo: V4(), uSweep: F(1), uTime: F(), uArmA: V4(), uArmB: V4(), uArmC: V4(), uArmOver: V2(), uTuck: V2(), uTrim: V4(...(d.trim ?? [9, 9, 0, 0])),
    };
    const defines = { ...(d.nose.dots && { NOSTRILS: 1 }), ...(d.colours && { SKIN: 1 }), ...(d.dangle && { HAT: 1 }) };
    for (const l of own) {
      const a = l.name === 'armL' ? this.#arms[0] : l.name === 'armR' ? this.#arms[1] : null, part = { uRot: F(), uCurl: F() };
      const uniforms = { ...this.#u, ...part, map: U(ready.get(l.file)!), uPerUnit: F(1 / l.h), uPivot: V2(...(l.pivot ?? [0, 0])), ...(a && { uS: a.S, uArm: a.arm, uElbow: V2(this.#elbow.at, this.#elbow.band), uGirth: F(this.#elbow.r), uAway: a.away, uIn: a.inward, uS0: U(a.S0), uH0: U(a.H0) }) };
      const mesh = new THREE.Mesh(surface(l), new THREE.ShaderMaterial({ defines: { ...defines, ...(l.name === 'body' ? { FACE: 1 } : a ? { ARM: 1 } : { SWING: 1 }) }, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
      mesh.renderOrder = l.order; mesh.frustumCulled = false; this.root.add(mesh); this.#parts[l.name] = part;
    }
    // Where hands go. { a, b }: shoulder angle from hanging down, and elbow bend, in degrees. { x, y }: a spot to touch, solved each frame.
    const { S0, rest } = this.#arms[1], sy = S0.y, r = rest / D;
    this.#hands = { rest: { a: r, b: 0 }, low: { a: r + 6, b: 22 }, out: { a: 74, b: 50 }, up: { a: 114, b: 34 }, shrug: { a: 56, b: 34 }, talk: { a: 48, b: 46 }, front: { x: 0.2, y: sy - 0.52 }, belly: { x: 0.24, y: sy - 0.4 }, chest: { x: 0.15, y: sy - 0.2 }, chin: { x: 0.16, y: m.y - m.w * 1.25 }, cheek: { x: d.cheeks.x - 0.02, y: d.cheeks.y - 0.12 }, mouth: { x: 0.08, y: m.y - 0.04 }, ear: { x: d.earAt[0], y: d.earAt[1], fold: 1 }, ...d.hands };
    this.#v = this.#zero(); this.#vel = this.#zero(); this.#v = { ...this.#target() };
  }
  #zero(): Values { return { ...NEUTRAL, cross: 0, sparkle: 0, asleep: 0, shake: 0, ...Object.fromEntries(Object.keys(NEUTRAL).map((k) => [k, 0])), hLa: 0, hLb: 0, hLf: 0, hRa: 0, hRb: 0, hRf: 0 } as Values; }

  // ---- inputs (IR-16)
  get pose() { return this.#pose; }
  setPose(p: Pose) { this.#pose = p; }
  setExpression(name: Emotion, strength = 1) { this.#emotion = name; this.#strength = clamp(strength, 0, 1); }
  setMouth(open: number, round = 0, wide = 0) { this.#mouth = { open: clamp(open, 0, 1), round: clamp(round, 0, 1), wide: clamp(wide, 0, 1) }; }
  react(name: Reaction) { this.#reaction = { def: REACTIONS[name], t: 0 }; }
  /** Ends a reaction early, so an old wave or giggle never covers the face a new sentence needs. */
  calm() { this.#reaction = null; this.#queue = []; }
  lookAt(x: number, y: number) { this.#look = { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }; }
  /** Colour change (FR-20.5). `name` is a key of COLOURS or 'natural'. Spreads over the skin from the belly. */
  setColour(name: string): boolean { if (!this.def.colours) return false; const { uFrom, uTo, uSweep } = this.#u, c = COLOURS[name]; uFrom.value.copy(uTo.value); if (c === 'rainbow') uTo.value.set(1, 1, 1, 2); else if (c) { const v = rgb(c); uTo.value.set(v.x, v.y, v.z, 1); } else uTo.value.set(0, 0, 0, 0); uSweep.value = this.still ? 1 : 0; this.colour = c ? name : 'natural'; return true; }
  play(steps: readonly Step[]) { this.#queue = steps.map((step) => ({ step, wait: step.after ?? 0 })); }
  /** Freeze on the held version of the current face, for still pictures. */
  settle(reaction?: Reaction) { this.still = true; this.#u.uSweep.value = 1; if (reaction) this.#reaction = { def: REACTIONS[reaction], t: REACTIONS[reaction].at, frozen: true }; for (let i = 0; i < 240; i++) this.update(1 / 60); }
  dispose() { this.root.traverse((o) => { if (o instanceof THREE.Mesh) { (o.geometry as THREE.BufferGeometry).dispose(); (o.material as THREE.Material).dispose(); } }); }

  #target(): Values {
    const drowsy = this.def.eyes.drowsy ?? 0, rest = this.#arms[1].rest, a: Values = { ...NEUTRAL, ...this.def.temper, cross: 0, sparkle: 0, asleep: 0, shake: 0, hLa: rest, hLb: 0, hLf: 1, hRa: rest, hRb: 0, hRf: 1 }; a.lid -= drowsy;
    const place = (side: Side, hand: Hand, k: number) => { // weights blend angles, so a half-raised arm is still a whole arm; the third value swings the forearm
      const [name, w = 1, swing = 0] = typeof hand === 'string' ? [hand] : hand, h = this.#hands[name]!, t: Triple = 'x' in h ? this.#reach(this.#arms[side === 'hL' ? 0 : 1], h) : [h.a * D, h.b * D, h.f ?? 1], [ka, kb, kf] = [`${side}a`, `${side}b`, `${side}f`] as [ArmKey, ArmKey, ArmKey];
      a[ka] = lerp(a[ka], t[0], k * w); a[kb] = lerp(a[kb], t[1], k * w) + swing; a[kf] = lerp(a[kf], t[2], k * w);
    };
    const mix = (look: Look, k: number) => { for (const [key, to] of Object.entries(look) as [keyof Look, number | Hand][]) { if (key === 'hL' || key === 'hR') place(key, to as Hand, k); else a[key] = lerp(a[key], to as number, k); } };
    mix(POSES[this.#pose], 1); if (this.#emotion !== 'neutral' && this.#pose !== 'sleeping') { mix(FACES[this.#emotion], this.#strength); a.lid -= drowsy * 0.35; }
    if (this.#reaction) mix(this.#reaction.def.f(this.#reaction.t), 1);
    if (this.#pose === 'speaking' && !this.#reaction && !this.still && ['neutral', 'happy', 'thinking', 'sleepy'].includes(this.#emotion)) { const s = this.#t * 1.1, one = smooth(Math.sin(s), 0.1, 0.8), two = smooth(-Math.sin(s), 0.1, 0.8), beat = Math.sin(this.#t * 5.3) * 0.16; place('hR', ['talk', 1, beat * one], one * 0.8); place('hL', ['talk', 1, beat * two], two * 0.8); }
    if (this.#pose === 'speaking') { a.open = Math.max(a.open * 0.15, this.#mouth.open); a.round = this.#mouth.round; a.mw *= 1 - 0.3 * this.#mouth.round + 0.12 * this.#mouth.wide; a.nod -= this.#mouth.open * 0.03; }
    if (['idle', 'listening', 'speaking'].includes(this.#pose) && !this.#reaction && !this.still) { a.gx += this.#look.x * 0.6; a.gy += this.#look.y * 0.5; a.turn += this.#look.x * 0.2; a.nod -= this.#look.y * 0.09; }
    return a;
  }

  update(seconds: number) {
    const dt = clamp(seconds, 0, 0.1); this.#t += dt; if (dt === 0) return;
    const q = this.#queue[0]; if (q && (q.wait -= dt) <= 0) { this.#queue.shift(); const s = q.step; if (s.pose) this.setPose(s.pose); if (s.emotion) this.setExpression(s.emotion); if (s.react) this.react(s.react); if (s.colour) this.setColour(s.colour); }
    if (this.#reaction && !this.#reaction.frozen && (this.#reaction.t += dt) > this.#reaction.def.length) this.#reaction = null;
    const a = this.#target(), v = this.#v, vel = this.#vel, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps; // small fixed steps keep the springs stable on slow devices
    for (const k of Object.keys(v) as Key[]) {
      const isArm = ARMS.has(k), isBody = BODY.has(k), w = k === 'ear' ? 13 : isArm ? (k[2] === 'a' ? 13 : 11) : isBody ? 15 : k === 'open' || k === 'round' ? 45 : 19, z = k === 'ear' ? 0.32 : isArm ? 0.74 : isBody ? 0.55 : 1;
      for (let i = 0; i < steps; i++) { vel[k] += ((a[k] - v[k]) * w * w - 2 * z * w * vel[k]) * h; v[k] += vel[k] * h; }
    }
    const s = this.#sway; for (let i = 0; i < steps; i++) { s.v += (-s.a * 60 - s.v * 4 - (vel.tilt + vel.turn * 0.7 + vel.sq * 1.5) * 9) * h; s.a = clamp(s.a + s.v * h, -0.5, 0.5); }
    this.#apply(dt);
  }

  /** The same bend as the vertex shader, for points that hang off the body. */
  #bend(x: number, y: number, z = 0.1): [number, number] {
    const u = this.#u, n0 = u.uNeck.value, h = smooth(y, n0.x - n0.y, n0.x + n0.y), a = -u.uHead.value.z * h; let qx = x * Math.cos(a) - (y - n0.x) * Math.sin(a), qy = x * Math.sin(a) + (y - n0.x) * Math.cos(a);
    const t = u.uBodyTurn.value + u.uHead.value.y * h, n = u.uHead.value.x * h; qx = qx * lerp(1, Math.cos(t), 0.6) + z * Math.sin(t); qy = qy * lerp(1, Math.cos(n), 0.6) - z * Math.sin(n) + n0.x;
    qx *= 1 - u.uSq.value * 0.55; qy *= 1 + u.uSq.value; return [qx + u.uRoll.value * qy, qy];
  }
  /** The arm's centre line: two bones with a soft elbow. Its length never changes. Same sum as the vertex shader. */
  #curve(arm: Arm, sx: number, sy: number, a: number, b: number, f: number, to = 1): [number, number] {
    const { at, band } = this.#elbow, step = (to / ARM_STEPS) * arm.L * f; let x = sx, y = sy;
    for (let i = 0; i < ARM_STEPS; i++) { const q = a + b * smooth(((i + 0.5) / ARM_STEPS) * to, at - band, at + band); x += arm.s * Math.sin(q) * step; y -= Math.cos(q) * step; } return [x, y];
  }
  /** Shoulders roll forward when an arm folds in front of the body (`k` from 0 to 1). */
  #shoulder(arm: Arm, k: number) { const { inset, slide } = this.#elbow; return this.#bend(arm.S0.x - arm.s * (inset + slide * k), arm.S0.y - slide * 0.35 * k); }
  /** Shoulder angle, elbow bend and foreshortening that put the hand on a spot of the body. */
  #reach(arm: Arm, { x, y, fold = -1 }: { x: number; y: number; fold?: number }): Triple {
    const [sx, sy] = this.#shoulder(arm, fold < 0 ? 1 : 0), [tx, ty] = this.#bend(arm.s * x, y, 0.25), l1 = arm.L * this.#elbow.at, l2 = arm.L - l1, tight = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(86 * D)); let gx = tx, gy = ty, out: Triple = [arm.rest, 0, 1];
    for (let i = 0; i < 4; i++) {
      const dx = arm.s * (gx - sx), dy = gy - sy, dist = Math.hypot(dx, dy) || 1e-3, f = clamp(dist / tight, 0.5, 1), d = Math.min(dist / f, (l1 + l2) * 0.998), b = Math.acos(clamp((d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)); let dir = Math.atan2(dx, -dy); if (fold > 0 && dir < 0) dir += 2 * Math.PI;
      out = [dir - fold * Math.atan2(l2 * Math.sin(b), l1 + l2 * Math.cos(b)), fold * b, f]; const [hx, hy] = this.#curve(arm, sx, sy, ...out); gx += tx - hx; gy += ty - hy;
    }
    return out;
  }

  #apply(dt: number) {
    const u = this.#u, v = this.#v, d = this.def, live = this.still ? 0 : 1, t = this.#t * live;
    if (live) { this.#nextBlink -= dt; if (this.#nextBlink < 0) { this.#blink = 0.17; this.#nextBlink = Math.random() < 0.15 ? 0.28 : 2 + Math.random() * 4; } this.#blink = Math.max(0, this.#blink - dt); }
    const shut = this.#blink > 0 ? Math.sin((this.#blink / 0.17) * Math.PI) : 0, beat = Math.abs(Math.sin(t * 7.2)), breath = Math.sin(t * lerp(2.1, 1.3, v.asleep)) * lerp(0.008, 0.018, v.asleep) * live;
    this.lift = this.root.position.y = live ? beat * 0.17 * v.hop : v.hop * 0.1;
    u.uSq.value = v.sq + breath - (live ? (0.5 - beat) * 0.06 * v.hop : 0) + Math.sin(t * 26) * 0.016 * v.shake * live;
    u.uHead.value.set(v.nod, v.turn * 1.05 + Math.sin(t * 0.6) * 0.02 * live, v.tilt + Math.sin(t * 0.8) * 0.012 * live); u.uBodyTurn.value = v.turn * 0.45; u.uRoll.value = -v.roll * 0.6 + Math.sin(t * 1.05) * 0.006 * live; u.uTime.value = t;
    for (const [lid, gaze, s] of [[u.uLidL, u.uGazeL, -1], [u.uLidR, u.uGazeR, 1]] as const) {
      const up = lerp(v.lid + s * v.lidSkew, -14, shut), lo = lerp(Math.min(v.low, up), -16, shut);
      lid.value.set(Math.sin(clamp(up, -90, 90) * D), Math.sin(clamp(lo, -90, 90) * D), -s * v.slant * 0.8, shut); gaze.value.set(clamp(v.gx * (v.cross > 0.01 ? lerp(1, s, v.cross) : 1), -1.1, 1.1) - s * 0.1, clamp(v.gy, -1.1, 1.1), v.pupil, v.sparkle);
    }
    u.uBrowPose.value.set(v.browY - v.browSkew, v.browY + v.browSkew, v.browA, 0); const w = d.mouth.w;
    u.uMouth.value.set(w * v.mw, Math.max(0, v.open) * w * 0.95, v.smile * w * 0.42, clamp(v.round, 0, 1)); u.uMouthMore.value.set(v.skew, v.wob); u.uBlush.value = clamp(v.blush, 0, 1.3);
    if (u.uSweep.value < 1) u.uSweep.value = Math.min(1, u.uSweep.value + dt / 1.1);
    this.#arms.forEach((a, i) => {
      const [ka, kb, kf] = i ? (['hRa', 'hRb', 'hRf'] as const) : (['hLa', 'hLb', 'hLf'] as const), inward = smooth(-v[kb], 0.1, 0.9), [sx, sy] = this.#shoulder(a, inward);
      const th = v[ka] + (Math.sin(t * 2.1 + i) * 0.014 + v.hop * Math.sin(t * 14.4) * 0.05) * live + a.s * this.#sway.a * 0.22, b = v[kb] + v.hop * Math.sin(t * 14.4 - 0.7) * 0.14 * live, f = clamp(v[kf], 0.45, 1.05);
      const [ex, ey] = this.#curve(a, sx, sy, th, b, f, this.#elbow.at), [hx, hy] = this.#curve(a, sx, sy, th, b, f); a.S.value.set(sx, sy); a.E.set(ex, ey); a.H.set(hx, hy);
      a.inward.value.set(inward, d.trim ? inward : 0); a.away.value = smooth(Math.abs(th - a.rest) + Math.abs(b) * 0.6, 0.12, 0.6); a.arm.value.set(a.s * th, a.s * b, f, clamp(-(this.#vel[ka] + this.#vel[kb]) * 0.03, -0.3, 0.3) * a.s);
      a.over = clamp(Math.hypot(hx - a.H0.x, hy - a.H0.y) / 0.35, 0, 1) * smooth(a.H0.x * a.s - hx * a.s, -0.05, 0.2);
    });
    const [A, B] = this.#arms; u.uArmA.value.set(A.S.value.x, A.S.value.y, B.S.value.x, B.S.value.y); u.uArmB.value.set(A.E.x, A.E.y, B.E.x, B.E.y); u.uArmC.value.set(A.H.x, A.H.y, B.H.x, B.H.y); u.uArmOver.value.set(A.over, B.over); u.uTuck.value.set(A.inward.value.y, B.inward.value.y);
    for (const [name, s] of [['earL', -1], ['earR', 1]] as const) { const p = this.#parts[name]; if (p) p.uRot.value = s * (-Math.max(v.ear, 0) * 0.16 + Math.max(-v.ear, 0) * 0.34) + this.#sway.a * (s > 0 ? 0.8 : 0.35); }
    const tail = this.#parts.tail; if (tail) { tail.uRot.value = (Math.sin(t * 1.6) * 0.03 + (v.hop + v.shake) * Math.sin(t * 9) * 0.05) * live + this.#sway.a * 0.3; tail.uCurl.value = Math.sin(t * 1.1) * 0.05 * live + v.ear * 0.06; }
    u.uDangle.value = this.#sway.a * 0.9 - u.uHead.value.z * 0.5;
  }
}
