<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/logo/logo-dark.svg" />
  <img src="design/logo/logo.svg" width="420" alt="Pobbo &amp; Pals" />
</picture>

<h3>Cartoon pals that finally talk back</h3>

<p>A web app where children aged 4 to 10 have a real, safe, spoken conversation with an animated cartoon pal, powered by an open-source language model.</p>

<p>
  <a href="#in-one-minute"><strong>Overview</strong></a> ·
  <a href="#preview"><strong>Preview</strong></a> ·
  <a href="#project-status"><strong>Status</strong></a> ·
  <a href="#architecture"><strong>Architecture</strong></a> ·
  <a href="#engineering-decisions"><strong>Engineering</strong></a> ·
  <a href="#child-safety-and-privacy"><strong>Safety</strong></a> ·
  <a href="#tech-stack"><strong>Tech stack</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/status-in%20development-c9781a" alt="Status: in development" />
  <img src="https://img.shields.io/badge/LLM-open%20weights%20(Apache%202.0)-1d333d" alt="Open-weight LLM, Apache 2.0" />
  <img src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/three.js-WebGL-000?logo=threedotjs" alt="three.js" />
  <img src="https://img.shields.io/badge/license-MIT-2ea44f" alt="MIT license" />
</p>

<img src="docs/media/dashboard.png" alt="The Pobbo &amp; Pals home screen: three pals, and buttons for Story, Talk and Copy me" width="900" />

<sub>The home screen, from the working design prototype.</sub>

</div>

<table>
  <tr>
    <td align="center"><b>Talks, not types</b><br/><sub>voice first, with word-by-word subtitles; built for children who cannot read yet</sub></td>
    <td align="center"><b>Expressive</b><br/><sub>face, arms and body react to what is said, sentence by sentence</sub></td>
    <td align="center"><b>Safe by design</b><br/><sub>every sentence is checked on the server before a child hears it</sub></td>
    <td align="center"><b>Open source AI</b><br/><sub>open-weight language and voice models, all Apache 2.0</sub></td>
  </tr>
</table>

---

## In one minute

**The problem.** Every child has a favourite cartoon, but cartoons never talk back. Voice assistants do, but they
have no face and are not made for a five-year-old. Talking-pet apps have a face, but they only repeat what they hear.

**What Pobbo & Pals does.** A child picks a pal and simply talks. The pal listens, thinks, answers out loud in its own
character, and shows how it feels while it speaks.

| The child does this | The pal responds |
|---|---|
| Asks "Why is the sky blue?" | A short, simple answer, spoken aloud with subtitles and gestures |
| Says "I'm sad" | Looks concerned first, then comforts them |
| Says "Ziggy, turn blue!" | Ziggy the chameleon changes colour, from the belly outwards |
| Picks a story | An interactive story with choices, where the child helps solve the problem |
| Tickles, pokes or taps the pal | Giggles, gets dizzy or sneezes |

**Meet the pals**

| Pobbo | Ziggy | Snoozle |
|---|---|---|
| Cheerful and gentle, with one floppy ear | A curious chameleon who changes colour | A calm, sleepy friend in a night cap |

All characters are original.

---

## Preview

These clips are recorded from the design prototype. The characters, expressions and screens run live in the browser;
the conversation in them is scripted until the language model is connected.

| Pobbo answers a question | Ziggy changes colour when asked |
|---|---|
| ![Pobbo listens, thinks and answers with subtitles](docs/media/pobbo-talking.gif) | ![Ziggy turns blue, then every colour](docs/media/ziggy-colour.gif) |
| **Pick a story** | **Expressions** |
| ![Story picker with six picture cards](docs/media/story.png) | ![Pobbo's expressions](docs/media/pobbo-faces.png) |

---

## Project status

| Area | State |
|---|---|
| Requirements, architecture and implementation plan | Written, in review |
| Characters, expressions, screens and logo | Working prototype, in review |
| Conversation (listen, think, speak) with the open-source model | Next |
| Safety layer and its evaluation | Next |
| Public deployment, demo video | Planned |

**Checked on the prototype so far**

| Check | Result |
|---|---|
| Character events (17 events, 5 frame rates from 10 to 144 fps) | 235 runs, 0 problems |
| Layouts (4 screens, 6 sizes from 360 × 640 to 1920 × 1080) | 24 checked, 0 problems |
| Colour requests understood ("turn blue", "don't turn blue", "change your colour") | 26 phrases, 0 failed |
| Frame rate of the home screen, Chrome on Intel Iris Xe graphics | 60 fps |

Response time and safety scores will be published here once they have been measured.

---

## Architecture

The browser does the heavy work: listening, voice, lip movement and animation all run on the child's device. The
server has one job, which is to guard the language model.

```mermaid
flowchart TB
  subgraph Browser["Browser"]
    HOME["Home screen<br/>pick a pal"]
    PLAY["Play screen<br/>React · three.js"]
    STT["Speech recognition<br/>Web Speech + voice detection"]
    VOICE["Voice worker<br/>Kokoro-82M"]
    FACE["Character engine<br/>expressions · arms · lip sync"]
  end
  subgraph Server["Vercel"]
    LIMIT["Rate limit"]
    CHAT["/api/chat<br/>safety and streaming"]
  end
  P1["Groq<br/>Qwen3.8 27B, then gpt-oss-20b"]
  P2["Cloudflare Workers AI<br/>gpt-oss-20b"]

  HOME --> PLAY
  PLAY <--> STT
  PLAY --> VOICE --> FACE
  PLAY -- "text only, never audio" --> LIMIT --> CHAT
  CHAT --> P1
  CHAT -. "if busy or down" .-> P2
```

### How one sentence reaches the child

```mermaid
sequenceDiagram
  autonumber
  participant C as Child
  participant B as Browser
  participant S as /api/chat
  participant L as Language model
  C->>B: "Why is the sky blue?"
  B->>B: listening pose, then thinking face
  B->>S: text of the question
  S->>S: mask personal details, check the question
  S->>L: safety prompt + pal's character + recent turns
  L-->>S: "[surprised] Ooh, I love that question!"
  S->>S: read the emotion, check the sentence
  S-->>B: { emotion, text }
  B->>B: Kokoro makes the voice
  B-->>C: speaks, with the matching face, gestures and subtitles
```

---

## Engineering decisions

- **The model chooses the feeling, the code does the acting.** The model marks each sentence with one emotion from a
  fixed list. The app plays that emotion when the sentence starts, not when the text arrives, so face and voice match.
- **Whole sentences only.** The server releases a sentence after it has passed the safety filter. A child never sees
  half a sentence taken back.
- **The pal never freezes.** The thinking face, blinking and breathing do not depend on the network. If every model
  host is down, the pal says a recorded line and offers a story.
- **Real joints, real springs.** Each arm has a shoulder and an elbow with fixed lengths, driven by springs with small
  fixed time steps. Any reaction can interrupt any other, at any frame rate.
- **Everything outside is replaceable.** Models, voices and speech recognition sit behind adapters and are chosen by
  configuration.
- **Measured, not claimed.** Response time will be shown live in the app and exported by a benchmark script.

---

## Child safety and privacy

These are requirements of the product, and each has a planned test:

- No accounts, no advertising and no trackers.
- Audio is never sent to our server and never stored. The parent page explains whether speech is recognised on the
  device or by the browser's own service.
- Conversations are not logged on the server. Settings stay on the device, and "Forget me" erases them.
- Personal details such as phone numbers and addresses are masked before text reaches the language model.
- Questions and answers are both filtered. Serious topics get a fixed, kind reply that points to a trusted grown-up.
- Before release, at least 60 adversarial prompts must pass at 95% or better, and at 100% for the most serious
  categories. At least 30 innocent prompts are tested too, so normal questions are not blocked.

---

## Tech stack

| Layer | Choices |
|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4 |
| Characters | three.js with custom shaders: relief surfaces with a live face, jointed arms and colour |
| Language model | Qwen3.8 27B and gpt-oss-20b (both Apache 2.0) on Groq, with Cloudflare Workers AI as backup |
| Voice | Kokoro-82M (Apache 2.0), running in the browser |
| Listening | Web Speech API, Silero voice activity detection |
| Quality | Vitest, Playwright, a safety evaluation set and a latency benchmark |
| Hosting | Vercel |

<sub>The character engine exists today. The other layers are the chosen design and arrive as they are built.</sub>

## Repository layout

```
design/prototype/   the working prototype: character engine, home, play and story screens
design/logo/        logo files (SVG): horizontal, stacked, symbol, favicon; light and dark
docs/               architecture, story and voice research, media for this page
scripts/            logo, character and icon build scripts
```

## Run the prototype

```bash
git clone https://github.com/Sohaib-Sarwar/pobbo-and-pals.git
cd pobbo-and-pals
node design/prototype/serve.mjs      # then open http://localhost:4173/dashboard.html
```

It needs only Node.js and a browser with WebGL. `lab.html` on the same address shows every expression and event.

## Credits

- Character art made with Higgsfield, then cut, rigged and animated in code for this project.
- 3D rendering: three.js (MIT).
- Lettering: Gabarito. Subtitles: Andika. Both SIL Open Font License 1.1.

## License

Code: [MIT](LICENSE). The Pobbo & Pals name, logo and characters are not covered by the code license.
