// The rooms share a key. Hold common tones across doorways, and vary the
// voicing and the little phrase heard in the distance (MIDI note numbers).
const score = {
  intro:      [[50, 57, 64],     [69, 64, 62]],
  rooms:      [[50, 57, 61, 64], [66, 69, 64, 61]],
  education:  [[55, 62, 66, 69], [71, 69, 66, 62]],
  experience: [[47, 54, 62, 69], [66, 64, 62, 69]],
  projects:   [[52, 59, 62, 66], [69, 71, 66, 64]],
  about:      [[55, 59, 62, 69], [64, 62, 59, 66]],
  contact:    [[50, 57, 62, 66], [69, 64, 66, 62]]
};

// Render two small stereo samples just once. A sine recurrence keeps the
// cost of the individual strings out of the real-time audio graph.
function instrument(context, felt) {
  const rate = 12000;
  const seconds = felt ? 9 : 16;
  const buffer = context.createBuffer(2, rate * seconds, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  function partial(frequency, amplitude, pan, phase, decay = Infinity, attack = Infinity) {
    const angle = 2 * Math.PI * frequency / rate;
    const factor = 2 * Math.cos(angle);
    let last = Math.sin(phase - angle), value = Math.sin(phase);
    let tail = amplitude, onset = felt ? amplitude : 0;
    const fall = Math.exp(-1 / (decay * rate));
    const rise = Math.exp(-1 / (attack * rate));
    for (let i = 0; i < left.length; i++) {
      const sample = value * (tail - onset);
      left[i] += sample * (1 - pan);
      right[i] += sample * (1 + pan);
      const next = factor * value - last;
      last = value;
      value = next;
      tail *= fall;
      onset *= rise;
    }
  }

  if (felt) {
    // A soft hammer, faintly stretched overtones, then a wider reflection.
    partial(220, .46, -.12, 0, 1.3, .045);
    partial(440.2, .18, .15, .4, .83, .035);
    partial(661, .074, -.08, .2, .6, .032);
    partial(882, .035, .1, .8, .38, .04);
    partial(219.6, .16, -.7, 1.8, 1.55, .23);
    partial(220.5, .14, .7, 3.2, 1.6, .28);
  } else {
    // Whole cycles per loop keep the seam silent. Slightly different
    // tunings on either side let each overtone swell at its own pace.
    for (const [frequency, level, spread] of [
      [220, .33, 2], [440, .12, 3], [660, .052, 5], [880, .024, 7], [1320, .009, 11]
    ]) {
      partial(frequency, level, 0, 0);
      partial(frequency - spread / seconds, level * .4, -.66, spread);
      partial(frequency + (spread + 1) / seconds, level * .4, .66, -spread);
    }
  }
  return buffer;
}

export function createAmbience(atmosphere) {
  let context, mix, strings, piano, weather;
  let enabled = false, talking = false;
  let scene = score.intro, step = 0;
  let noteTimer, sleepTimer, releaseTimer, accent;
  const voices = new Map();
  let master = 1;
  const level = () => master * (talking ? .0065 : .025);

  function play(buffer, note, level) {
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** ((note - 57) / 12);
    source.loop = buffer === strings;
    volume.gain.value = level;
    source.connect(volume).connect(mix);
    source.onended = () => volume.disconnect();
    source.start(0, source.loop ? Math.random() * buffer.duration : 0);
    return {source, gain: volume.gain};
  }

  function release() {
    for (const [note, voice] of voices) {
      if (enabled && scene[0].includes(note)) continue;
      voice.source.stop();
      voices.delete(note);
    }
  }

  function arrange() {
    const now = context.currentTime;
    const [chord] = scene;
    for (const [note, voice] of voices) {
      if (chord.includes(note)) continue;
      voice.gain.setTargetAtTime(0, now, .32);
    }
    chord.forEach((note, index) => {
      if (!voices.has(note)) voices.set(note, play(strings, note, 0));
      voices.get(note).gain.setTargetAtTime([1, .82, .58, .4][index], now, .46 + index * .12);
    });
    // Reuse fading strings if a visitor turns back mid-transition.
    clearTimeout(releaseTimer);
    if (voices.size > chord.length) releaseTimer = setTimeout(release, 2600);
  }

  function detail() {
    if (!enabled || document.hidden) return;
    const phrase = scene[1];
    if (!talking) accent = play(piano, phrase[step++ % phrase.length], .86);
    noteTimer = setTimeout(detail, 8200 + Math.random() * 5100);
  }

  function sleep() {
    clearTimeout(releaseTimer);
    mix.gain.setValueAtTime(0, context.currentTime);
    accent?.source.stop();
    accent = null;
    release();
    context.suspend().catch(() => {});
  }

  function update() {
    clearTimeout(noteTimer);
    clearTimeout(sleepTimer);
    weather?.(enabled && !document.hidden && context.state !== 'closed');
    if (context.state === 'closed') return;
    if (document.hidden) {
      sleep();
    } else if (!enabled) {
      mix.gain.setTargetAtTime(0, context.currentTime, .015);
      sleepTimer = setTimeout(sleep, 120);
    } else {
      context.resume().catch(() => enable(false));
      arrange();
      mix.gain.setTargetAtTime(level(), context.currentTime, .38);
      noteTimer = setTimeout(detail, 4600);
    }
  }

  function enable(on) {
    if (!on) {
      if (enabled) {
        enabled = false;
        document.removeEventListener('visibilitychange', update);
        update();
      }
      return false;
    }
    if (enabled && context.state === 'running') return true;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio || !globalThis.document) return false;
    try {
      if (!context || context.state === 'closed') {
        context = new Audio();
        mix = context.createGain();
        mix.gain.value = 0;
        mix.connect(context.destination);
        strings = instrument(context, false);
        piano = instrument(context, true);
        weather = atmosphere?.(context, mix);
        voices.clear();
      }
      enabled = true;
      document.addEventListener('visibilitychange', update);
      update();
      return true;
    } catch {
      enabled = false;
      document.removeEventListener('visibilitychange', update);
      context?.close().catch(() => {});
      return false;
    }
  }

  function setScene(key) {
    if (!Object.hasOwn(score, key) || scene === score[key]) return;
    scene = score[key];
    step = 0;
    if (enabled && !document.hidden) arrange();
  }

  function speech(on) {
    talking = on;
    if (enabled && !document.hidden) {
      mix.gain.setTargetAtTime(level(), context.currentTime, on ? .05 : .62);
    }
  }

  function setVolume(value) {
    master = value;
    if (enabled && !document.hidden) mix.gain.setTargetAtTime(level(), context.currentTime, .04);
  }
  return {enable, setScene, speech, setVolume};
}
