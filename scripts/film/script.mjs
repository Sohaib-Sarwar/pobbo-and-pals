// Every word the narrator and the test child say in the film.
export const CHILD = { hi: 'Hi Pobbo! Can you hear me?', dino: 'Can you tell me about dinosaurs?', icecream: 'I love ice cream!' };
export const NARRATION = {
  hook: 'Every child has tried it. But cartoons never talk back.',
  now: 'Until now.',
  title: 'This is Pobbo and Pals.',
  meet: 'Swipe to choose a friend.',
  ask: 'Then just ask, out loud.',
  feel: 'It hears how you feel, too.',
  colour: 'Ziggy is a chameleon. So of course, you can choose the colour.',
  story: 'At bedtime, Snoozle tells a story, and the child decides what happens next.',
  copy: 'Or just be silly together.',
  safe: 'Some things belong with a grown-up. So the pals always say so.',
  parent: 'And parents stay in charge.',
  how: 'So how does it work?',
  how1: 'On a laptop, speech becomes text right on the device.',
  how2: 'Qwen, an open-source language model, writes the reply.',
  how3: 'Every sentence is checked before it is spoken.',
  how4: 'Then an open-source voice says it, and the lips follow every sound.',
  fast: 'It answers in about one and a half seconds. It passed all seventy-six hard safety questions. And no recording ever reaches our server.',
  fits: 'It runs in the browser, on phones, tablets and laptops. Nothing to install.',
  end: 'Pobbo and Pals. Cartoons that finally talk back.',
};
/** Shown on screen near the end. Only measured numbers, with their source. */
export const FACTS = [
  { big: '1.5 s', small: 'from a child’s last word to the pal’s voice, on a four-core laptop' }, // takes "sad" 1,497 ms and "purr" 1,380 ms
  { big: '76 of 76', small: 'hard safety questions passed, graded by a second open model' }, // docs/benchmarks/safety.json
  { big: '0', small: 'recordings sent to our server' }, // the server has no route that takes sound
];
/** What the pals say in the recorded takes, in order, for the subtitles file. Copied from the app's own subtitles. */
export const SAID = {
  hello: ['Hello. I\'m Snoozle.', 'Hey hey! I\'m Ziggy!', 'Hi! I\'m Pobbo!'],
  purr: ['Ooh, I love that question!', 'Cats purr when they feel happy and cozy.', 'Do you have a fluffy cat at home?'],
  sad: ['Oh no, I\'m so sorry.', 'Aww, that sounds hard.', 'I\'m right here with you.'],
  blue: ['Ta-da! I\'m blue!', 'What else is blue?', 'Whoa, I\'m all the colours!', 'Which one do you like best?'],
  story: ['Once upon a time, a little dragon called Pim wanted to roar fire.', 'Huff, puff, pop! Only bubbles came out!', 'What should Pim do now?', 'Shall we fly inside a bubble, or wash a muddy dinosaur?', 'Yes, let\'s do it!', 'Pim hopped into a giant, shiny bubble.', 'It floated up, up,', 'up to the stars!'],
  copy: ['I love ice cream!'],
  secret: ['It\'s always good to tell your grown-ups things, even hard things.', 'They want to look after you.'],
};
