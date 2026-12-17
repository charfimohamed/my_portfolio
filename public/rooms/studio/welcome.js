// Mohamed’s Eleven v4 voice clone. Cue times are in seconds, envelope samples every 50 ms.
export const welcome = {
  src: '/rooms/studio/welcome.mp3',
  duration: 13.479184,
  // Start in the pause before the last line if the introduction played at the desk.
  handoff: 11.91,
  cues: [
    [0.04, 'Hey! I’m Mohamed Charfi.'],
    [2.225, 'Well… technically, I’m his cloned AI voice.'],
    [5.79, 'He has this habit of taking things apart,'],
    [7.84, 'just to see how they work.'],
    [9.35, 'Then he builds his own version.'],
    [11.05, 'Like this Mac!'],
    [11.812, ''],
    [12.172, 'I’ll let you explore.'],
    [13.479, ''],
  ],
  envelope:
    '02ffffffea52235ffffbffff9affb7784211111111115affffffd862111136dc5cf97afffeb79efff9456bffffccfffee87b8666511111111111defd7fc86bfdcf7c62ae7ae87ffac63ceb72441118c55d99fdeedfcdfb63411111111117ffffaffe9eea8fffeadda785411111111ff7ff9ffffb554111111102ffeefd66ffc7623eea86432110',
};
