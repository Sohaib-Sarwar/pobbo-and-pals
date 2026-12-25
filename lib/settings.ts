/** Choices a grown-up makes. Kept on this device only, and used the moment they change. */
import { useSyncExternalStore } from 'react';

export const MINUTES = [0, 10, 20, 30] as const;
export interface Settings { readonly keepListening: boolean; readonly subtitles: boolean; readonly minutes: (typeof MINUTES)[number] }
const KEY = 'pobbo.settings.v1', DEFAULT: Settings = { keepListening: true, subtitles: true, minutes: 0 }, watchers = new Set<() => void>(); let now: Settings | null = null;
/** Anything unknown or damaged falls back to the default. */
export function parseSettings(raw: string | null): Settings { try { const x = JSON.parse(raw ?? '{}') as Partial<Settings>; return { keepListening: x.keepListening !== false, subtitles: x.subtitles !== false, minutes: MINUTES.find((m) => m === x.minutes) ?? 0 }; } catch { return DEFAULT; } }
export function readSettings(): Settings { if (!now) { try { now = parseSettings(localStorage.getItem(KEY)); } catch { now = DEFAULT; } } return now; }
export function changeSettings(x: Partial<Settings>) { now = { ...readSettings(), ...x }; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* private window */ } watchers.forEach((w) => w()); }
const watch = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export const useSettings = () => useSyncExternalStore(watch, readSettings, () => DEFAULT);
/** Clears everything we ever stored here: choices, the agreement and the downloaded voice (FR-14.4). */
export async function forgetEverything() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('pobbo.')) localStorage.removeItem(k); } catch { /* nothing stored */ } now = DEFAULT; watchers.forEach((w) => w()); if ('caches' in globalThis) for (const k of await caches.keys()) if (/transformers|kokoro/.test(k)) await caches.delete(k); }
