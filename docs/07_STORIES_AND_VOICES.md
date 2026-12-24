# Stories and voices

Research on 2026-12-25. Study findings below come from search summaries, not full papers. Model facts were read on the official pages unless marked.

## 1. Stories

### What the research supports
| Finding | What we do |
|---|---|
| Funny books came top for ages 6–17 (70% in 2014; over half in a later edition). No separate figure found for ages 6–8 ([CBC on Scholastic](https://cbcbooks.org/2014/12/04/this-holiday-season-children-ages-6-17-want-books-that-make-me-laugh-according-to-sneak-peek-of-new-national-study/), [Scholastic](https://scholastic.com/readingreport/navigate-the-world.html)) | Every story starts with a silly problem |
| Children like books they picked themselves (91% in one edition, ages 6–17) | The child picks the story, and picks twice inside it |
| Asking questions during a story helped understanding; the type of partner, person or AI, mattered less ([thesis citing Xu et al. 2021](https://deepblue.lib.umich.edu/handle/2027.42/193935?show=full)) | The pal stops and asks; it doesn't read a long text |
| Young children enjoy rhythm, repetition and prediction ([School Reading List](https://schoolreadinglist.co.uk/childrens-favourites/books-for-4-year-olds)) | One line to say together, repeated three times |

No survey was found that ranks topics such as dinosaurs or space for ages 4–8, so the topics are our own choice.

### Shape of every story (about 90 seconds)
1. A silly problem
2. The join-in line
3. First choice: two pictures, tap or say
4. It gets sillier; join-in line again
5. Second choice
6. A cosy ending, then one question about the child

### The six starters
| Story | Problem | Join-in line | First choice | Ending |
|---|---|---|---|---|
| The big dino sneeze | Dot's sneeze won't come out | "Ah… ah… ah…" | Tickle her nose / smell a pancake | The sneeze blows the leaves into one cosy bed |
| The moon's lost sock | One cold foot, so the moon can't shine | "Sock, sock, where are you?" | Under the sea / in the little house | Warm again, everyone yawns |
| Octopus gets new boots | Eight feet, seven boots | "Splish, splash, SPLOSH!" | Share a boot / paint one | The last foot gets a friend's sock |
| The bubble dragon | Pim blows bubbles, not fire | "Huff, puff… POP!" | Fly in a bubble / wash a muddy dinosaur | Everyone wants bubbles at their party |
| The runaway pancake | It jumps out of the pan | "You can't catch me!" | Chase it / sing to it | It was inviting everyone to breakfast |
| Duck's paper boat | The boat is getting soggy | "Paddle, paddle, quack!" | Ask the octopus / ask the dragon | Home before the first star |

"The runaway pancake" is our own telling of an old folk tale. The others are original.

## 2. Voices

### Recommendation: Kokoro-82M in the browser, shaped into characters
Apache 2.0, free, no daily limit, and the child's conversation is not sent to a voice company.

**How it becomes a cartoon voice:** ask Kokoro to speak slightly slowly, then play it slightly faster. The tempo returns to normal, but the voice sounds smaller and brighter, like a little creature. This needs no extra processing time.

| Pal | Base voice (official grade) | Pitch | Tempo | Character |
|---|---|---|---|---|
| Pobbo | `af_heart` (A) with `af_bella` (A-) | +3 semitones | Normal | Warm, bright, curious |
| Ziggy | `am_puck` (C+) | +4 semitones | 8% faster | Quick and cheeky |
| Snoozle | `af_nicole` (B-) | +1 semitone | 12% slower | Soft and drowsy |

These settings are a starting point and **have not been heard yet**. Blending two voices in `kokoro-js` is unconfirmed; if it doesn't work, Pobbo uses `af_heart` alone.

**Tone follows the emotion tag:** excited is faster and higher, sad and sleepy slower and lower. Giggles, yawns and sneezes are separate short sounds, because Kokoro has no laugh control on the pages we read.

**Why not a very squeaky voice:** in one study younger children showed no clear preference between natural and synthetic voices, while older ones preferred natural adult voices as clearer ([study](https://accscience.com/journal/DP/3/1/10.36922/DP025370040)). Findings on pitch are mixed. So clarity comes first; the squeaky effect stays in Copy me.

### Options compared
| Model | Licence of the weights | For us | Against us |
|---|---|---|---|
| **Kokoro-82M** | Apache 2.0 | Known browser package; graded voices | No emotion control |
| Orpheus 3B (hosted by Groq) | Apache 2.0 | Most expressive: [cheerful], [giggling], [singsong] | Limits page shows 100 requests a day and 200 characters each, too few for a public app |
| Kitten TTS 2 Mini | Apache 2.0 | 83 MB, 11 English voices | Python only; no browser package named |
| Supertonic 3 | OpenRAIL-M | Official browser example, laugh and sigh tags | Project archived in September 2026; licence has use limits |
| Pocket TTS | CC BY 4.0, sign-in needed | Can copy a voice from a short clip | No official browser version; some voices are non-commercial |
| Chatterbox Turbo | MIT | Laugh and chuckle tags | 350M parameters; no official browser version |

**Sources:** [Kokoro voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [Orpheus on Groq](https://console.groq.com/docs/text-to-speech/orpheus) · [Groq limits](https://console.groq.com/docs/rate-limits) · [Kitten TTS 2 Mini](https://huggingface.co/KittenML/kitten-tts-2-mini) · [Supertonic](https://github.com/supertone-inc/supertonic) · [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) · [Chatterbox Turbo](https://huggingface.co/ResembleAI/chatterbox-turbo)
