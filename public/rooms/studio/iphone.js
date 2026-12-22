import { glyph, icon, signal } from './iphone-art.js';
import { phoneCode } from './iphone-code.js';

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const lockTime =
  '<span class="ip-clock"><span class="ip-date"></span><strong class="ip-digits"></strong></span>';
const island = '<span class="ip-island" aria-hidden="true"></span>';
const preview = island + lockTime + '<span class="ip-mini-bar"></span>';

export function mountPhone({ world, desktop, voice, reduced, route, record, guest, onBook, onReturn }) {
  const hit = document.querySelector('#desk-phone');
  hit.innerHTML = '<span class="ip-face">' + preview + '</span>';
  const modal = document.createElement('dialog');
  modal.id = 'iphone';
  modal.setAttribute('aria-label', 'Mohamed’s iPhone');
  modal.innerHTML = `
    <div id="phone-flight" aria-hidden="true">${preview}</div>
    <button class="ip-dismiss" aria-label="Put down iPhone">${glyph('x')}</button>
    <div class="ip-frame">
      <div class="ip-side">
        <button data-key="mute" aria-label="Toggle silent mode" title="Silent mode"></button>
        <button data-key="up" aria-label="Volume up" title="Volume up"></button>
        <button data-key="down" aria-label="Volume down" title="Volume down"></button>
        <button data-key="lock" aria-label="Lock iPhone" title="Lock iPhone"></button>
      </div>
      <div class="ip-glass">
        <div class="ip-apps"></div>
        <div class="ip-lock">
          <button class="ip-unlock" aria-label="Unlock iPhone"><span class="ip-lock-mark">${glyph('lock')}</span>${lockTime}</button>
          <button class="ip-alert">${icon('bot')}<span><b>Aura Bot</b><small>now</small><span>Found a secondhand Echo Dot near Lausanne. Want a look?</span></span></button>
          <div class="ip-actions">
            <button data-ip="theme" aria-label="Switch appearance">${glyph('moon')}${glyph('sun')}</button>
            <button data-ip="photos" aria-label="Open Photos">${glyph('gallery')}</button>
          </div>
          <button class="ip-hint" data-ip="home">Swipe up to open</button>
        </div>
        <div class="ip-status"><button class="ip-return">${glyph('back')}<span>Desk</span><time class="ip-digits"></time></button>
          <span class="ip-digits"></span><span class="ip-island" role="status" aria-live="polite"></span>
          <button class="ip-speaking" hidden aria-label="Stop welcome">${glyph('volume')}<span aria-hidden="true">${'<i></i>'.repeat(7)}</span></button>
          <button class="ip-control" aria-label="Control Center">${signal}</button>
        </div>
        <button class="ip-indicator" aria-label="iPhone Home" title="Hold for App Switcher"></button>
      </div>
    </div>`;
  document.body.append(modal);
  const $ = (selector) => modal.querySelector(selector);
  const flight = $('#phone-flight'),
    screen = $('.ip-glass'),
    frame = $('.ip-frame');
  const close = $('.ip-dismiss'),
    notice = $('.ip-alert');
  const status = $('.ip-status .ip-island');
  const speaking = $('.ip-speaking');
  speaking.onclick = () => voice.pause();
  function signalVoice(energy) {
    const active = voice.enabled && voice.playing && !status.classList.contains('ip-feedback');
    if (speaking.hidden === active) speaking.hidden = !active;
    if (active && !reduced.matches) speaking.style.setProperty('--level', energy.toFixed(2));
  }
  let hideStatus;
  function indicate(symbol, label) {
    clearTimeout(hideStatus);
    status.innerHTML = '<span>' + glyph(symbol) + label + '</span>';
    status.classList.add('ip-feedback');
    hideStatus = setTimeout(() => status.classList.remove('ip-feedback'), 1150);
  }
  function pressSide(key) {
    if (closing) return;
    if (key === 'lock') {
      navigate('lock');
      voice.cue('close');
      return indicate('lock', 'Locked');
    }
    // When a film is open, leave the desk's independent sound preference alone.
    let level = apps?.adjustFilmSound(key);
    if (level === null) return indicate('volume', 'YouTube');
    if (level === undefined) {
      if (key === 'mute') navigate('sound');
      else {
        voice.setVolume(voice.volume + (key === 'up' ? 0.0625 : -0.0625));
        if (intended === 'control') apps?.showControl();
        if (intended === 'settings') apps?.syncSettings();
        voice.cue('next');
      }
      level = Math.round(voice.volume * 100);
    }
    indicate(level ? 'volume' : 'mute', level ? level + '%' : 'Silent');
  }
  $('.ip-side').onclick = (e) => {
    const key = e.target.closest('[data-key]');
    if (key) pressSide(key.dataset.key);
  };
  const times = document.querySelectorAll('.ip-digits');
  const dates = document.querySelectorAll('.ip-date');
  function updateTime() {
    const now = new Date();
    for (const node of times) node.textContent = clock.format(now);
    for (const node of dates) node.textContent = day.format(now);
  }
  updateTime();
  setInterval(updateTime, 15000);
  const state = { view: 'home', idle: true };
  let origin,
    source,
    progress = 0,
    last,
    closing,
    live,
    dirty,
    apps,
    loading,
    intended,
    revision = 0;
  let read = false,
    handoffPath;
  let relocked = false,
    pending,
    transfer,
    fill;
  const needsCode = () => relocked || !guest.solved();
  const code = phoneCode(screen, {
    voice,
    reduced,
    complete(next) {
      relocked = false;
      guest.unlock();
      navigate(next);
    },
    notebook(next) {
      dismiss(() => onBook(next));
    },
  });
  function ask(next, paste = false) {
    if (intended !== 'lock') paint('lock');
    code.show(next, paste);
  }
  const refresh = () => (dirty = true);
  window.addEventListener('resize', refresh);
  window.addEventListener('studio-light', refresh);
  function dismiss(path) {
    if (closing) return;
    handoffPath = path;
    if (voice.playing) voice.pause();
    if (!live || reduced.matches || !world.enabled) return finish();
    closing = true;
    screen.inert = true;
    voice.cue('close');
    if (progress === 1 && expandScreen(true)) return;
    startReturn();
  }
  function startReturn() {
    apps?.dispose();
    modal.classList.remove('ip-ready');
    last = performance.now();
  }
  function clear(handoff = false) {
    ++revision;
    fill?.cancel();
    fill = undefined;
    pending = transfer = undefined;
    code.hide();
    if (voice.playing) voice.pause();
    clearTimeout(hideStatus);
    speaking.hidden = true;
    status.classList.remove('ip-feedback');
    handoffPath = undefined;
    apps?.dispose();
    modal.close();
    modal.className = '';
    delete document.body.dataset.mode;
    if (origin === 'home') {
      if (live && progress > 0) world.render({ view: 'home', idle: true }, performance.now(), 0, 0);
      if (!handoff) {
        onReturn();
        voice.sound(false);
      }
    } else desktop.refresh();
    progress = 0;
    closing = live = false;
    if (source?.isConnected) source.focus({ preventScroll: true });
  }
  function finish() {
    // Land the phone on its stand before opening the notebook.
    const path = handoffPath;
    clear(!!path);
    if (typeof path === 'function') {
      record(origin, true);
      path();
    } else record(origin, true);
  }
  function paint(next, anchor) {
    intended = next;
    const locked = next === 'lock';
    screen.classList.toggle('ip-locked', locked);
    $('.ip-lock').inert = !locked;
    $('.ip-apps').inert = locked;
    if (locked) {
      apps?.dispose();
      notice.hidden = read;
      $('.ip-lock-mark').hidden = !needsCode();
    } else if (apps) {
      if (next === 'messages') read = true;
      apps.show(next, anchor, read);
    } else {
      const token = revision;
      load().then(() => {
        if (modal.open && token === revision && intended === next) paint(next, anchor);
      });
    }
  }
  function navigate(next, anchor) {
    if (closing) return;
    if (next === 'exit') return dismiss();
    if (next === 'theme' || next === 'sound') {
      document.querySelector(next === 'theme' ? '#light' : '#speaker').click();
      if (intended === 'control') apps?.showControl();
      if (intended === 'settings') apps?.syncSettings();
      return;
    }
    if (next === 'lock') {
      code.hide();
      relocked = true;
      if (voice.playing) voice.pause();
    } else if (needsCode()) {
      if (!code.active) ask(next);
      return;
    }
    paint(next, anchor);
    record(next === 'lock' ? 'iphone' : 'iphone/' + next, true);
  }
  function load() {
    if (!loading)
      loading = import('./iphone-apps.js')
        .then(({ mountApps }) => {
          apps = mountApps($('.ip-apps'), { navigate, voice, reduced, indicate });
        })
        .catch(() => {
          loading = null;
          $('.ip-apps').innerHTML =
            '<button class="ip-retry" data-ip="home">Couldn’t load apps. Tap to retry.</button>';
          intended = 'retry';
        });
    return loading;
  }
  // Match the last projected glass rectangle to the available browser
  // viewport, accounting for short screens and the mobile address bar.
  function expandScreen(reverse) {
    fill?.cancel();
    fill = undefined;
    if (!live || reduced.matches || !matchMedia('(max-width:590px),(max-height:510px)').matches) return false;
    const glass = flight.getBoundingClientRect();
    const rect = frame.getBoundingClientRect();
    if (!glass.width || !rect.width) return false;
    const start = {
      transform: 'scale(' + glass.width / rect.width + ',' + glass.height / rect.height + ')',
      borderRadius: '15.4% / 7.12%',
    };
    const end = { transform: 'none', borderRadius: '0%' };
    fill = frame.animate(reverse ? [end, start] : [start, end], {
      duration: reverse ? 190 : 320,
      easing: reverse ? 'ease-in' : 'cubic-bezier(.15,.75,.21,1)',
    });
    fill.onfinish = () => {
      fill = undefined;
      if (reverse) startReturn();
    };
    return true;
  }
  function settle() {
    modal.classList.add('ip-ready');
    screen.inert = false;
    expandScreen(false);
    if (pending) {
      ask(pending, transfer);
      pending = transfer = undefined;
    } else if (intended === 'lock') {
      if (!read) voice.cue('next');
      $('.ip-unlock').focus({ preventScroll: true });
    } else $('.ip-indicator').focus({ preventScroll: true });
  }
  function open(from, next, direct, paste) {
    // Deep links, notifications, lock shortcuts and the Home gesture all
    // resume their own destination after the same public notebook puzzle.
    const goal = paste || (next !== 'lock' && needsCode() ? next : undefined);
    if (goal) next = 'lock';
    if (modal.open && !closing) {
      code.hide();
      paint(next);
      if (goal) ask(goal, !!paste);
      return;
    }
    if (modal.open) clear(true);
    pending = goal;
    transfer = !!paste;
    revision++;
    origin = from;
    source = document.activeElement;
    voice.pause();
    document.querySelector('#caption').hidden = true;
    if (from !== 'home') desktop.suspend();
    else if (direct) world.render({ view: 'home', idle: true }, performance.now(), 0, 0);
    live = from === 'home' && world.enabled && !reduced.matches && !direct;
    progress = 0;
    closing = false;
    last = performance.now();
    document.body.dataset.mode = 'phone';
    modal.classList.toggle('ip-live', live);
    $('.ip-return').setAttribute('aria-label', from === 'home' ? 'Return to desk' : 'Close iPhone');
    $('.ip-return span').textContent = from === 'home' ? 'Desk' : 'Close';
    screen.inert = true;
    updateTime();
    paint(next);
    flight.style.transform = hit.style.transform;
    modal.showModal();
    if (!live) {
      settle();
      if (!reduced.matches && !direct) {
        const r = hit.getBoundingClientRect();
        const x = r.width ? r.x + r.width / 2 - innerWidth / 2 : 0;
        const y = r.height ? r.y + r.height / 2 - innerHeight / 2 : 32;
        const scale = r.height ? Math.min(1, r.height / frame.offsetHeight) : 0.84;
        frame.animate(
          [
            { transform: `translate(${x}px,${y}px) scale(${scale})`, opacity: 0.5 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 520, easing: 'cubic-bezier(.19,.77,.23,1)' },
        );
      }
    }
    load();
  }
  function draw(now) {
    if (closing && fill) return;
    if (!live) {
      if (dirty && origin === 'home' && world.enabled) world.render({ view: 'home', idle: true }, now, 0, 0);
      dirty = false;
      return;
    }
    if (!world.enabled || reduced.matches) {
      if (closing) return finish();
      live = false;
      modal.classList.remove('ip-live');
      settle();
      return;
    }
    if (!closing && progress === 1 && !dirty) return;
    const dt = Math.max(0, Math.min(78, now - last));
    last = now;
    const prior = progress;
    const duration = closing ? (handoffPath ? -565 : -770) : 1010;
    progress = Math.max(0, Math.min(1, progress + dt / duration));
    state.phoneZoom = progress * progress * (3 - 2 * progress);
    world.render(state, now, 0, 0);
    dirty = false;
    if (closing && progress === 0) finish();
    else if (progress === 1 && prior < 1) settle();
  }
  hit.onclick = () => route('iphone');
  close.onclick = $('.ip-return').onclick = () => dismiss();
  $('.ip-control').onclick = () => (intended === 'control' ? apps?.back() : navigate('control'));
  $('.ip-indicator').onclick = $('.ip-unlock').onclick = () => navigate('home');
  notice.onclick = () => navigate('messages');
  modal.addEventListener('click', (e) => {
    if (e.target === modal) return dismiss();
    const el = e.target.closest('[data-ip]');
    if (el) navigate(el.dataset.ip, el);
  });
  let touch;
  screen.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || code.active) return;
    const bar = !!e.target.closest('.ip-indicator');
    if (intended === 'lock' || bar) e.target.setPointerCapture?.(e.pointerId);
    const r = screen.getBoundingClientRect();
    touch = {
      x: e.clientX,
      y: e.clientY,
      bar,
      start: e.timeStamp,
      nearBottom: bar || r.bottom - e.clientY < 35,
      edge: e.clientX - r.left < 24,
      controls: e.target.closest('.ip-control'),
    };
  });
  // Track the lock screen with the finger. A short pull springs back.
  screen.addEventListener('pointermove', (e) => {
    if (!touch || reduced.matches || touch.controls) return;
    if (touch.bar && intended !== 'lock') {
      const pull = Math.min(0.28, (Math.max(0, touch.y - e.clientY) / screen.clientHeight) * 0.66);
      if (pull) {
        $('.ip-apps').style.transform = 'translateY(' + -pull * 33 + '%) scale(' + (1 - pull) + ')';
        $('.ip-apps').style.borderRadius = pull * 40 + 'cqw';
      }
      return;
    }
    if (intended !== 'lock') return;
    const dy = Math.min(0, e.clientY - touch.y);
    if (dy === 0 && !touch.dragged) return;
    touch.dragged = true;
    $('.ip-lock').style.cssText = 'transition:none;translate:0 ' + dy + 'px';
  });
  function releaseTouch() {
    if (touch?.bar) {
      $('.ip-apps').style.transform = '';
      $('.ip-apps').style.borderRadius = '';
    }
    if (touch?.dragged) $('.ip-lock').removeAttribute('style');
    touch = null;
  }
  screen.addEventListener('pointercancel', releaseTouch);
  screen.addEventListener('pointerup', (e) => {
    if (!touch) return;
    if (e.defaultPrevented) return releaseTouch();
    const dx = e.clientX - touch.x,
      dy = e.clientY - touch.y;
    if (touch.dragged) $('.ip-lock').removeAttribute('style');
    const pullControls = touch.controls && dy > 40 && Math.abs(dx) < dy;
    const up = dy < -42 && Math.abs(dx) < -dy && (intended === 'lock' || touch.nearBottom);
    const swipeBack = dx > 75 && Math.abs(dy) < 40 && touch.edge && intended !== 'lock' && intended !== 'home';
    const search =
      intended === 'home' &&
      dy > 65 &&
      Math.abs(dx) < 42 &&
      !e.target.closest('.ip-sheet[data-sheet="0"],.ip-sheet[data-sheet="3"]');
    const canSwitch = touch.bar && intended !== 'lock' && intended !== 'switcher';
    const held =
      canSwitch &&
      ((up && e.timeStamp - touch.start > 330) ||
        (e.timeStamp - touch.start > 490 && Math.abs(dx) < 12 && Math.abs(dy) < 12));
    const quick = canSwitch && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy);
    if (held || quick || up || pullControls || swipeBack || search || (touch.dragged && dy < -10)) {
      // A swipe ending on the notification should not also open it.
      const prevent = (click) => {
        click.preventDefault();
        click.stopPropagation();
      };
      screen.addEventListener('click', prevent, { once: true, capture: true });
      setTimeout(() => screen.removeEventListener('click', prevent, true), 60);
    }
    releaseTouch();
    if (held) navigate('switcher');
    else if (quick) apps?.quickSwitch();
    else if (pullControls) navigate('control');
    else if (up) navigate('home');
    else if (swipeBack) apps?.back();
    else if (search) navigate('search');
  });
  function back() {
    if (closing) return;
    if (code.active) return code.cancel();
    if (intended === 'home' || intended === 'lock' || !apps) dismiss();
    else apps.back();
  }
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    back();
  });
  return {
    open,
    draw,
    clear,
    needsCode,
    signalVoice,
    get active() {
      return modal.open;
    },
    get origin() {
      return origin;
    },
    keydown(e) {
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey || closing || screen.inert) return;
      if (code.active) return code.keydown(e);
      const full = document.fullscreenElement || document.webkitFullscreenElement;
      if (full && full !== document.documentElement) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        back();
      } else if (intended === 'lock' && e.key === 'ArrowUp') navigate('home');
      else if (intended !== 'lock') apps?.keydown(e);
    },
  };
}

export function quickAccess(onOpen, mobile) {
  const base = mobile ? '#iphone/' : '#';
  const sheet = document.createElement('dialog');
  sheet.id = 'quick-access';
  sheet.setAttribute('aria-label', 'Quick access');
  const links = [
    ['resume', 'Résumé'],
    ['experience', 'Experience'],
    ['education', 'Education'],
    ['projects', 'All projects'],
    ['contact', 'Contact'],
  ];
  sheet.innerHTML = `<button aria-label="Close quick access">${glyph('x')}</button>
    <h2>Mohamed <em>Charfi</em></h2><p>Forward Deployed Engineer · Lausanne</p>
    <div class="qa-featured">${[
      ['aura', 'Aura Home'],
      ['bot', 'Aura Bot'],
    ]
      .map(
        ([key, title]) =>
          `<a href="${base}projects/${key}"><img loading="lazy" alt="${title}" src="/rooms/studio/posters/${key}.webp"></a>`,
      )
      .join('')}</div>
    ${links.map(([path, label]) => `<a href="${base}${path}">${label}${glyph('arrow')}</a>`).join('')}`;
  document.body.append(sheet);
  document.getElementById('quick').onclick = () => {
    onOpen();
    sheet.showModal();
  };
  sheet.onclick = (e) => {
    if (e.target.closest('a,button') || e.clientX < sheet.getBoundingClientRect().left) sheet.close();
  };
  return sheet;
}
