// The live rig. Film-quality art sits on relief surfaces; the face, arms, ears and colour are computed every frame.
// Inputs: pose, emotion, reaction, mouth, gaze, colour. It knows nothing about the page around it.
import * as THREE from './vendor/three.module.js';
import { NEUTRAL, EMOTIONS, POSES, REACTIONS } from './expressions.js';
import { COLOURS } from './colours.js';
import { VERTEX, FRAGMENT } from './puppet.glsl.js';

const D = Math.PI / 180, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const BODY_KEYS = new Set(['tilt', 'turn', 'nod', 'sq', 'roll']), ARM_KEYS = ['hLa', 'hLb', 'hLf', 'hRa', 'hRb', 'hRf'], ARM_STEPS = 14;
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
let layers; const textures = new Map();

/** Load the art for these pals. Call once before `new Pal`. */
export async function loadPals(ids, base = 'pals/') {
  layers ??= await (await fetch(`${base}pals.json`)).json(); const loader = new THREE.TextureLoader();
  await Promise.all(ids.flatMap((id) => layers[id]).map(async ({ file }) => {
    if (textures.has(file)) return; const t = await loader.loadAsync(base + file);
    Object.assign(t, { colorSpace: THREE.NoColorSpace, premultiplyAlpha: true, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter }); textures.set(file, t);
  }));
}

function surface({ x, y, w, h, cols, rows, z }) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { pos.push(x + (i / cols) * w, y - (j / rows) * h, z[j * (cols + 1) + i] / 1000); uv.push(i / cols, 1 - j / rows); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g;
}

export class Pal {
  constructor(id, def) {
    this.id = id; this.def = def; this.root = new THREE.Group();
    this.pose = 'idle'; this.emotion = 'neutral'; this.intensity = 1; this.reaction = null; this.mouth = { open: 0, round: 0, wide: 0 }; this.look = { x: 0, y: 0 }; this.queue = [];
    this.v = { ...NEUTRAL, cross: 0, sparkle: 0, asleep: 0, shake: 0, ...Object.fromEntries(ARM_KEYS.map((k) => [k, 0])) }; delete this.v.hL; delete this.v.hR; this.vel = Object.fromEntries(Object.keys(this.v).map((k) => [k, 0]));
    this.t = Math.random() * 9; this.nextBlink = 1.5; this.blink = 0; this.still = false; this.sway = { a: 0, v: 0 }; this.#build();
    const a = this.#target(); for (const k in this.v) this.v[k] = a[k] ?? 0;
  }

  #build() {
    const d = this.def, V2 = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), V4 = (...a) => ({ value: new THREE.Vector4(...a) }), F = (x = 0) => ({ value: x });
    const own = layers[this.id], arm = (s) => own.find((l) => l.name === (s < 0 ? 'armL' : 'armR'));
    this.arms = [-1, 1].map((s) => { const l = arm(s), S0 = new THREE.Vector2(...l.pivot), H0 = new THREE.Vector2(...l.hand); return { s, S0, H0, L: S0.distanceTo(H0), rest: Math.atan2(s * (H0.x - S0.x), S0.y - H0.y), S: V2(), E: V2(), H: V2(), arm: V4(0, 0, 1, 0), away: F(), inward: V2(), over: 0 }; }); this.elbow = { at: 0.5, band: 0.3, r: 0.17, slide: 0.13, ...d.elbow };
    const e = d.eyes, m = d.mouth;
    this.u = {
      uHead: { value: new THREE.Vector3() }, uBodyTurn: F(), uSq: F(), uRoll: F(), uNeck: V2(d.neck, d.neckBand), uBump: V4(0, d.muzzle.y, d.muzzle.r, d.muzzle.amt), uDangle: F(),
      uEyeL: V4(e.cx - e.x, e.y, e.rx, e.ry), uEyeR: V4(e.cx + e.x, e.y, e.rx, e.ry), uLidL: V4(), uLidR: V4(), uGazeL: V4(), uGazeR: V4(), uGlow: F(),
      uIris0: { value: rgb(e.iris[0]) }, uIris1: { value: rgb(e.iris[1]) }, uIris2: { value: rgb(e.iris[2]) },
      uBrow: V4(e.cx, d.brow.y, d.brow.w, d.brow.t), uBrowX: F(d.brow.x), uBrowPose: V4(), uBrowTone: { value: new THREE.Vector3(...d.brow.tone) },
      uNose: V4(e.cx, d.nose.y, d.nose.rx, d.nose.ry), uNoseTone: { value: rgb(d.nose.color) },
      uMouthAt: V2(e.cx, m.y), uMouth: V4(), uMouthMore: V2(), uLine: { value: rgb(m.line) },
      uCheek: V4(d.cheeks.x, d.cheeks.y, d.cheeks.rx, d.cheeks.ry), uCheekTone: { value: rgb(d.cheeks.color) }, uBlush: F(),
      uFrom: V4(0, 0, 0, 0), uTo: V4(0, 0, 0, 0), uSweep: F(1), uTime: F(),
      uArmA: V4(), uArmB: V4(), uArmC: V4(), uArmOver: V2(), uTuck: V2(), uTrim: V4(...(d.trim ?? [9, 9, 0, 0])),
    };
    this.parts = {}; const defines = { ...(d.nose.dots && { NOSTRILS: 1 }), ...(d.colours && { SKIN: 1 }), ...(d.dangle && { HAT: 1 }) };
    for (const l of own) {
      const a = this.arms.find((q) => l.name === (q.s < 0 ? 'armL' : 'armR'));
      const uniforms = { ...this.u, map: { value: textures.get(l.file) }, uPerUnit: F(1 / l.h), uPivot: V2(...(l.pivot ?? [0, 0])), uRot: F(), uCurl: F(), ...(a && { uS: a.S, uArm: a.arm, uElbow: V2(this.elbow.at, this.elbow.band), uGirth: F(this.elbow.r), uAway: a.away, uIn: a.inward, uS0: { value: a.S0 }, uH0: { value: a.H0 } }) };
      const mesh = new THREE.Mesh(surface(l), new THREE.ShaderMaterial({ defines: { ...defines, ...(l.name === 'body' ? { FACE: 1 } : a ? { ARM: 1 } : { SWING: 1 }) }, uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
      mesh.renderOrder = l.order; mesh.frustumCulled = false; this.root.add(mesh); this.parts[l.name] = uniforms;
    }
    // Where hands go. { a, b }: shoulder angle from hanging down, and elbow bend, in degrees. { x, y }: a spot to touch, solved each frame.
    const { S0, rest } = this.arms[1], sy = S0.y, f = m.y, r = rest / D;
    this.hands = { rest: { a: r, b: 0 }, low: { a: r + 6, b: 22 }, out: { a: 74, b: 50 }, up: { a: 114, b: 34 }, shrug: { a: 56, b: 34 }, talk: { a: 48, b: 46 }, front: { x: 0.2, y: sy - 0.52 }, belly: { x: 0.24, y: sy - 0.4 }, chest: { x: 0.15, y: sy - 0.2 }, chin: { x: 0.16, y: f - d.mouth.w * 1.25 }, cheek: { x: d.cheeks.x - 0.02, y: d.cheeks.y - 0.12 }, mouth: { x: 0.08, y: f - 0.04 }, ear: { x: d.earAt[0], y: d.earAt[1], fold: 1 }, ...d.hands };
  }

  // ---- inputs
  setPose(p) { this.pose = p; }
  setExpression(name, intensity = 1) { this.emotion = name; this.intensity = intensity; }
  setMouth(open, round = 0, wide = 0) { this.mouth = { open, round, wide }; }
  react(name) { this.reaction = { ...REACTIONS[name], t: 0 }; }
  lookAt(x, y) { this.look = { x, y }; }
  /** Colour change (FR-20.5). `name` is a key of COLOURS, or 'natural'. Spreads over the skin from the belly. */
  setColour(name) { if (!this.def.colours) return false; const { uFrom, uTo, uSweep } = this.u; const c = COLOURS[name]; uFrom.value.copy(uTo.value); if (c === 'rainbow') uTo.value.set(1, 1, 1, 2); else if (c) { const v = rgb(c); uTo.value.set(v.x, v.y, v.z, 1); } else uTo.value.set(0, 0, 0, 0); uSweep.value = this.still ? 1 : 0; this.colour = c ? name : 'natural'; return true; }
  play(steps) { this.queue = steps.map((s) => ({ ...s })); }
  /** Freeze on the held version of the current face (for stills). */
  settle(reactionName) { this.still = true; this.u.uSweep.value = 1; if (reactionName) this.reaction = { ...REACTIONS[reactionName], t: REACTIONS[reactionName].at, frozen: true }; for (let i = 0; i < 240; i++) this.update(1 / 60); }

  #target() {
    const a = { ...NEUTRAL, ...this.def.temper, cross: 0, sparkle: 0, asleep: 0, shake: 0 }, H = this.hands, rest = this.arms[1].rest; for (const side of ['hL', 'hR']) { a[`${side}a`] = rest; a[`${side}b`] = 0; a[`${side}f`] = 1; }
    const place = (side, spec, k) => { // weights blend angles, so a half-raised arm is still a whole arm; the third value swings the forearm
      const [name, w = 1, swing = 0] = Array.isArray(spec) ? spec : [spec], h = H[name], t = 'x' in h ? this.#reach(this.arms[side === 'hL' ? 0 : 1], h) : [h.a * D, h.b * D, h.f ?? 1];
      a[`${side}a`] = lerp(a[`${side}a`], t[0], k * w); a[`${side}b`] = lerp(a[`${side}b`], t[1], k * w) + swing; a[`${side}f`] = lerp(a[`${side}f`], t[2], k * w);
    };
    const mix = (o, k) => { for (const key in o) key === 'hL' || key === 'hR' ? place(key, o[key], k) : (a[key] = lerp(a[key] ?? 0, o[key], k)); };
    const drowsy = this.def.eyes.drowsy ?? 0; a.lid -= drowsy;
    mix(POSES[this.pose], 1); if (this.emotion !== 'neutral' && this.pose !== 'sleeping') { mix(EMOTIONS[this.emotion], this.intensity); a.lid -= drowsy * 0.35; }
    if (this.reaction) mix(this.reaction.f(this.reaction.t), 1);
    if (this.pose === 'speaking' && !this.reaction && !this.still) { const s = this.t * 1.1, one = smooth(Math.sin(s), 0.1, 0.8), two = smooth(-Math.sin(s), 0.1, 0.8), beat = Math.sin(this.t * 5.3) * 0.16; if (!['sad', 'love', 'surprised', 'excited', 'laughing'].includes(this.emotion)) { place('hR', ['talk', 1, beat * one], one * 0.8); place('hL', ['talk', 1, beat * two], two * 0.8); } }
    if (this.pose === 'speaking') { a.open = Math.max(a.open * 0.15, this.mouth.open); a.round = this.mouth.round; a.mw *= 1 - 0.3 * this.mouth.round + 0.12 * this.mouth.wide; a.nod += this.mouth.open * -0.03; }
    if (['idle', 'listening', 'speaking'].includes(this.pose) && !this.reaction && !this.still) { a.gx += this.look.x * 0.6; a.gy += this.look.y * 0.5; a.turn += this.look.x * 0.2; a.nod -= this.look.y * 0.09; }
    return a;
  }

  update(dt) {
    dt = Math.min(dt, 0.1); this.t += dt;
    if (this.queue.length) { const q = this.queue[0]; q.after = (q.after ?? 0) - dt; if (q.after <= 0) { this.queue.shift(); if (q.pose) this.setPose(q.pose); if (q.emotion) this.setExpression(q.emotion); if (q.react) this.react(q.react); if (q.colour) this.setColour(q.colour); } }
    if (this.reaction && !this.reaction.frozen) { this.reaction.t += dt; if (this.reaction.t > this.reaction.length) this.reaction = null; }
    if (this.pose === 'speaking' && !this.still && this.autoTalk !== false) { const s = this.t; const syl = Math.pow(Math.max(0, Math.sin(s * 15.5) * 0.6 + Math.sin(s * 9.1 + 1) * 0.55), 0.8) * (Math.sin(s * 1.7) > -0.75 ? 1 : 0); this.setMouth(Math.min(syl, 1) * 0.75, Math.max(0, Math.sin(s * 4.3)) * 0.8, Math.max(0, -Math.sin(s * 4.3))); }
    const a = this.#target(), v = this.v, steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps; // small fixed steps keep the springs stable on slow devices
    for (const k in v) {
      const isArm = ARM_KEYS.includes(k), isBody = BODY_KEYS.has(k) || isArm, isEar = k === 'ear', w = isEar ? 13 : isArm ? (k[2] === 'a' ? 13 : 11) : isBody ? 15 : k === 'open' || k === 'round' ? 45 : 19, z = isEar ? 0.32 : isArm ? 0.74 : isBody ? 0.55 : 1;
      for (let i = 0; i < steps; i++) { this.vel[k] += ((a[k] - v[k]) * w * w - 2 * z * w * this.vel[k]) * h; v[k] += this.vel[k] * h; }
    }
    const s = this.sway; for (let i = 0; i < steps; i++) { s.v += (-s.a * 60 - s.v * 4 - (this.vel.tilt + this.vel.turn * 0.7 + this.vel.sq * 1.5) * 9) * h; s.a = clamp(s.a + s.v * h, -0.5, 0.5); }
    this.#apply(v, dt);
  }

  /** The same bend as the vertex shader, for points that hang off the body. */
  #bend(x, y, z = 0.1) {
    const u = this.u, h = smooth(y, u.uNeck.value.x - u.uNeck.value.y, u.uNeck.value.x + u.uNeck.value.y), ny = u.uNeck.value.x, a = -u.uHead.value.z * h; let qx = x * Math.cos(a) - (y - ny) * Math.sin(a), qy = x * Math.sin(a) + (y - ny) * Math.cos(a);
    const t = u.uBodyTurn.value + u.uHead.value.y * h, n = u.uHead.value.x * h; qx = qx * lerp(1, Math.cos(t), 0.6) + z * Math.sin(t); qy = qy * lerp(1, Math.cos(n), 0.6) - z * Math.sin(n) + ny;
    qx *= 1 - u.uSq.value * 0.55; qy *= 1 + u.uSq.value; return [qx + u.uRoll.value * qy, qy];
  }

  /** The arm's centre line: two bones with a soft elbow. Its length never changes. Same sum as the vertex shader. */
  #curve(arm, sx, sy, a, b, f, to = 1) {
    const { at, band } = this.elbow, n = ARM_STEPS, step = (to / n) * arm.L * f; let x = sx, y = sy;
    for (let i = 0; i < n; i++) { const q = a + b * smooth(((i + 0.5) / n) * to, at - band, at + band); x += arm.s * Math.sin(q) * step; y -= Math.cos(q) * step; } return [x, y];
  }

  /** Shoulders roll forward when an arm folds in front of the body (`k` from 0 to 1). */
  #shoulder(arm, k) { return this.#bend(arm.S0.x - arm.s * ((this.elbow.inset ?? 0) + this.elbow.slide * k), arm.S0.y - this.elbow.slide * 0.35 * k); }

  /** Shoulder angle, elbow bend and foreshortening that put the hand on a spot of the body. */
  #reach(arm, { x, y, fold = -1 }) {
    const [sx, sy] = this.#shoulder(arm, fold < 0 ? 1 : 0), [tx, ty] = this.#bend(arm.s * x, y, 0.25), l1 = arm.L * this.elbow.at, l2 = arm.L - l1, tight = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(86 * D)); let gx = tx, gy = ty, out = [arm.rest, 0, 1];
    for (let i = 0; i < 4; i++) {
      const dx = arm.s * (gx - sx), dy = gy - sy, dist = Math.hypot(dx, dy) || 1e-3, f = clamp(dist / tight, 0.5, 1), d = Math.min(dist / f, (l1 + l2) * 0.998), b = Math.acos(clamp((d * d - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)); let dir = Math.atan2(dx, -dy); if (fold > 0 && dir < 0) dir += 2 * Math.PI;
      out = [dir - fold * Math.atan2(l2 * Math.sin(b), l1 + l2 * Math.cos(b)), fold * b, f]; const [hx, hy] = this.#curve(arm, sx, sy, ...out); gx += tx - hx; gy += ty - hy;
    }
    return out;
  }

  #apply(v, dt) {
    const u = this.u, d = this.def, live = this.still ? 0 : 1, t = this.t * live;
    if (live) { this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 0.17; this.nextBlink = Math.random() < 0.15 ? 0.28 : 2 + Math.random() * 4; } this.blink = Math.max(0, this.blink - dt); }
    const shut = this.blink > 0 ? Math.sin((this.blink / 0.17) * Math.PI) : 0, beat = Math.abs(Math.sin(t * 7.2));
    const breath = Math.sin(t * lerp(2.1, 1.3, v.asleep)) * lerp(0.008, 0.018, v.asleep) * live;
    this.root.position.y = live ? beat * 0.17 * v.hop : v.hop * 0.1; this.lift = this.root.position.y;
    u.uSq.value = v.sq + breath - (live ? (0.5 - beat) * 0.06 * v.hop : 0) + Math.sin(t * 26) * 0.016 * v.shake * live;
    u.uHead.value.set(v.nod, v.turn * 1.05 + Math.sin(t * 0.6) * 0.02 * live, v.tilt + Math.sin(t * 0.8) * 0.012 * live); u.uBodyTurn.value = v.turn * 0.45; u.uRoll.value = -v.roll * 0.6 + Math.sin(t * 1.05) * 0.006 * live; u.uTime.value = t;

    [[u.uLidL, u.uGazeL, -1], [u.uLidR, u.uGazeR, 1]].forEach(([lid, gaze, s]) => {
      const up = lerp(v.lid + s * v.lidSkew, -14, shut), lo = lerp(Math.min(v.low, up), -16, shut);
      lid.value.set(Math.sin(clamp(up, -90, 90) * D), Math.sin(clamp(lo, -90, 90) * D), -s * v.slant * 0.8, shut); gaze.value.set(clamp(v.gx * (v.cross > 0.01 ? lerp(1, s, v.cross) : 1), -1.1, 1.1) - s * 0.1, clamp(v.gy, -1.1, 1.1), v.pupil, v.sparkle);
    });
    u.uBrowPose.value.set(v.browY - v.browSkew, v.browY + v.browSkew, v.browA, 0);
    const w = d.mouth.w; u.uMouth.value.set(w * v.mw, Math.max(0, v.open) * w * 0.95, v.smile * w * 0.42, clamp(v.round, 0, 1)); u.uMouthMore.value.set(v.skew, v.wob); u.uBlush.value = clamp(v.blush, 0, 1.3);
    if (u.uSweep.value < 1) u.uSweep.value = Math.min(1, u.uSweep.value + dt / 1.1);

    this.arms.forEach((a, i) => {
      const k = i ? 'hR' : 'hL', inward = smooth(-v[`${k}b`], 0.1, 0.9), [sx, sy] = this.#shoulder(a, inward), th = v[`${k}a`] + (Math.sin(t * 2.1 + i) * 0.014 * live + v.hop * Math.sin(t * 14.4) * 0.05 * live) + a.s * this.sway.a * 0.22, b = v[`${k}b`] + v.hop * Math.sin(t * 14.4 - 0.7) * 0.14 * live, f = clamp(v[`${k}f`], 0.45, 1.05); a.inward.value.set(inward, d.trim ? inward : 0); a.away.value = smooth(Math.abs(th - a.rest) + Math.abs(b) * 0.6, 0.12, 0.6);
      const [ex, ey] = this.#curve(a, sx, sy, th, b, f, this.elbow.at), [hx, hy] = this.#curve(a, sx, sy, th, b, f); a.S.value.set(sx, sy); a.E.value.set(ex, ey); a.H.value.set(hx, hy); a.arm.value.set(a.s * th, a.s * b, f, clamp(-(this.vel[`${k}a`] + this.vel[`${k}b`]) * 0.03, -0.3, 0.3) * a.s);
      a.over = clamp(Math.hypot(hx - a.H0.x, hy - a.H0.y) / 0.35, 0, 1) * smooth(a.H0.x * a.s - hx * a.s, -0.05, 0.2);
    });
    const [A, B] = this.arms; u.uArmA.value.set(A.S.value.x, A.S.value.y, B.S.value.x, B.S.value.y); u.uArmB.value.set(A.E.value.x, A.E.value.y, B.E.value.x, B.E.value.y); u.uArmC.value.set(A.H.value.x, A.H.value.y, B.H.value.x, B.H.value.y); u.uArmOver.value.set(A.over, B.over); u.uTuck.value.set(A.inward.value.y, B.inward.value.y);
    for (const [name, s] of [['earL', -1], ['earR', 1]]) if (this.parts[name]) this.parts[name].uRot.value = s * (-Math.max(v.ear, 0) * 0.16 + Math.max(-v.ear, 0) * 0.34) + this.sway.a * (s > 0 ? 0.8 : 0.35);
    if (this.parts.tail) { this.parts.tail.uRot.value = Math.sin(t * 1.6) * 0.03 * live + (v.hop + v.shake) * Math.sin(t * 9) * 0.05 * live + this.sway.a * 0.3; this.parts.tail.uCurl.value = Math.sin(t * 1.1) * 0.05 * live + v.ear * 0.06; }
    u.uDangle.value = this.sway.a * 0.9 - u.uHead.value.z * 0.5;
  }
}
