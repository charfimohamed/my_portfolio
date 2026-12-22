// A short passing shower, shared by the window and the sound mix. Use the
// wall clock so returning to a suspended tab doesn't restart the weather.
export function shower(now) {
  const t = (now / 1000) % 180;
  const p = Math.max(0, Math.min(1, (t - 60) / 14, (110 - t) / 21));
  return p * p * (3 - 2 * p);
}

// The pane is left of the monitor. Distant patter reaches the right ear
// a little later and with less high end than the drops against the glass.
function rainBed(context) {
  const rate = 12000;
  const buffer = context.createBuffer(2, 8 * rate, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const noise = () => Math.random() * 2 - 1;
  let low = 0, mid = 0, diffuse = 0;
  for (let i = 0; i < left.length; i++) {
    mid += .43 * (noise() - mid);
    low += .073 * (mid - low);
    diffuse += .27 * (noise() - diffuse);
    left[i] = mid * .36 + low * .8;
    right[i] = (i > 4 ? left[i - 4] : 0) * .47 + diffuse * .29;
  }
  for (let j = 0; j < 460; j++) {
    const tap = Math.floor(Math.random() * left.length);
    const volume = .22 + Math.random() ** 3 * .67;
    const bounce = .21 + .56 * Math.random();
    const pitch = (410 + Math.random() * 1970) * Math.PI * 2 / rate;
    const fall = .96 + .031 * Math.random();
    let level = volume;
    for (let i = 0; i < 360; i++) {
      const sample = level * (.43 * noise() + .57 * Math.sin(i * pitch));
      left[(tap + i) % left.length] += sample;
      right[(tap + i + 5) % left.length] += bounce * sample;
      level *= fall;
    }
  }
  return buffer;
}

// Share the music bus so mute, narration ducking, film playback and tab
// suspension all apply to the rain. A dry desk never allocates a sample.
export function rainSound(context, mix) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, amount;
  function update(on) {
    clearTimeout(timer);
    if (!on) return;
    const wet = motion.matches || !document.body.classList.contains('webgl') ? 0 : shower(Date.now());
    if (wet && !amount) {
      const source = context.createBufferSource();
      const gain = context.createGain();
      amount = gain.gain;
      amount.value = 0;
      source.buffer = rainBed(context);
      source.loop = true;
      source.connect(gain).connect(mix);
      source.start();
    }
    const proximity = document.body.dataset.view === 'home' ? 1 : .55;
    amount?.setTargetAtTime(wet * proximity, context.currentTime, .53);
    timer = setTimeout(update, 1000, true);
  }
  return update;
}
