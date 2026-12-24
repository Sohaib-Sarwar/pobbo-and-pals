/** Story starters (FR-10.5): a funny problem, a line to join in on, two picture choices and a cosy ending. */
export const STORY_IDS = ['sneeze', 'sock', 'boots', 'bubble', 'pancake', 'boat'] as const;
export type StoryId = (typeof STORY_IDS)[number];
export interface Story { readonly id: StoryId; readonly icon: string; readonly title: string; readonly problem: string; readonly join: string; readonly choices: readonly [readonly [string, string], readonly [string, string]]; readonly ending: string }
export const STORIES: readonly Story[] = [
  { id: 'sneeze', icon: 'dino', title: 'The big dino sneeze', problem: 'Dot the dinosaur has a sneeze that will not come out.', join: 'Ah… ah… ah…', choices: [['Tickle her nose', 'parrot'], ['Smell a pancake', 'pancake']], ending: 'The sneeze blows all the leaves into one cosy bed.' },
  { id: 'sock', icon: 'moon', title: 'The moon’s lost sock', problem: 'The moon has one cold foot and cannot shine.', join: 'Sock, sock, where are you?', choices: [['Look under the sea', 'octopus'], ['Look in the little house', 'home']], ending: 'The moon is warm again, and everyone yawns.' },
  { id: 'boots', icon: 'octopus', title: 'Octopus gets new boots', problem: 'Olly has eight feet and only seven boots.', join: 'Splish, splash, SPLOSH!', choices: [['Share a boot', 'duck'], ['Paint a new one', 'palette']], ending: 'The last foot gets a friend’s sock, and it is the best one.' },
  { id: 'bubble', icon: 'dragon', title: 'The bubble dragon', problem: 'Pim wants to roar fire, but only bubbles come out.', join: 'Huff, puff… POP!', choices: [['Fly inside a bubble', 'moon'], ['Wash a muddy dinosaur', 'dino']], ending: 'Everyone wants bubbles at their party, not fire.' },
  { id: 'pancake', icon: 'pancake', title: 'The runaway pancake', problem: 'A pancake jumps out of the pan and runs away.', join: 'You can’t catch me!', choices: [['Chase it to the river', 'duck'], ['Call it with a song', 'mic']], ending: 'It was only running to invite everyone to breakfast.' },
  { id: 'boat', icon: 'duck', title: 'Duck’s paper boat', problem: 'Dilly’s boat is getting soggy, and home is far away.', join: 'Paddle, paddle, quack!', choices: [['Ask the octopus', 'octopus'], ['Ask the dragon', 'dragon']], ending: 'Dilly is home before the first star.' },
];
