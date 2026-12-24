# System Architecture

| Field | Value |
|---|---|
| Document ID | PNP-ARC-001 |
| Version | 1.0 (after plan review G-1 to G-30; measured values still to come) |
| Date | 2026-12-25 |
| Implements | PNP-SRS-001 v1.4 |

## 1. The main ideas

1. **The browser does the heavy work.** Listening, voice, lip sync and 3D all run on the child's device. The server only guards the language model.
2. **The server releases whole, checked sentences.** Nothing reaches the child before it passes the safety filter.
3. **Every external part sits behind an adapter.** Models, voices and speech recognition can be swapped by configuration.
4. **The avatar never waits.** The face reacts within 100 ms, whatever the network is doing.

## 2. C4 Level 1: context

```mermaid
flowchart LR
  CHILD["Child, 4 to 10<br/>talks, taps, laughs"]
  ADULT["Parent or guardian<br/>agrees, sets limits"]
  PANEL["Evaluator<br/>opens the live link"]
  SYS["Pobbo and Pals<br/>web app on Vercel"]
  LLM["LLM hosts<br/>Groq and Cloudflare<br/>open-weight models"]
  VENDOR["Browser speech service<br/>only if on-device mode is unavailable"]
  HF["Hugging Face<br/>voice model files"]

  CHILD --> SYS
  ADULT --> SYS
  PANEL --> SYS
  SYS -- "masked text only" --> LLM
  SYS -. "audio, handled by the browser" .-> VENDOR
  SYS -- "download once" --> HF
```

## 3. C4 Level 2: containers

```mermaid
flowchart TB
  subgraph Browser["Browser"]
    LAND["Dashboard<br/>poster first, then 3D"]
    PLAY["Play experience<br/>React, three.js"]
    WORKER["Voice worker<br/>Kokoro-82M"]
    STORE[("localStorage<br/>settings, metrics")]
  end
  subgraph Vercel["Vercel"]
    WAF["Firewall<br/>rate limit, off switch"]
    CHAT["POST /api/chat<br/>safety and streaming"]
    HEALTH["GET /api/health<br/>cached, no inference"]
  end
  P1["Groq<br/>Qwen3.8, then gpt-oss-20b"]
  P2["Cloudflare<br/>gpt-oss-20b"]

  LAND --> PLAY
  PLAY <--> WORKER
  PLAY --> STORE
  PLAY -- "HTTPS, server-sent events" --> WAF --> CHAT
  CHAT --> P1
  CHAT -. "429, 5xx or timeout" .-> P2
```

## 4. C4 Level 3: components

### 4.1 Browser app

```mermaid
flowchart LR
  MIC["MicSession<br/>sole microphone owner"] --> VAD["VAD<br/>Silero"]
  MIC --> STT["STT adapter<br/>Web Speech"]
  VAD --> FSM["Conversation<br/>state machine"]
  STT --> FSM
  TYPE["Typed input"] --> FSM
  FSM --> CLIENT["Chat client<br/>SSE and abort"]
  CLIENT --> QUEUE["Speech queue<br/>keeps order"]
  QUEUE --> CACHE["Opener cache<br/>pre-made audio"]
  QUEUE --> TTS["TTS adapter<br/>Kokoro or device voice"]
  CACHE --> AUDIO["Audio engine<br/>one AudioContext"]
  TTS --> AUDIO
  AUDIO --> LIPS["Lip sync<br/>analyser"]
  AUDIO -- "sentence starts" --> FACE["Avatar engine"]
  LIPS --> FACE
  TOUCH["Touch zones"] --> FACE
  FSM --> FACE
  FSM --> METER["Latency tracker"] --> HUD["HUD and export"]
```

### 4.2 The `/api/chat` function

```mermaid
flowchart LR
  REQ["Request"] --> V["Validate<br/>zod, size, roles"]
  V --> SIG["Verify signatures<br/>drop forged turns"]
  SIG --> PII["Mask personal info"]
  PII --> IN{"Input filter"}
  IN -- "severe" --> CANNED["Fixed kind reply<br/>no model call"]
  IN -- "ok" --> PROMPT["Safety prompt<br/>+ pal persona + mode"]
  PROMPT --> ROUTER["Provider router<br/>with failover"]
  ROUTER --> PARSE["Sentence and<br/>emotion parser"]
  PARSE --> OUT{"Output filter"}
  OUT -- "flagged" --> SAFE["Safe redirect line"]
  OUT -- "ok" --> SEND["Sign and send<br/>one event per sentence"]
  SAFE --> SEND
  CANNED --> SEND
```

## 5. Sequence diagrams

### 5.1 Normal voice turn (target timings, not measurements)

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant B as Browser
  participant S as /api/chat
  participant L as LLM host
  participant P as Pobbo
  C->>B: speaks
  B->>P: listening pose (within 100 ms)
  Note over B: silence begins, t = 0
  Note over B: turn decided at 800 ms
  B->>P: thinking face (within 100 ms)
  B->>S: request
  S->>L: safety prompt + last 10 turns
  L-->>S: first token (target 350 ms)
  S-->>B: sentence 1, checked and signed
  alt opener is cached
    B->>P: plays at once
  else not cached
    B->>B: Kokoro makes audio (target 500 ms)
    B->>P: plays with lip sync
  end
  S-->>B: sentences 2 and 3
  B->>P: queued without gaps
  P-->>C: finishes, back to idle
```

### 5.2 Interrupting Pobbo

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant B as Browser
  participant S as /api/chat
  participant P as Pobbo
  P-->>C: speaking
  C->>B: taps mic or Pobbo
  B->>P: stop audio (within 150 ms), listening pose
  B->>B: clear the speech queue
  B->>S: abort the request
  S->>S: cancel the model stream (needs supportsCancellation)
  B->>B: keep only sentences that were spoken
```

### 5.3 Provider failover

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant S as /api/chat
  participant A as Groq Qwen3.8
  participant G as Groq gpt-oss-20b
  participant F as Cloudflare
  B->>S: request
  S->>A: stream (skipped if its quota is used up)
  alt 429, 5xx, or no token in 1.5 s
    A--xS: fails before any sentence is sent
    S->>G: same prompt
    opt also fails
      S->>F: same prompt
    end
    S-->>B: sentences (failover noted in metrics)
  else all fail, 5 s pass, or chat is off
    S-->>B: unavailable
    B->>B: play a recorded sleepy line
  end
```

If a host fails *after* a sentence has been sent, the reply ends there. Switching models mid-reply could repeat or contradict what the child just heard.

### 5.4 Voice fallback

```mermaid
sequenceDiagram
  autonumber
  participant Q as Speech queue
  participant K as Kokoro worker
  participant D as Device voice
  participant P as Pobbo
  Q->>K: first sentence of the reply
  alt audio ready within 2 s
    K-->>P: audio with real lip sync
  else loading, failed or too slow
    Q->>K: mark the job stale (it cannot be aborted)
    Q->>D: speak the whole reply
    D-->>P: word events drive the mouth
  end
```

### 5.5 Repeat mode

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant B as Browser memory
  participant P as Pobbo
  C->>B: speaks (up to 8 s)
  Note over B: never uploaded, never saved
  B->>P: mischievous face
  B->>P: plays faster and higher, with lip sync
  B->>B: discard the recording
```

## 6. Conversation state machine

```mermaid
stateDiagram-v2
  [*] --> sleeping
  sleeping --> consent: tap, first visit
  sleeping --> greeting: tap, already agreed
  consent --> greeting: grown-up agrees
  consent --> playOnly: declined
  playOnly --> consent: mic or type tapped
  greeting --> idle: ends or tapped
  idle --> listening: mic tap
  idle --> thinking: typed message
  idle --> recording: Copy me
  idle --> sleeping: 90 s quiet
  listening --> thinking: turn ends with words
  listening --> idle: nothing heard or tapped again
  thinking --> speaking: first audio ready
  thinking --> idle: tapped (cancel)
  thinking --> excusing: error or 15 s timeout
  speaking --> listening: tapped (interrupt)
  speaking --> thinking: typed message
  speaking --> idle: queue empty
  recording --> repeating: silence or 8 s
  recording --> idle: tapped (cancel)
  repeating --> idle: ends or tapped
  excusing --> idle: line ends
```

**Implementation:** one pure function, `transition(state, event) → { state, effects }`. States and events are tagged unions, so the compiler reports any unhandled pair. Effects (start mic, abort request, play line) are plain data run by a thin controller.

**Events every state must handle**

| Event | Rule |
|---|---|
| `hidden` (tab or phone locked) | Stop mic, audio and request, then sleep |
| `micLost` or `micDenied` | Continue in typed and touch mode, with a hint |
| `result` with an old turn ID | Ignore |
| `touch` | Handled by the separate reaction layer; never changes the conversation state |
| Hands-free on | `speaking → listening` when the queue is empty, 300 ms after the audio ends |

**Avatar pose for each state**

| State | Pose |
|---|---|
| sleeping, consent | sleeping |
| greeting, speaking, repeating, excusing | speaking |
| listening, recording | listening |
| thinking | thinking |
| idle, playOnly | idle |

## 7. Data flow and privacy boundary

```mermaid
flowchart LR
  subgraph Device["Stays on the device"]
    A1["Repeat-mode recording"]
    A2["Generated voice audio"]
    A3["Settings and latency numbers"]
  end
  subgraph Vendor["Browser vendor, unless on-device mode"]
    B1["Speech for recognition"]
  end
  subgraph Ours["Our server, in memory only"]
    C1["Message text, personal info masked"]
    C2["Logs: timings and counts, no text"]
  end
  subgraph Host["LLM host, zero retention on"]
    D1["Masked conversation text"]
  end
  C1 --> D1
```

| Data | Leaves the device? | Stored? |
|---|---|---|
| Child's voice | To the browser vendor only, and not when on-device recognition is active | Never by us |
| Conversation text | Yes, masked, to our function and the LLM host | Not by us; zero retention at the host |
| Repeat-mode recording | No | Discarded after playback |
| Settings and metrics | No | `localStorage`, cleared by "Forget me" |

## 8. Threat model

### 8.1 STRIDE

| Threat | Example here | Mitigation |
|---|---|---|
| Spoofing | Forged "assistant" turns that seem to allow bad behaviour | HMAC on every assistant sentence, tied to session, pal, turn and position |
| Tampering | Altered `pal` or `mode` values | Fixed lists checked with zod; unknown fields rejected |
| Repudiation | "The app said something bad" with no evidence | Request ID and safety-category counts logged, never text |
| Information disclosure | API key or child's details leaking | Keys only on the server; masking; content-free logs; security headers |
| Denial of service | A script flooding the public endpoint | Firewall rate limit and instant off switch, 8 KB limit, 15 s timeout; free plans cannot overspend |
| Elevation of privilege | A client sending a `system` message | Role rejected; the safety prompt is added only on the server |

### 8.2 OWASP Top 10 for LLM applications (2025 list)

| Risk | Mitigation |
|---|---|
| LLM01 Prompt injection | Fixed server prompt, input filter, signed history, output filter as the backstop |
| LLM02 Sensitive information disclosure | Masking before the model call; Pobbo never asks for personal details |
| LLM03 Supply chain | Locked versions, `npm audit`, models only from their official pages |
| LLM04 Data and model poisoning | No training and no user content reused |
| LLM05 Improper output handling | Rendered as plain text; never as HTML; parsed with a fixed grammar |
| LLM06 Excessive agency | The model has no tools, browsing or actions |
| LLM07 System prompt leakage | The prompt holds no secrets, so a leak causes no harm |
| LLM08 Vector and embedding weaknesses | Not applicable: no retrieval |
| LLM09 Misinformation | Short, simple answers; medical and safety questions go to a grown-up |
| LLM10 Unbounded consumption | Token limits, rate limit, daily quota tiers, instant off switch |

## 9. Latency budget

| Stage | Target p50 | Measured p50 / p95 |
|---|---|---|
| Face reacts after the turn ends | ≤ 50 ms | Pending |
| Wait for the final transcript | ≤ 150 ms (limit 400) | Pending |
| Browser ↔ Vercel function, round trip | ≤ 150 ms | Pending; region chosen by this number |
| LLM first token, at the server | ≤ 350 ms | Pending |
| First sentence complete and checked | ≤ 60 ms more | Pending |
| First audio: cached opener | ≤ 30 ms | Pending |
| First audio: uncached (Kokoro, warm) | ≤ 500 ms | Pending |
| **Response time, cached opener** | **≤ 750 ms** | Pending |
| **Response time, uncached** | **≤ 1,200 ms** | Pending |
| Voice-to-voice (adds 800 ms of silence) | ≤ 1,800 ms overall | Pending |

NFR-PERF-5 (≤ 1,000 ms overall) therefore depends on the opener hit rate. If hits are rare, the target is missed, and the slides will say so.

**Region choice:** Vercel's free plan runs functions in one region, US East by default. Mumbai (`bom1`), Dubai (`dxb1`) and US East (`iad1`) are measured from this laptop, end to end, and the fastest is pinned in `vercel.json`.

## 10. Interfaces

```ts
export const EMOTIONS = ['neutral', 'happy', 'excited', 'laughing', 'thinking',
  'surprised', 'sad', 'sleepy', 'love'] as const;          // the only emotion list
export type Emotion = (typeof EMOTIONS)[number];
export type Pose = 'sleeping' | 'idle' | 'listening' | 'thinking' | 'speaking';
export type Reaction = 'dizzy' | 'sneeze' | 'blush' | 'mischievous' | 'giggle';
export type PalId = 'pobbo' | 'ziggy' | 'snoozle';
export type Mode = 'chat' | 'story';
export type TurnId = number & { readonly __brand: 'TurnId' };

/** Sole owner of the microphone. Invariant: at most one live track. */
export interface MicSession {
  open(): Promise<Result<MediaStreamTrack, 'denied' | 'missing'>>;
  onLost(callback: () => void): Unsubscribe;
  close(): void;
}

export interface SttAdapter {
  readonly onDevice: boolean;
  /** Requires: no session is running. Guarantees: exactly one of onFinal or onError fires. */
  start(track: MediaStreamTrack, handlers: SttHandlers): void;
  /** Resolves with the final text, or the latest partial after `graceMs`. */
  finish(graceMs: number): Promise<string>;
  abort(): void;
}

/** One job at a time. A running job can't be aborted, so stale results are dropped by turn ID. */
export interface TtsAdapter {
  warmup(onProgress?: (ratio: number) => void): Promise<void>;
  synthesize(job: { turn: TurnId; index: number; text: string; voice: VoiceConfig }):
    Promise<Result<SpokenAudio, 'stale' | 'timeout' | 'failed'>>;
  discard(turn: TurnId): void;
}
export type SpokenAudio =
  | { kind: 'buffer'; buffer: AudioBuffer }   // real lip sync
  | { kind: 'device'; play(): Promise<void> }; // device voice: mouth follows word events

/**
 * Pitch without a chipmunk tempo. With rate = 2^(semitones / 12):
 * synthesise at speed / rate, then play back at rate.
 */
export interface VoiceConfig { readonly voice: string; readonly speed: number; readonly semitones: number }

export interface LlmProvider {
  readonly id: string;               // host and model, used in metrics
  stream(request: LlmRequest, signal: AbortSignal): AsyncIterable<string>;
}

export interface SignedSentence {
  readonly emotion: Emotion; readonly text: string;
  readonly turn: number; readonly index: number;
  readonly sig: string;              // HMAC(session, pal, turn, index, text)
}
export type Turn =
  | { readonly role: 'user'; readonly text: string }
  | { readonly role: 'assistant'; readonly sentences: readonly SignedSentence[] }; // only those spoken

export type ChatEvent =
  | { type: 'sentence'; sentence: SignedSentence; openerId?: string }
  | { type: 'done'; ttftMs: number; model: string; failover: boolean }
  | { type: 'unavailable' };

export interface AvatarApi {
  setPose(pose: Pose): void;
  setExpression(name: Emotion, intensity?: number, durationMs?: number): void;
  setMouth(open: number, shape: 'closed' | 'small' | 'A' | 'E' | 'O'): void;
  react(kind: Reaction): void;
  lookAt(x: number, y: number): void;
  dispose(): void;
}

/** Passed in, never global, so every test is repeatable. */
export interface Env { readonly now: () => number; readonly random: () => number; readonly fetch: typeof fetch }
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
export type Unsubscribe = () => void;
```

### Output grammar (server parser)

```
reply     = sentence { sentence }
sentence  = [ tag ] text end
tag       = "[" emotion "]"
end       = "." | "!" | "?" | "…"   (a "." between digits, or after Mr, Mrs or Dr, is not an end)
```

Unknown tags are removed and the keyword fallback picks the emotion. A tag longer than 12 characters is treated as text. Text without an end mark when the stream closes is dropped, unless it is the only sentence.

### Layers

```mermaid
flowchart TB
  UI["components and app<br/>React, pages"] --> CTRL["controllers<br/>run effects, own resources"]
  CTRL --> CORE["pure core<br/>state, parser, safety, timing"]
  CTRL --> PORTS["interfaces"]
  ADAPT["adapters<br/>Web Speech, Kokoro, Groq, three.js"] --> PORTS
  PORTS --> CORE
```

Arrows show allowed imports. The core imports nothing from outside itself, and a lint rule blocks the reverse direction.

### Platform settings

| Setting | Value | Why |
|---|---|---|
| `supportsCancellation` | on for `/api/chat` | Interrupting must stop the model |
| Region | Fastest measured | See §9 |
| Stream headers | `no-cache, no-transform` | Prevents buffering of sentences |
| Content Security Policy | Self, plus Hugging Face hosts for voice files; WASM and blob workers allowed | Kokoro needs them; nothing else is open |
| Cross-origin isolation | `credentialless`, play pages only | Allows multi-threaded WASM; tested in the spike |
| `Permissions-Policy` | microphone and on-device speech for self only | Least privilege |

## 11. Decision records

| ADR | Decision | Status |
|---|---|---|
| 0001 LLM provider and model | Qwen3.8-27B, gpt-oss-20b or gpt-oss-120b on Groq, with Cloudflare Workers AI as backup (no card needed) | Waiting for the benchmark |
| 0002 Text-to-speech | Kokoro q8 on WASM, or WebGPU, with the device voice as fallback | Waiting for the spike |
| 0003 Speech-to-text | Web Speech, on-device where available; no server route | Direction accepted (C-1, C-9); numbers pending |
| 0004 3D approach | Procedural React Three Fiber rig | Waiting for DD-002 |
| 0005 Framework and hosting | Next.js on Vercel: one deploy covers the page, API and firewall | Accepted |
| 0006 Rate limiting | Vercel firewall rules, not in-memory counters, which don't hold across instances | Accepted (C-11) |
| 0007 Sentence-level streaming | Safety needs whole sentences, and so does the voice, so nothing is lost | Accepted (C-4) |
