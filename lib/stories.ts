/** Story starters (FR-10.5): a funny problem, a line to join in on, two picture choices and a cosy ending. The beginning is written by people and recorded, so it starts at once; the model tells the rest. */
import type { Sentence } from './types';

const s = (emotion: Sentence['emotion'], text: string): Sentence => ({ emotion, text });
export const STORY_IDS = ['sneeze', 'sock', 'boots', 'bubble', 'pancake', 'boat'] as const;
export type StoryId = (typeof STORY_IDS)[number];
export interface Story { readonly id: StoryId; readonly icon: string; readonly title: string; readonly problem: string; readonly join: string; readonly choices: readonly [readonly [string, string], readonly [string, string]]; readonly ending: string; readonly begin: readonly Sentence[] }
export const STORIES: readonly Story[] = [
  { id: 'sneeze', icon: 'dino', title: 'The big dino sneeze', problem: 'Dot the dinosaur has a sneeze that will not come out.', join: 'Ah… ah… ah…', choices: [['Tickle her nose', 'parrot'], ['Smell a pancake', 'pancake']], ending: 'The sneeze blows all the leaves into one cosy bed.',
    begin: [s('happy', 'Once upon a time, Dot the dinosaur had a great big sneeze.'), s('surprised', 'Ah, ah, ah! But it would not come out!'), s('thinking', 'How can we help her?'), s('happy', 'Shall we tickle her nose, or smell a pancake?')] },
  { id: 'sock', icon: 'moon', title: 'The moon’s lost sock', problem: 'The moon has one cold foot and cannot shine.', join: 'Sock, sock, where are you?', choices: [['Look under the sea', 'octopus'], ['Look in the little house', 'home']], ending: 'The moon is warm again, and everyone yawns.',
    begin: [s('happy', 'Once upon a time, the moon lost one sock.'), s('sad', 'His foot was so cold that he could not shine.'), s('excited', 'Say it with me: sock, sock, where are you?'), s('happy', 'Shall we look under the sea, or in the little house?')] },
  { id: 'boots', icon: 'octopus', title: 'Octopus gets new boots', problem: 'Olly has eight feet and only seven boots.', join: 'Splish, splash, SPLOSH!', choices: [['Share a boot', 'duck'], ['Paint a new one', 'palette']], ending: 'The last foot gets a friend’s sock, and it is the best one.',
    begin: [s('happy', 'Once upon a time, Olly the octopus got new boots.'), s('surprised', 'But he had eight feet, and only seven boots!'), s('laughing', 'Splish, splash, splosh went his wet foot.'), s('happy', 'Shall we share a boot, or paint a new one?')] },
  { id: 'bubble', icon: 'dragon', title: 'The bubble dragon', problem: 'Pim wants to roar fire, but only bubbles come out.', join: 'Huff, puff… POP!', choices: [['Fly inside a bubble', 'dragon'], ['Wash a muddy dinosaur', 'dino']], ending: 'Everyone wants bubbles at their party, not fire.',
    begin: [s('happy', 'Once upon a time, a little dragon called Pim wanted to roar fire.'), s('surprised', 'Huff, puff, pop! Only bubbles came out!'), s('thinking', 'What should Pim do now?'), s('excited', 'Shall we fly inside a bubble, or wash a muddy dinosaur?')] },
  { id: 'pancake', icon: 'pancake', title: 'The runaway pancake', problem: 'A pancake jumps out of the pan and runs away.', join: 'You can’t catch me!', choices: [['Chase it to the river', 'duck'], ['Call it with a song', 'mic']], ending: 'It was only running to invite everyone to breakfast.',
    begin: [s('happy', 'Once upon a time, a pancake jumped out of the pan.'), s('laughing', "You can't catch me, it said, and it ran out of the door!"), s('thinking', 'How can we stop it?'), s('excited', 'Shall we chase it to the river, or call it with a song?')] },
  { id: 'boat', icon: 'duck', title: 'Duck’s paper boat', problem: 'Dilly’s boat is getting soggy, and home is far away.', join: 'Paddle, paddle, quack!', choices: [['Ask the octopus', 'octopus'], ['Ask the dragon', 'dragon']], ending: 'Dilly is home before the first star.',
    begin: [s('happy', 'Once upon a time, Dilly the duck sailed a paper boat.'), s('surprised', 'Oh no! The boat was getting soggy, and home was far away.'), s('excited', 'Paddle with me: paddle, paddle, quack!'), s('happy', 'Shall we ask the octopus, or ask the dragon?')] },
];
