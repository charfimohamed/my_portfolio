import { saveProgress, prefs, remember, youtube } from './safari-library.js';

const origin = 'https://www.youtube-nocookie.com';
let loading;

// Attach the API to the existing embed. Playback and native controls stay
// available even if the browser blocks the separate API script.
function playerAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!loading) {
    loading = new Promise((resolve) => {
      const script = document.createElement('script');
      const finish = () => {
        clearTimeout(timeout);
        delete window.onYouTubeIframeAPIReady;
        if (!window.YT?.Player) {
          loading = undefined;
          script.remove();
        }
        resolve(window.YT?.Player ? window.YT : null);
      };
      const timeout = setTimeout(finish, 10000);
      window.onYouTubeIframeAPIReady = finish;
      script.onerror = finish;
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.append(script);
    });
  }
  return loading;
}

export function mountPlayer(host, item) {
  const id = new URL(youtube(item)).searchParams.get('v');
  const url = new URL('/embed/' + id, origin);
  const resume = Number(prefs.position[item.id]);
  url.search = new URLSearchParams({
    autoplay: '1',
    playsinline: '1',
    enablejsapi: '1',
    origin: location.origin,
    rel: '0',
    cc_load_policy: '0',
  });
  if (Number.isFinite(resume) && resume >= 3) url.searchParams.set('start', Math.floor(resume));
  const frame = document.createElement('iframe');
  frame.title = item.title + ' on YouTube';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.setAttribute(
    'sandbox',
    'allow-scripts allow-forms allow-same-origin allow-presentation allow-popups',
  );
  frame.src = url.href;
  host.replaceChildren(frame);
  remember(item);

  let player,
    ready,
    disposed = false,
    started = false;
  function checkpoint(ended = false) {
    if (!ready) return;
    const time = ready.getCurrentTime();
    const duration = ready.getDuration();
    if (ended || (duration > 0 && time >= duration - 3)) delete prefs.position[item.id];
    else if (time >= 3) prefs.position[item.id] = Math.floor(time);
    else if (started) delete prefs.position[item.id];
    else return;
    saveProgress();
  }

  // YouTube can select an automatic track even with cc_load_policy=0.
  // Set the initial state only once. Don't fight a visitor's CC selection
  // when they pause, seek, switch quality or go fullscreen.
  function onStateChange({ target, data }) {
    if (disposed) return;
    if (data === 1 && !started) {
      started = true;
      if (target.getOptions?.('captions')?.includes('track')) {
        target.setOption('captions', 'track', {});
      } else {
        target.unloadModule?.('captions');
      }
    }
    if (data === 0 || data === 2) checkpoint(data === 0);
  }
  playerAPI().then((YT) => {
    if (!YT || disposed) return;
    player = new YT.Player(frame, {
      host: origin,
      events: {
        onReady({ target }) {
          if (disposed) return;
          ready = target;
          if (target.getPlayerState() === 1) onStateChange({ target, data: 1 });
        },
        onStateChange,
      },
    });
  });

  return {
    adjustSound(key) {
      if (!ready?.getVolume || !ready.setVolume) return null;
      const level = ready.getVolume();
      if (key === 'mute') {
        if (ready.isMuted()) {
          ready.unMute();
          return level;
        }
        ready.mute();
        return 0;
      }
      const next = Math.max(0, Math.min(100, (ready.isMuted() ? 0 : level) + (key === 'up' ? 6 : -6)));
      ready.setVolume(next);
      if (next && ready.isMuted()) ready.unMute();
      return next;
    },
    dispose() {
      disposed = true;
      checkpoint();
      player?.destroy();
      frame.remove();
    },
    keydown(event) {
      // When the iframe has focus YouTube handles the same shortcuts itself.
      if (!ready || (event.key === ' ' && event.target.closest('button,a'))) return;
      const k = event.key.toLowerCase();
      if (k === 'k' || k === ' ') {
        if (ready.getPlayerState() === 1) ready.pauseVideo();
        else ready.playVideo();
      } else if (k === 'm') {
        if (ready.isMuted()) ready.unMute();
        else ready.mute();
      } else if (k === 'j' || k === 'l' || k === 'arrowleft' || k === 'arrowright') {
        const shift = { j: -10, l: 10, arrowleft: -5, arrowright: 5 }[k];
        ready.seekTo(Math.max(0, ready.getCurrentTime() + shift), true);
      } else if (/^[0-9]$/.test(k)) ready.seekTo((ready.getDuration() * Number(k)) / 10, true);
      else if (k === 'f') frame.requestFullscreen?.().catch(() => {});
      else return;
      event.preventDefault();
    },
  };
}
