// Mohamed’s Eleven v4 voice clone. Cue times are in seconds, envelope samples every 50 ms.
export const welcome = {
  src: '/rooms/studio/welcome.mp3',
  duration: 15.542857,
  // Start in the pause before the last line if the introduction played at the desk.
  handoff: 12.76,
  cues: [
    [0.035, 'Hey! I’m Mohamed Charfi.'],
    [2.02, 'And yeah, I cloned my voice for this.'],
    [4.67, 'I’ll happily spend all evening building an app'],
    [7.008, 'to save myself thirty seconds.'],
    [8.956, 'I sat down to make a portfolio…'],
    [10.99, 'and ended up building you a Mac.'],
    [12.702, ''],
    [13.01, 'You’re in. You can even read my notes.'],
    [15.543, ''],
  ],
  envelope:
    '04ffffeb631122dffffaffef87cf9648631111122cdeedb7affca8321247fb57effdfffcbfe863cbb8575410000003ffd888ef54ffe973fffb65fffffffddfedadffdfffffc55ba9fe9fdbaad9433dfda989a646755421000003c9ade92dffe6cffbab4ef844cffdcbba861000018cdeeeaadfdeff88ffdffeefeccca736321111107cffdfffffa74211115de8ffbefdfffeecbefffddb937764210',
};
