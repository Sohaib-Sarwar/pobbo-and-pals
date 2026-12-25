/* global ENGINE */
// Speaks new sentences with the open Kokoro voice, off the main thread, so the pal never stutters while it talks.
import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import { lipSync } from './lipsync.js';
import { RECIPES, withBlends } from './recipes.js';
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'; env.allowLocalModels = false; env.backends.onnx.wasm.wasmPaths = new URL(ENGINE, self.location.href).href; let speak = null, queue = [], busy = false; const voices = {};
async function load() {
  const [tts] = await Promise.all([KokoroTTS.from_pretrained(MODEL, { dtype: 'q8', device: 'wasm' }), ...[...new Set(Object.values(RECIPES).flatMap((r) => Object.keys(r.blend)))].map(async (n) => { const r = await fetch(new URL(`./voices/${n}.bin`, self.location.href)); if (!r.ok) throw new Error(n); voices[n] = new Float32Array(await r.arrayBuffer()); })]);
  tts._validate_voice = (v) => v.at(0); speak = withBlends(tts, voices); await speak(RECIPES.pobbo, 'Hello!', 'happy'); const t = performance.now(), // the first run is always slow, so it is not the one we time
     a = await speak(RECIPES.pobbo, 'Hello there, my friend!', 'happy'); postMessage({ type: 'ready', isolated: self.crossOriginIsolated, threads: env.backends.onnx.wasm.numThreads, cores: navigator.hardwareConcurrency, speed: (performance.now() - t) / 1000 / (a.samples.length / a.rate) });
}
async function next() { if (busy || !speak) return; const job = queue.shift(); if (!job) return; busy = true; try { const a = await speak(RECIPES[job.pal], job.text, job.emotion); const lips = lipSync(a.samples, a.rate, a.ipa); postMessage({ type: 'sound', id: job.id, samples: a.samples, rate: a.rate, lips }, [a.samples.buffer, lips.track.buffer]); } catch (e) { postMessage({ type: 'failed', id: job.id, why: String(e?.message ?? e) }); } busy = false; void next(); }
onmessage = ({ data }) => { if (data.type === 'load') load().catch((e) => postMessage({ type: 'broken', why: String(e?.message ?? e) })); else if (data.type === 'say') { queue.push(data); void next(); } else if (data.type === 'clear') queue = []; };
