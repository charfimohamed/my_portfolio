// Inspect the 3D desk while keeping the desktop and any open app state intact.
export function showcase({ world, desktop, reduced, voice, route, record }) {
  const root = document.createElement('div');
  root.id = 'exhibit';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.tabIndex = -1;
  root.hidden = true;
  document.body.append(root);
  let session,
    version = 0,
    origin,
    originalFocus,
    narrationTimer,
    aside,
    heard = false;
  function stopAside() {
    clearTimeout(narrationTimer);
    if (!aside) return;
    aside.pause();
    aside = null;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAside();
  });
  const mac = document.querySelector('#mac');
  const block = () => [mac, document.querySelector('header'), document.querySelector('main')];
  function release() {
    stopAside();
    version++;
    session?.dispose?.();
    session = null;
    world.mount?.();
    if (!root.hidden) root.replaceChildren();
  }
  function hide() {
    if (root.hidden) return;
    release();
    root.hidden = true;
    block().forEach((el) => (el.inert = el === mac && origin === 'home'));
    document.body.removeAttribute('data-mode');
    if (originalFocus?.isConnected) originalFocus.focus({ preventScroll: true });
    if (origin === 'home' && voice.enabled) voice.sound(false);
    desktop.refresh();
  }
  function leave(path = origin) {
    stopAside();
    const back = path === origin;
    const finish = () => {
      hide();
      if (back) record(origin, true);
      else route(path);
    };
    if (!reduced.matches && session?.exit) session.exit(finish);
    else finish();
  }
  async function open(source) {
    if (root.hidden) {
      origin = source;
      originalFocus = document.activeElement;
      block().forEach((el) => (el.inert = true));
      voice.pause();
      document.querySelector('#caption').hidden = true;
      desktop.suspend();
    } else release();
    const token = ++version;
    root.hidden = false;
    document.body.dataset.mode = 'developer';
    const label = 'Developer Mode';
    root.setAttribute('aria-label', label);
    root.innerHTML = `<div class="ex-stage"></div><div class="ex-title">${document.querySelector('[data-action=developer] svg').outerHTML}${label}</div>
      <button class="ex-return" title="Return (Esc)" aria-label="Return to ${origin === 'home' ? 'Studio' : 'desktop'}"><svg viewBox="0 0 20 20"><path d="M8 4 2 10l6 6M2 10h16"/></svg>${origin === 'home' ? 'Studio' : 'Desktop'}</button><div class="ex-page"></div>`;
    const surface = root.firstElementChild,
      page = root.lastElementChild;
    root.querySelector('.ex-return').onclick = () => leave();
    const audioButton = document.createElement('button');
    audioButton.className = 'ex-audio';
    const syncSound = () => {
      audioButton.innerHTML = '<svg><use href="#' + (voice.enabled ? 'audible' : 'mute') + '"/></svg>';
      audioButton.title = voice.enabled ? 'Mute sound' : 'Enable sound';
      audioButton.setAttribute('aria-label', audioButton.title);
      audioButton.setAttribute('aria-pressed', voice.enabled);
    };
    const speak = () => {
      if (document.hidden || heard || aside || !voice.enabled || version !== token) return;
      // The voice points to a control that's absent in the Terminal fallback.
      if (!page.querySelector('#explode')) return;
      const clip = new Audio('/rooms/studio/inside.mp3');
      clip.volume = voice.volume;
      aside = clip;
      clip
        .play()
        .then(() => {
          if (aside === clip) heard = true;
        })
        .catch(() => {
          if (aside === clip) aside = null;
        });
    };
    audioButton.onclick = () => {
      document.querySelector('#speaker').click();
      if (voice.enabled) speak();
      else stopAside();
      syncSound();
    };
    syncSound();
    root.insertBefore(audioButton, page);
    root.focus({ preventScroll: true });
    if (!reduced.matches) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
    function cue(dir = 1) {
      voice.cue(dir === 1 ? 'next' : 'open');
      if (voice.enabled) chime(dir);
    }
    cue(0);
    try {
      const mod = await import('./developer.js');
      if (token !== version) return;
      world.mount?.(surface);
      session = mod.open({
        page,
        world,
        reduced,
        leave,
        cue,
        root,
      });
      if (voice.enabled) narrationTimer = setTimeout(speak, 730);
    } catch (e) {
      console.warn('Unable to open this view.', e);
      page.innerHTML = '<button class="ex-retry">Try again</button>';
      page.firstChild.onclick = () => open(source);
    }
  }
  return {
    get active() {
      return !root.hidden;
    },
    get origin() {
      return origin;
    },
    open,
    hide,
    draw(now) {
      session?.draw?.(now);
    },
    keydown(e) {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (!e.repeat) leave();
      } else if (e.key === 'Tab') {
        const list = Array.from(root.querySelectorAll('button:enabled,input')).filter(
          (b) => !b.closest('[inert]') && b.offsetWidth,
        );
        const next = list.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
        if (next < 0 || next >= list.length) {
          e.preventDefault();
          list[next < 0 ? list.length - 1 : 0]?.focus();
        }
      } else session?.key?.(e);
    },
  };
}
let audio;
function chime(dir) {
  if (!window.AudioContext) return;
  audio ||= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const now = audio.currentTime;
  const master = audio.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.038, now + 0.085);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.44);
  master.connect(audio.destination);
  const steps = [146.83, 220, 329.63, 440, 587.33];
  if (dir > 0) steps.reverse();
  steps.forEach((hz, i) => {
    const osc = audio.createOscillator();
    const t = now + i * 0.056;
    osc.frequency.setValueAtTime(hz * (dir < 0 ? 0.98 : 1.024), t);
    osc.frequency.exponentialRampToValueAtTime(hz, t + 0.3);
    osc.connect(master);
    osc.start(t);
    osc.stop(t + 1.5);
    if (i === 4) osc.onended = () => master.disconnect();
  });
}
