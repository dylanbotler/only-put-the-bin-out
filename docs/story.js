// Every word anybody says, in one place.

export const intro = [
  'You only went out to put the bin out.',
  'The door shut behind you. It does that.',
  'The kettle is on. Ros is asleep upstairs. You have a dressing gown, slippers and two hairpins.',
];

export const begin = 'It is late, and quieter than you’d like. Have a look round. Or kneel down and have a go at the lock.';

export const kneel = [
  'One hairpin leans on the lock, to keep it wanting to turn. The other goes in and feels about.',
  'There are five pins in there. Push one up. Most of them only spring back. One of them grumbles, and that’s the one to push. When it clicks, stop.',
];
export const kneelAgain = 'You kneel down again. The step is no warmer.';
export const stand = 'You stand up. Whatever you’ve set stays set. You decide not to wonder why.';

// Said the first time you get this many.
export const got = {
  1: 'That’s one. There are five. You looked this up once and never told anyone.',
  2: 'Two. Inside, the kettle starts to whistle.',
  3: 'Three. Your slippers are wet.',
  4: 'Four. A fox goes by with something better to do.',
};
export const kettleStops = 'The kettle stops.';

export const over = [
  'Too far. It dropped.',
  'Too far again. It drops with a sort of shrug.',
  'Too far. You say a word to the lock.',
];

export const look = {
  mat: 'You lift the mat. There’s a note. “NOT UNDER THE MAT. That is the first place anyone looks. R.”',
  matAgain: 'The mat has told you all it knows.',
  pot: 'Under the flowerpot there’s a woodlouse. You’ve woken it up. That’s two of you.',
  pot2: 'Under the other flowerpot there’s a note. “Moved it somewhere safe. Ask me. R.”',
  bin: 'It’s out. That part went well.',
  cat: 'The cat has seen you. The cat is not going to help.',
  catAfter: 'The cat has its back to you. Something indoors is more interesting.',
  number: 'Nine. It’s definitely your house.',
  fan: 'The little window over the door. Dark.',
  fanAfter: 'The little window over the door. You can see the crack in it quite clearly.',
  box: 'You look in through the letterbox. Dark hall, dark stairs, your coat. Your keys are in your coat.',
  boxKettle: 'You look in through the letterbox. Dark hall, and steam coming round the kitchen door.',
  boxAfter: 'You look in through the letterbox. The hall light is on. There are two mugs on the bottom stair.',
  bell: 'You put a finger on the bell and think of Ros, asleep. You press it so gently that it doesn’t ring.',
  bellAgain: 'You press it more gently still. You’re getting good at not ringing it.',
};

export const picked = [
  'The lock turns. You had honestly stopped expecting it to.',
  'Ros is sitting on the stairs with two teas.',
  '“I’d have let you in,” she says. “But you sounded like you were getting somewhere.”',
];
export const rung = [
  'It rings. It’s very loud. The door opens almost at once, and Ros goes back to the stairs, where she’d been sitting with two teas.',
  '“I’ve been listening to you at that lock for ages,” she says. “Did you know there’s a bell?”',
];
export const teapot = 'She has the spare key as well. It was somewhere safe. It was in the teapot.';

const words = ['none', 'one', 'two', 'three', 'four', 'five'];
export function keyLine(count) {
  if (count === 5) return 'It lifts all five at once, each one exactly as far as you did.';
  const left = 5 - count;
  return `It lifts all five at once. You’d done ${words[count]}. There ${left === 1 ? 'was' : 'were'} ${words[left]} to go.`;
}
export const last = [
  '“Did the bin go out?” says Ros.',
  '“The bin went out,” you say.',
];

// The sounds, written down.
export function written(kind, lift) {
  if (kind === 'creak') return 'k' + 'r'.repeat(2 + Math.floor(lift / 5)) + 'e'.repeat(Math.floor(lift / 3)) + 'k';
  return { spring: 'boing', click: 'CLICK', over: 'thunk', loose: 'tk', press: 'nnngh' }[kind] || '';
}
