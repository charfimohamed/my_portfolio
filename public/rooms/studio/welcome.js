// Mohamed’s AI voice clone. Cue times are in seconds, envelope samples every 50 ms.
export const welcome = {
  src: '/rooms/studio/welcome.mp3',
  duration: 11.644626,
  // Start in the pause before the last line if the introduction played at the desk.
  handoff: 10.139,
  cues: [
    [0.106, 'Hey, I’m Mohamed Charfi.'],
    [1.81, 'Well… technically, I’m his AI voice.'],
    [4.183, 'He has this habit of taking things apart'],
    [6.242, 'just to see how they work.'],
    [7.681, 'Then he builds his own version.'],
    [9.284, 'Like this Mac.'],
    [10.1, ''],
    [10.422, 'I’ll let you explore.'],
    [11.645, ''],
  ],
  envelope:
    '0014ffffa0afffffffffbfff97ff874200019ffffb75216fa7faeffff9bfffffcfffffcffffa942000033ffffdefc7efcffbbf87fddff9effdf9dfff76218bfd7dec9fffffeffefffc84210011cffffcffcbffeffffffffffe95100007ffd67ffafffea6410000014ffffcaefe9b49fff93111000',
};
