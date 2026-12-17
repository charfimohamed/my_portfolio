// Mohamed’s AI voice clone. Cue times are in seconds, envelope samples every 50 ms.
export const welcome = {
  src: '/rooms/studio/welcome.mp3',
  duration: 12.542540,
  // Start in the pause before the last line if the introduction played at the desk.
  handoff: 11.04,
  cues: [
    [0.24, 'Hey, I’m Mohamed Charfi.'],
    [2.028, 'Well… technically, I’m his AI voice.'],
    [4.662, 'He has this habit of taking things apart'],
    [6.844, 'just to see how they work.'],
    [8.402, 'Then he builds his own version.'],
    [10.064, 'Like this Mac.'],
    [10.98, ''],
    [11.311, 'I’ll let you explore.'],
    [12.543, ''],
  ],
  envelope:
    '000012afffddfffffffffbeffc6ffa85310000011fffff884016f87facffffa8fffffdfffffdefffc9831000000013bffffcffb6ffcffbafa7ff7ffc7ffffb8ffff6620189fd6bfbafffffeffffffe87311000013ffffffffc9ffffffefffefffa7300001bff86ffc6fffc9641000000014ffffcaffeaa43ffe93111000',
};
