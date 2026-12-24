// Puts the voice engine files that come with npm where the browser can load them. Runs before dev and build, so they are not stored twice in Git.
import fs from 'node:fs'; const to = 'public/voice', kokoro = 'node_modules/kokoro-js', ort = 'node_modules/onnxruntime-web/dist';
for (const d of ['ort', 'voices']) fs.mkdirSync(`${to}/${d}`, { recursive: true });
for (const [a, b] of [[`${kokoro}/dist/kokoro.web.js`, 'kokoro.web.js'], ...['wasm', 'mjs'].map((x) => [`${ort}/ort-wasm-simd-threaded.jsep.${x}`, `ort/ort-wasm-simd-threaded.jsep.${x}`]), ...['af_heart', 'af_bella', 'am_puck', 'af_nicole'].map((v) => [`${kokoro}/voices/${v}.bin`, `voices/${v}.bin`])]) fs.copyFileSync(a, `${to}/${b}`);
