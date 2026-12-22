import { tracks } from './audio/tracks.js';
import { createSound } from '/scripts/room/sound.js';
import { createAmbience } from '/scripts/room/ambience.js';
import { rainSound } from '/scripts/room/shower.js';

export function soundtrack(version, track = tracks[version]) {
  const fx = createSound(version === 'mac'),
    music = createAmbience(version === 'mac' ? rainSound : undefined);
  const audio = new Audio(track.src || '/four/audio/' + version + '.mp3');
  audio.preload = 'auto';
  let enabled = false,
    watching = false,
    playing = false,
    silentClock = false,
    elapsed = 0,
    last = 0,
    token = 0,
    resumeOnShow = false;
  const speaker = document.querySelector('#speaker');
  const update = () => {
    speaker.setAttribute('aria-pressed', String(enabled));
    speaker.setAttribute('aria-label', enabled ? 'Mute sound' : 'Enable sound');
    audio.muted = !enabled || watching;
    music.speech(enabled && playing && !silentClock);
  };
  let volume = 1;
  function setVolume(value) {
    if (value <= 0) return sound(false);
    volume = Math.min(1, value);
    audio.volume = volume;
    fx.setVolume(volume);
    music.setVolume(volume);
    if (!enabled) sound(true);
  }
  function sound(on) {
    enabled = on;
    fx.enable(enabled && !watching);
    music.enable(enabled && !watching);
    update();
  }
  // A film owns the audio while its player is open. Keep the Mac's sound
  // preference (including changes made during playback) separate from it.
  function setWatching(on) {
    if (watching === on) return;
    watching = on;
    if (watching) pause();
    sound(enabled);
  }
  function pause() {
    token++;
    audio.pause();
    playing = false;
    resumeOnShow = false;
    update();
  }
  function play() {
    if (watching) return;
    playing = true;
    last = performance.now();
    const req = ++token;
    update();
    if (!silentClock) {
      if (Math.abs(audio.currentTime - elapsed) > 0.08) audio.currentTime = elapsed;
      audio.play().catch(() => {
        if (token === req) {
          silentClock = true;
          last = performance.now();
          update();
        }
      });
    }
  }
  function start(offset = 0) {
    pause();
    elapsed = offset;
    silentClock = !!audio.error;
    music.setScene('intro');
    fx.cue(version === 'switch' ? 'open' : 'enter');
    play();
  }
  function tick(now) {
    if (playing) {
      if (silentClock) elapsed += Math.max(0, now - last) / 1000;
      else elapsed = audio.ended ? track.duration : audio.currentTime;
      last = now;
    }
    const showText = !enabled || silentClock;
    const line = showText ? track.cues.findLast(([s]) => elapsed >= s)?.[1] : '';
    return {
      story: Math.min(1, elapsed / track.duration),
      energy: playing ? parseInt(track.envelope[Math.floor(elapsed * 20)] || '0', 16) / 15 : 0,
      line,
    };
  }
  speaker.onclick = () => {
    sound(!enabled);
    if (playing && silentClock && enabled && !audio.error) {
      silentClock = false;
      play();
    }
    if (enabled) fx.cue('next');
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) {
      pause();
      resumeOnShow = true;
    } else if (!document.hidden && resumeOnShow) {
      resumeOnShow = false;
      play();
    }
  });
  audio.addEventListener('error', () => {
    silentClock = true;
    last = performance.now();
    update();
  });
  update();
  return {
    start,
    sound,
    setWatching,
    setVolume,
    get volume() { return enabled ? volume : 0; },
    pause,
    play,
    tick,
    cue: fx.cue,
    setScene: music.setScene,
    get enabled() {
      return enabled;
    },
    get playing() {
      return playing;
    },
  };
}
