// Kokoro narrator. Cue times are in seconds, envelope samples every 50 ms.
export const welcome = {
  src: '/rooms/studio/welcome.mp3',
  duration: 12.208141,
  // Start in the pause before the last line if the introduction played at the desk.
  handoff: 10.608,
  cues: [
    [0.13, 'Hey, I’m Mohamed Charfi.'],
    [1.826, 'Well… technically, I’m his AI voice.'],
    [4.076, 'He has this habit of taking things apart'],
    [6.192, 'just to see how they work.'],
    [7.805, 'Then he builds his own version.'],
    [9.6, 'Like this Mac.'],
    [10.553, ''],
    [10.859, 'I’ll let you explore.'],
    [12.208, ''],
  ],
  envelope:
    '0007fffcfffffffffffbfdffd76da86100000ffff9bcfa5fc7ffdffffd7fffffffaefea8bb82000000efffcffeccfffdffa5bff6ffd4fffdfa79ffea54216ffe8ffddfffffffffffffd9254210003fffffbfffadfeccffff9fffccb9751000009fff9dffdffffd855310000008ffffdfff9f9affffeb852000000',
};
