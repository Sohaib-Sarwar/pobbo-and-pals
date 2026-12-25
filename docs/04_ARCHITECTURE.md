# System architecture

| Field | Value |
|---|---|
| Document | PNP-ARC-001, version 2.0 |
| Date | 2026-12-25 |
| Describes | The system as built and running at [pobbo-and-pals.vercel.app](https://pobbo-and-pals.vercel.app) |

![Architecture: the device listens, speaks and acts; the server checks, thinks and checks again](media/architecture.png)

## 1. Four ideas

1. **The device does the talking.** Listening, voice, lips and animation run in the browser. The server only guards the language model.
2. **Whole, checked sentences.** The server releases a sentence after it has passed the safety check, so nothing is ever taken back.
3. **The pal never waits.** The face, recorded lines and the browser's own speech tools work before any model has loaded.
4. **Every outside part can fail.** Each model has a backup, and the last backup is a recorded line.

## 2. Containers

```mermaid
flowchart LR
  subgraph Device["On the device"]
    direction TB
    UI["Screens<br/>Next.js, React"]
    CONV["Conversation<br/>plain TypeScript class"]
    EARS["Ears worker<br/>Moonshine Base"]
    VOICE["Voice worker<br/>Kokoro-82M and lip sync"]
    ACTOR["Avatar engine<br/>three.js, own shaders"]
    UI --> CONV
    EARS --> CONV --> VOICE --> ACTOR
    CONV --> ACTOR
  end
  subgraph Server["Vercel function"]
    direction TB
    CHAT["/api/chat<br/>checks and streams"]
    ROUTER["Router<br/>tries hosts in order"]
    CHAT --> ROUTER
  end
  GROQ["Groq<br/>Qwen 3.8 27B<br/>gpt-oss 20B, 120B"]
  CF["Cloudflare Workers AI<br/>Gemma 4 26B<br/>gpt-oss 20B"]
  HF["Hugging Face<br/>model files, once"]

  CONV -- "text only" --> CHAT
  CHAT -- "checked, signed sentences" --> CONV
  ROUTER --> GROQ
  ROUTER -. "busy or down" .-> CF
  HF -. "first visit" .-> EARS
  HF -. "first visit" .-> VOICE
```

| Part | Where | Code |
|---|---|---|
| Conversation | device | `lib/state/conversation.ts` |
| Listening | device | `lib/speech/localEars.ts`, `ears.ts`, `worker/ears.js` |
| Voice and lips | device | `lib/speech/palVoice.ts`, `worker/voice.js`, `worker/lipsync.js` |
| Avatar | device | `lib/avatar/` |
| Chat endpoint | server | `lib/chat/handler.ts` |
| Safety | server | `lib/safety/` |
| Model hosts | server | `lib/llm/router.ts`, `provider.ts` |

The conversation class receives the ears, the voice, the body and the network as arguments. It knows nothing about browsers or hosts, so its paths are tested without them.

## 3. One spoken turn

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant D as Device
  participant S as Server
  participant L as Language model
  C->>D: "I feel sad. My balloon popped."
  Note over D: words appear while the child talks
  Note over D: 0.62 s of quiet ends the turn
  D->>D: caring face at once, before any reply
  D->>S: text and the last turns
  S->>S: check the words, hide personal details
  S->>L: safety prompt, pal, history
  L-->>S: "[sad] Aww, that sounds hard."
  S->>S: check, sign
  S-->>D: sentence 1
  D-->>C: recorded opener plays, lips and arms move
  L-->>S: sentences 2 and 3
  S-->>D: checked and sent one at a time
  D-->>C: live voice, sentence after sentence
```

**A turn ends sooner when the child is finished, and later when not.** After "because", "and" or "the", the pal waits 2.2 times longer.

**The draft is usually the answer.** The first pause (0.17 s) starts a transcription. If nothing more is said, that text is ready before the turn ends. On a slow laptop it may still be running at that moment: then its result is used, not made again.

**Fixed questions get fixed answers.** "Can you hear me?" is answered without a model, so the first thing a child tries always works.

**The voice is cleaned.** At slow speeds Kokoro hums and clicks for up to a quarter of a second before the first word, and hisses after the last. `firstWord` in `lib/speech/worker/recipes.js` finds the first vowel: it is loud between 450 and 3200 Hz, and either has pitch there or follows a short silence. The hum has neither. It then steps back as far as the first letter needs: 130 ms for a pop, 150 ms for a breath, almost nothing for a vowel. `trim` cuts the hiss and fades both edges. The live voice, the recorded lines and the film share this code.

On 60 lines (36 used for tuning, 24 new), Moonshine heard an extra word at the start of 26 before cleaning and of 4 after. No first word was lost.

**The opener is recorded.** The model is told to start with one of a fixed list of openers. Those are recorded in the pal's own voice, so sound starts while Kokoro makes the next sentence.

## 4. Inside `/api/chat`

```mermaid
flowchart TB
  REQ["Request"] --> V["Validate<br/>shape, size, same site"]
  V --> IN{"Dangerous words?"}
  IN -- yes --> FIXED["Fixed, kind answer<br/>no model is called"]
  IN -- no --> LIM{"Too many<br/>this minute?"}
  LIM -- yes --> AWAY["Unavailable<br/>the pal says a recorded line"]
  LIM -- no --> MASK["Hide personal details<br/>drop unsigned history"]
  MASK --> MODEL["Safety prompt and model<br/>with backups"]
  MODEL --> PARSE["Split into sentences<br/>read each feeling"]
  PARSE --> OUT{"Sentence safe?"}
  OUT -- yes --> SEND["Sign and send"]
  OUT -- no --> REDIR["Kind change of subject<br/>and stop"]
```

- Dangerous words are checked before the limit, so a child whose words match a danger rule always gets an answer.
- Each check also reads the end of the reply so far, so a meaning split over two sentences is caught.
- Every sentence is signed (HMAC, tied to session, pal, turn and position). Forged or edited pal lines are dropped from the history.
- Logs hold timings and counts. The log type has no field for words.

## 5. When something fails

| What fails | What the child gets |
|---|---|
| Qwen is busy or gives no word in 3 s | gpt-oss 20B, then gpt-oss 120B on the same host |
| Groq is down | Gemma 4, then gpt-oss 20B on Cloudflare |
| Every host is down | A recorded sleepy line |
| Voice model is loading, slow or missing | Recorded lines, and the browser's own voice for new sentences |
| Listening model is loading or missing | The browser's own recognition |
| No microphone | Typing, and pictures to tap in stories |

Once a word of a reply has been sent, the host is never changed, so nothing is said twice. A host that says "too many requests" is skipped until its quota returns.

## 6. Conversation states

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> listening: microphone tapped
  idle --> thinking: typed words or a picture choice
  idle --> sleeping: 90 s of quiet
  listening --> thinking: the child stops talking
  listening --> speaking: a colour for Ziggy
  listening --> idle: nothing heard
  thinking --> speaking: first sentence ready
  speaking --> listening: tapped, or a spoken turn ends
  speaking --> idle: a typed turn ends
  sleeping --> listening: microphone tapped
  sleeping --> idle: the pal is touched
```

Every new action cancels the one before it through a single `AbortController`: sound, microphone and model stop together. A touch makes the pal react and never cuts off a reply. Colour requests, the copy game and story beginnings need no language model.

## 7. The avatar

- Each pal is one drawing, cut into parts (body, arms, ears, tail) on curved surfaces. Eyes, mouth, light and colour are drawn live in shaders.
- Nine feelings, plus reactions such as a giggle, a yawn and a sneeze. Values move on springs in small fixed steps, so any motion can interrupt any other at any frame rate.
- **Lips:** the sound gives how far the mouth opens, and the letters give its shape: closed for m, b and p, round for o and u. The track has 50 steps a second and is played from the audio clock, corrected for the delay of the speaker.
- One audio device is shared by all pals and opened early. Opening one per pal froze each swipe for up to 0.4 s.

## 8. Privacy

| Data | Leaves the device? | Kept? |
|---|---|---|
| Voice, on a computer | No, once the listening model has loaded | No |
| Voice, on a phone or while loading | To the browser's maker, for recognition | Not by us |
| Words | To our server for a moment, then to the model host, with the personal details we detect hidden | Not by us |
| Copy-game recording | No | Dropped after it has been played |
| Settings | No | On the device, erased by "Forget everything" |

Groq and Cloudflare handle text under their own terms.

## 9. Threats

| Threat | Answer |
|---|---|
| Prompt injection | Fixed server prompt, input rules, signed history, and the output check as the last fence |
| Forged history | Signatures: only pal lines we said, in the order we said them |
| Personal details leaking | Hidden before the model call when detected, and a pal is told never to ask for them |
| Flooding | 20 questions a minute per visitor, 8 KB limit, 15 s limit, no calls from other sites' pages, an off switch (`CHAT_ENABLED`) |
| Cost | No paid plan is attached to any model host |
| Harmful page content | Strict Content Security Policy; replies are shown as plain text |
| Leaked keys | Keys exist only on the server; errors name a setting and never its value |

The limit is counted in memory, per server instance. It stops one busy visitor, not a determined attacker. A Vercel firewall rule is the next step before a public launch.

## 10. Measured speed

All numbers are from 2026-12-25. Sources: `docs/benchmarks/`, and the recordings used in the film.

| What | Result |
|---|---|
| Last word to first sound, answers from the model (film, 2 turns, four-core laptop) | 1.2 s (Qwen) and 1.7 s (gpt-oss 20B) |
| Last word to first sound: colour change, fixed answer, copy game (film) | 0.7 s, 0.7 s, 0.8 s |
| Live site, question sent to first checked sentence (12 questions) | 0.77 s middle, 1.50 s at 95% |
| Qwen on Groq, first word (10 questions) | 0.32 s middle, 0.46 s at 95% |
| Lips and sound apart | 10 ms middle |

In the film, Qwen on Groq answers "I feel sad". The backup, gpt-oss 20B, answers "Why do cats purr?" and the story choice, because testing had used up Qwen's free daily quota. For the same reason, most live answers in the 12-question run came from gpt-oss 120B. The original target of 1 s is **not** met for answers from the model. The pause that ends a turn and the model's first sentence take most of that time.

## 11. Decisions

| # | Decision | Why |
|---|---|---|
| 1 | **Qwen 3.8 27B** first | As fast as gpt-oss 20B in the test (0.32 s against 0.31 s), and it marks nearly every sentence with a feeling (31 of 32) |
| 2 | **Kokoro-82M** in the browser | Open (Apache 2.0), small, and its voices can be blended into one per pal. No voice service to pay for or to send words to |
| 3 | **Moonshine Base** on the device, replacing Web Speech as first choice | 86% of a synthetic child's words right against 60%, about 2 s less waiting, and the sound stays on the device |
| 4 | **Own three.js engine**, replacing React Three Fiber | The character needs custom shaders and springs on every part. A wrapper added weight and no help |
| 5 | **Next.js on Vercel**, one deploy | Page, endpoint and security headers live together |
| 6 | **Limit in code**, not yet in the firewall | Works on any host and is covered by tests. Its weakness is stated in section 9 |
| 7 | **Sentence streaming**, not word streaming | Safety and voice both need whole sentences |
| 8 | **US region** | Measured from Pakistan against Singapore on small samples: 0.81 s against 0.87 s |
| 9 | **No voice on the server** | Tried and removed: 7 s to make 4.7 s of speech |
| 10 | **Plain CSS and plain `fetch`**, no Tailwind, no AI SDK | Two small jobs that did not need a library |

## 12. Known limits

- Phones use the browser's own voice for new sentences, so a pal sounds different there from its recorded lines.
- The listening test used a synthetic child's voice. Real children, accents and noisy rooms are untested.
- The model can still be wrong. The safety test covers 76 written prompts, not every possible one.
- The free model quota is limited each day. After that, backups answer.
