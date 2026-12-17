// Shape white noise into short strokes with two low-pass filters and a high-pass.
function render(context, name) {
  const rate = 24000;
  const length = name === 'enter' ? 1.65 : name === 'paper' ? .91 : .42;
  const buffer = context.createBuffer(2, length * rate, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  function brush(delay, duration, attack, from, to, level, pan = 0) {
    const offset = Math.round(delay * rate);
    const frames = Math.round(duration * rate);
    let grain = 0, body = 0, low = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / (frames - 1);
      const frequency = from + (to - from) * t;
      const a = 1 - Math.exp(-2 * Math.PI * frequency / rate);
      grain += a * (Math.random() * 2 - 1 - grain);
      body += a * (grain - body);
      low += a * .35 * (body - low);
      const u = t < attack ? t / attack : (1 - t) / (1 - attack);
      const sample = (body - low) * level * u * u * (3 - 2 * u);
      left[offset + i] += sample * (1 - pan);
      right[offset + i] += sample * (1 + pan);
    }
  }

  if (name === 'paper') {
    // Lift the cover, fan the sheets from right to left, then land on the spine.
    brush(.018, .114, .09, 720, 175, .16, .23);
    brush(.12, .45, .56, 1200, 3300, .053, .26);
    brush(.29, .4, .32, 2800, 780, .073, -.23);
    for (let i = 0; i < 8; i++) {
      brush(.29 + i * .036, .044 + .005 * i, .13, 4650 - i * 165, 1050, .043, .46 - i * .12);
    }
    brush(.62, .24, .12, 600, 130, .18, -.34);
    brush(.666, .12, .07, 2450, 240, .055, -.29);
  } else if (name === 'enter') {
    // A low central swell, with two wider breaths slightly out of step.
    brush(0, 1.65, .4, 125, 310, .19);
    brush(.08, 1.14, .47, 380, 1950, .042, -.52);
    brush(.23, 1.39, .35, 520, 2400, .038, .52);
  } else if (name === 'next') {
    brush(0, .21, .31, 780, 2450, .054, -.28);
    brush(.048, .28, .23, 1550, 330, .064, .28);
  } else {
    const open = name === 'open';
    brush(0, .42, .28, open ? 480 : 1560, open ? 1580 : 350, .04);
    // The two stops of the shutter, with a softer return.
    brush(.012, .024, .07, 2900, 810, .105, -.09);
    brush(open ? .079 : .052, .046, .05, 1360, 360, .098, .09);
  }
  return buffer;
}

// A short D add9 startup chord. The desktop gestures reuse its notes.
function glassCue(context, name) {
  const rate = 24000;
  const startup = name === 'enter';
  const buffer = context.createBuffer(2, (startup ? 1.52 : .28) * rate, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  function tone(hz, delay, level, pan, decay) {
    const first = Math.round(delay * rate);
    const attack = startup ? .016 : .004;
    for (let i = first; i < buffer.length; i++) {
      const t = (i - first) / rate;
      const angle = 2 * Math.PI * hz * t;
      const envelope = Math.min(1, (buffer.length - i) / (rate * .04)) *
        (.5 - .5 * Math.cos(Math.PI * Math.min(1, t / attack))) * Math.exp(-t / decay);
      const sample = level * envelope * (Math.sin(angle) +
        (.23 * Math.sin(2.002 * angle) + .07 * Math.sin(3.01 * angle)) * Math.exp(-12 * t));
      left[i] += sample * (1 - pan);
      right[i] += sample * (1 + pan);
    }
  }

  if (startup) {
    tone(146.83, 0, .032, 0, .35);
    tone(293.66, 0, .054, -.18, .33);
    tone(440, .038, .04, .21, .31);
    tone(659.25, .093, .028, -.3, .23);
    tone(739.99, .158, .023, .34, .21);
  } else if (name === 'next') {
    tone(587.33, 0, .031, 0, .018);
  } else {
    const open = name === 'open';
    tone(open ? 440 : 587.33, 0, .044, 0, .033);
    tone(open ? 659.25 : 293.66, .034, .031, 0, .052);
  }
  return buffer;
}

export function createSound(glass = false) {
  const samples = new Map();
  let context, active;
  let enabled = false, volume = 1;

  function sample(name) {
    if (samples.has(name)) return samples.get(name);
    let buffer;
    if (name === 'exit') {
      const entry = sample('enter');
      buffer = context.createBuffer(2, entry.length, entry.sampleRate);
      for (const channel of [0, 1]) {
        const data = buffer.getChannelData(channel);
        data.set(entry.getChannelData(channel));
        data.reverse();
      }
    } else {
      buffer = glass && name !== 'paper' ? glassCue(context, name) : render(context, name);
    }
    samples.set(name, buffer);
    return buffer;
  }

  function stop() {
    if (!active) return;
    const {source, gain} = active;
    active = null;
    if (context.state !== 'running') {
      gain.disconnect();
      source.stop();
      return;
    }
    const now = context.currentTime;
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + .009);
    source.stop(now + .009);
  }

  function visibility() {
    if (document.hidden) stop();
  }

  function enable(on) {
    enabled = false;
    if (!on) {
      stop();
      globalThis.document?.removeEventListener('visibilitychange', visibility);
      return false;
    }
    try {
      if (!context || context.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        context = new Audio();
      }
      if (context.state !== 'running') context.resume().catch(() => enable(false));
      document.addEventListener('visibilitychange', visibility);
      enabled = true;
    } catch {
      // Web Audio may be disabled by the browser.
    }
    return enabled;
  }

  function cue(name) {
    if (!enabled || document.hidden || !['enter', 'exit', 'open', 'close', 'next', 'paper'].includes(name)) return;
    stop();
    try {
      if (context.state === 'suspended') context.resume().catch(() => enable(false));
      const source = context.createBufferSource();
      const gain = context.createGain();
      gain.gain.value = volume;
      source.buffer = sample(name);
      source.connect(gain).connect(context.destination);
      source.onended = () => {
        gain.disconnect();
        if (active?.source === source) active = null;
      };
      source.start();
      active = {source, gain};
    } catch {
      enable(false);
    }
  }

  function setVolume(value) {
    volume = value;
    if (active) active.gain.gain.setTargetAtTime(value, context.currentTime, .015);
  }
  return {enable, cue, stop, setVolume};
}
