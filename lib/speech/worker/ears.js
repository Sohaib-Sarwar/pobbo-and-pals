/* global ENGINE */
// Turns a child's speech into words on this device, with the open Moonshine model. The sound never leaves the browser.
import { env, pipeline } from '@huggingface/transformers';
env.allowLocalModels = false; env.backends.onnx.wasm.wasmPaths = new URL(ENGINE, self.location.href).href; let hear = null, next = null, busy = false;
const words = async (x) => (await hear(x, { max_new_tokens: Math.ceil((x.length / 16000) * 7) + 4 })).text.trim();
async function load() { hear = await pipeline('automatic-speech-recognition', 'onnx-community/moonshine-base-ONNX', { dtype: 'q8', device: 'wasm' }); const x = new Float32Array(24000), t = performance.now(); for (let i = 0; i < x.length; i++) x[i] = (Math.random() - 0.5) * 0.01; await words(x); postMessage({ type: 'ready', ms: performance.now() - t }); }
// Only the newest sound matters: an older draft that has not started yet is dropped.
async function run() { if (busy || !hear || !next) return; busy = true; const { id, sound } = next; next = null; try { postMessage({ type: 'words', id, text: await words(sound) }); } catch (e) { postMessage({ type: 'words', id, text: '', why: String(e?.message ?? e) }); } busy = false; void run(); }
onmessage = ({ data }) => { if (data.type === 'load') load().catch((e) => postMessage({ type: 'broken', why: String(e?.message ?? e) })); else if (data.type === 'hear') { if (next) postMessage({ type: 'words', id: next.id, text: null }); next = data; void run(); } };
