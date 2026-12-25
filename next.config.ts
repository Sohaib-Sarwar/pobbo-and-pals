import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV !== 'production';
/** Only our own site, plus Hugging Face for the voice model files. */
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self'", `connect-src 'self' data: blob: https://huggingface.co https://*.huggingface.co https://*.hf.co${dev ? ' ws:' : ''}`, "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');

const config: NextConfig = {
  poweredByHeader: false, reactStrictMode: true, agentRules: false, turbopack: { root: import.meta.dirname },
  async headers() {
    return [
      { source: '/(.*)', headers: [{ key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' }, { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' }, { key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=(), payment=()' }, { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] },
      { source: '/(pals|icons|fonts|audio|logo|voice/ort-[^/]+|voice/voices)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
};
export default config;
