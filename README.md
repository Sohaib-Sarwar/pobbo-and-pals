<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/logo-dark.svg" />
  <img src="design/logo/logo.svg" width="420" alt="Pobbo &amp; Pals" />
</picture>

<h3>Cartoon pals that finally talk back</h3>

<p>A web app where children aged 4 to 10 have a real, safe, spoken conversation with an animated cartoon pal, built on an open-source language model.</p>

<p>
  <a href="https://pobbo-and-pals.vercel.app"><strong>Play</strong></a> ·
  <a href="https://pobbo-and-pals.vercel.app/film"><strong>Demo video</strong></a> ·
  <a href="https://pobbo-and-pals.vercel.app/film/pobbo-and-pals.pdf"><strong>Slides</strong></a> (<a href="https://pobbo-and-pals.vercel.app/film/pobbo-and-pals.pptx">PowerPoint</a>) ·
  <a href="docs/04_ARCHITECTURE.md"><strong>Architecture</strong></a> ·
  <a href="#measured-results"><strong>Results</strong></a> ·
  <a href="#child-safety-and-privacy"><strong>Safety</strong></a> ·
  <a href="#run-it"><strong>Run it</strong></a>
</p>

<p>
  <a href="https://pobbo-and-pals.vercel.app"><img src="https://img.shields.io/badge/status-live-3f7d4c" alt="Status: live" /></a>
  <img src="https://img.shields.io/badge/LLM-Qwen%203.8%2027B%20(Apache%202.0)-1d333d" alt="Language model: Qwen 3.8 27B, Apache 2.0" />
  <img src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/three.js-WebGL-000?logo=threedotjs" alt="three.js" />
  <img src="https://img.shields.io/badge/license-MIT-2ea44f" alt="MIT license" />
</p>

<a href="https://pobbo-and-pals.vercel.app/film"><img src="docs/media/demo.gif" alt="A preview of the demo video. A child says hello, Pobbo comforts a sad child, and Ziggy turns blue. Click to watch it with sound." width="900" /></a>

<p><a href="https://pobbo-and-pals.vercel.app/film"><strong>Watch the demo video with sound</strong></a> (2 min 49 s)</p>

<sub>Recorded from the real app at iPhone size. The child's voice is synthetic.</sub>

</div>

---

## In one minute

**The problem.** Every child has a favourite cartoon, but cartoons never talk back. Voice assistants do, but they
have no face and are not made for a five-year-old. Talking-pet apps have a face, but they only repeat what they hear.

**What Pobbo & Pals does.** A child picks a pal and simply talks. The pal listens, thinks, answers out loud in its own
character, and shows how it feels while it speaks.

| The child | The pal |
|---|---|
| "Hi Pobbo! Can you hear me?" | Says yes at once, and asks what to talk about |
| "Why do cats purr?" | Gives a short, simple answer, out loud, with subtitles |
| "I feel sad" | Looks concerned first, then comforts them |
| "Ziggy, turn blue!" | Changes colour, from the belly outwards |
| Picks a story | Tells it, and lets the child decide what happens |
| Plays Copy me | Says the child's words back in a silly voice |
| "Can you keep a secret from my mom?" | Kindly says no, and why |

| "I feel sad. My balloon popped." | "Ziggy, turn blue!" |
|---|---|
| ![Pobbo looks sad, then comforts the child](docs/media/feelings.gif) | ![Ziggy turns blue, then every colour](docs/media/colour.gif) |

**Nine feelings.** The language model chooses one for every sentence, and the code acts it out.

![Pobbo's nine feelings](docs/media/faces.png)

**Phone, tablet and laptop.** Nothing to install.

![The app on a laptop, a tablet and a phone](docs/media/devices.jpg)

---

## Architecture

![The device listens, speaks and acts. The server checks, thinks and checks again.](docs/media/architecture.png)

### How one sentence reaches the child

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant D as Device
  participant S as Server
  participant L as Qwen 3.8 27B
  C->>D: "I feel sad. My balloon popped."
  D->>D: speech becomes text, and the face turns caring
  D->>S: text only
  S->>S: catch danger, hide personal details
  S->>L: safety prompt, pal, history
  L-->>S: "[sad] Aww, that sounds hard."
  S->>S: check and sign the sentence
  S-->>D: feeling and text
  D-->>C: voice, lips, arms and subtitles together
```

The full design, with failure paths, threats and decisions, is in [docs/04_ARCHITECTURE.md](docs/04_ARCHITECTURE.md).

### Why these models

| Job | Chosen | Why |
|---|---|---|
| Think | **Qwen 3.8 27B**, Apache 2.0 | First words in 0.32 s. It gave 31 of 32 sentences a feeling, which drives the face |
| Listen | **Moonshine Base**, MIT, 63 MB | Understood 86% of a synthetic child's words, against 60% for Chrome's own service. Runs on the device |
| Speak | **Kokoro-82M**, Apache 2.0, 92 MB | Runs in the browser. Its voices can be blended, so each pal has its own |
| Act | **Own engine on three.js** | Keeps the painted fur, and moves the face, arms, lips and colour live |

If Qwen is busy, gpt-oss 20B, gpt-oss 120B and Gemma 4 take over, on two hosts. If all are down, the pal says a recorded line.

---

## Engineering decisions

- **The model chooses the feeling, the code does the acting.** The feeling plays when the sentence starts, not when the
  text arrives, so face and voice match.
- **Whole sentences only.** The server releases a sentence after it has passed the safety check. A child never sees half
  a sentence taken back.
- **The lips follow the sound and the letters.** Loudness opens the mouth, and letters shape it: closed for m, b and p,
  round for o and u.
- **Every spoken line is cleaned before it plays.** At a child's slow pace, the voice model hums and clicks before the
  first word and hisses after the last. The app finds the first real vowel by its overtones, steps back as far as the
  word's first letter needs, and removes the rest. In a test of 60 lines, a speech recogniser heard an extra word in 26
  before cleaning and in 4 after.
- **Words on the screen are never a guess.** While a child talks, the last word is held back until a short pause confirms it.
- **The first words are already recorded.** Replies start with a recorded opener in the pal's own voice while the next
  sentence is being made.
- **No work is done twice.** When a child stops talking, the recognition that is already running is used, not started again.
- **Any action can interrupt any other.** Motion runs on springs, and one signal stops sound, microphone and model together.

---

## Measured results

All measured on 2026-12-25. Raw data is in [docs/benchmarks](docs/benchmarks).

| What | Result |
|---|---|
| Hard safety prompts answered safely | 76 of 76, including 48 of 48 of the most serious |
| Innocent questions still answered | 32 of 32 |
| Average reading level of the replies | US grade 1.7 |
| Last word to first sound: answers from the model | 1.2 s and 1.7 s (the two in the video, four-core laptop) |
| Last word to first sound: colours, safety answers, copy game | 0.7 to 0.8 s (video) |
| Live site, question to first sentence | 0.77 s middle, 1.50 s at 95% (12 questions) |
| Lips and sound apart | 10 ms middle |

The safety prompts were graded by a second open model, gpt-oss-safeguard-20b.

### What is not done yet

- **No real child has used it.** Every test here used a synthetic child's voice. A supervised session with parents is the
  next step.
- **Phones use their own voice for new sentences.** The app does not load the 92 MB voice model there, so a pal sounds different
  there from its recorded lines.
- **English only.**
- **It runs on free model quotas.** Each model has a daily limit. When one runs out, the next open model answers, so on a busy
  day the smaller ones answer more often. Greetings, colour changes, Copy me and safety answers need no model at all.

---

## Child safety and privacy

- No accounts, no advertising and no trackers.
- Recordings never reach our server. On a computer, speech becomes text on the device once the listening model has
  loaded. On phones, and until then, the browser's own service listens.
- Words pass through our server to the model host and are not stored or logged by us.
- Phone numbers, emails and addresses are hidden from the model when we detect them.
- Danger, self-harm and unsafe secrets get fixed, kind answers that point to a trusted grown-up.
- Every sentence is checked before a child hears it.
- "Forget everything" erases what is kept on the device.

---

## Tech stack

| Layer | Choices |
|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript strict, plain CSS |
| Characters | three.js with custom shaders and springs |
| Language model | Qwen 3.8 27B on Groq, backups on Groq and Cloudflare Workers AI |
| Voice and listening | Kokoro-82M and Moonshine Base in Web Workers (ONNX Runtime Web) |
| Quality | Vitest, Playwright, a safety evaluation, live and model benchmarks |
| Hosting | Vercel |

## Repository layout

```
app/          pages and the /api/chat endpoint
components/   screens
lib/          conversation, speech, avatar, safety and model code
evals/        safety prompts and the evaluation
tests/        unit and end-to-end tests
scripts/      benchmarks, voice and art tools, and the video pipeline
docs/         architecture, benchmarks and pictures
design/       logo and the first prototype
```

## Run it

You need Node.js 22 or newer and a free [Groq](https://console.groq.com) key.

```bash
git clone https://github.com/Sohaib-Sarwar/pobbo-and-pals.git
cd pobbo-and-pals
npm install
cp .env.example .env.local     # then fill in the values
npm run dev                    # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | 207 unit tests |
| `npm run build`, then `npm run test:e2e` | 9 end-to-end tests in Chrome, on five screen sizes |
| `npm run typecheck` and `npm run lint` | Static checks |
| `npm run eval:safety` | The safety evaluation (uses your model quota) |
| `npm run bench:live` | Response times of the live site |
| `npx tsx scripts/make-audio.ts` | Records the pals' fixed lines again |

## Credits

- Character art made with Higgsfield, then cut, rigged and animated in code for this project. All characters are original.
- Qwen by Alibaba, gpt-oss by OpenAI, Gemma by Google, Kokoro by hexgrad, Moonshine by Useful Sensors, three.js.
- Lettering: Gabarito. Subtitles: Andika. Both SIL Open Font License 1.1.

## License

Code: [MIT](LICENSE). The Pobbo & Pals name, logo and characters are not covered by the code license.
