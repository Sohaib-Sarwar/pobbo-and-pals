/** Choices a grown-up makes. Kept on this device only. */
export interface Settings { readonly keepListening: boolean; readonly minutes: 0 | 10 | 20 | 30 }
const KEY = 'pobbo.settings.v1', DEFAULT: Settings = { keepListening: true, minutes: 0 };
export function readSettings(): Settings { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>; return { keepListening: x.keepListening !== false, minutes: ([0, 10, 20, 30] as const).find((m) => m === x.minutes) ?? 0 }; } catch { return DEFAULT; } }
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } }
/** Clears everything we ever stored here: choices, the agreement and the downloaded voice (FR-14.4). */
export async function forgetEverything() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('pobbo.')) localStorage.removeItem(k); } catch { /* nothing stored */ } if ('caches' in globalThis) for (const k of await caches.keys()) if (/transformers|kokoro/.test(k)) await caches.delete(k); }
