// node design/prototype/colours.test.mjs
import { colourRequest, surprise, COLOURS } from './colours.js';
const cases = [['Turn blue!', 'blue'], ['blue', 'blue'], ['Colour blue', 'blue'], ['color red please', 'red'], ['Ziggy, turn blue!', 'blue'], ['can you be purple', 'purple'], ['Make yourself pink', 'pink'], ['be gray', 'grey'], ['I want you to be orange', 'orange'], ['change from green to yellow', 'yellow'], ['turn into a rainbow', 'rainbow'],
  ['Change your colour!', 'surprise'], ['change your color', 'surprise'], ['now do a different colour', 'surprise'], ['Now change your colour!', 'surprise'],
  ['my shirt is blue', null], ['why is the sky blue', null], ['I like red', null], ['don’t turn blue', null], ["don't change colour", null], ['what colour are you', null], ['tell me a story', null], ['I am tired', null], ['', null], ['I ate an orange', null], ['the grass is green', null]];
let bad = 0; for (const [said, want] of cases) { const got = colourRequest(said); if (got !== want) { bad++; console.log(`FAIL "${said}": wanted ${want}, got ${got}`); } }
for (const c of Object.keys(COLOURS)) for (let i = 0; i < 40; i++) if (surprise(c) === c) { bad++; console.log('FAIL surprise repeats', c); break; }
console.log(`colour commands: ${cases.length} phrases, ${bad} failed`); process.exit(bad ? 1 : 0);
