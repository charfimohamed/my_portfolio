import { mountPhone, quickAccess } from './iphone.js';
import { recall, store } from './visit.js';
import { showcase } from './showcase.js';
import { journey, shelves } from '/four/content.js';
import { soundtrack } from '/four/audio.js';
import { createDesktop } from './mac.js';
import { welcome } from './welcome.js';
import { guestLock } from './lock.js';
import { journal } from './journal.js';
import { mountStillScreen } from './still-screen.js';

const $ = (selector) => document.querySelector(selector);
const stage = $('#stage'),
  screen = $('#mac'),
  caption = $('#caption');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let world = { enabled: false, render() {} };
try {
  const context = stage
    .querySelector('canvas')
    .getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  // WebGL can be backed entirely by a CPU rasterizer on computers with
  // acceleration disabled. In that case use the existing rendered views.
  const info = context?.getExtension('WEBGL_debug_renderer_info');
  const software =
    info &&
    /swiftshader|llvmpipe|lavapipe|software rasterizer|basic render driver/i.test(
      context.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  if (context && !software) {
    // Fetch the desk maps alongside Three.js only for a live desk.
    if (!location.hash || location.hash === '#home') {
      for (const map of ['desk-occlusion.webp', 'wood-table.jpg']) {
        const preload = document.createElement('link');
        Object.assign(preload, {
          rel: 'preload',
          as: 'image',
          href: '/rooms/studio/' + map,
          crossOrigin: 'anonymous',
        });
        document.head.append(preload);
      }
    }
    world = (await import('./renderer.js')).createWorld(stage, context, reduced);
  }
} catch (error) {
  console.warn('3D unavailable, using stills.', error);
  document.body.classList.remove('webgl');
}
const voice = soundtrack('mac', welcome);
const collections = {
  education: journey.Education,
  experience: journey.Experience,
  projects: Object.values(shelves).flat(),
};
const desktop = createDesktop({
  collections,
  record,
  home: () => route('home'),
  lockScreen,
  voice,
  reduced,
  world,
  explore: route,
});
const exhibit = showcase({ world, desktop, reduced, voice, route, record });
let solved = recall('solved');
// Keep the device stable if a visitor rotates during a camera move.
const mobile = matchMedia('(max-width:590px), (pointer:coarse) and (max-height:520px)').matches;
function lockScreen() {
  voice.pause();
  caption.hidden = true;
  // Returning to the lock screen parks the workspace and releases any
  // video or live 3D app. The public deep links are still available.
  desktop.activate(false);
  desktop.activate(true);
  solved = false;
  store('solved', false);
  searchPending = false;
  destination = 'intro';
  record(destination, true);
  lock.relock();
}
const lock = guestLock(
  screen,
  reduced,
  () => route('home'),
  () => {
    // Only the first successful unlock gets the welcome. Returning from
    // the desk is navigation, and Help → Replay Welcome is explicit.
    const welcomeNeeded = solved == null;
    solved = true;
    store('solved', true);
    desktop.show('intro', true);
    if (welcomeNeeded) voice.start(welcome.handoff);
    if (searchPending) {
      searchPending = false;
      desktop.search();
    }
  },
  () => notebook.open(),
);
if (solved === true) lock.release(false);
const notebook = journal({
  voice,
  reduced,
  world,
  mobile,
  phoneLocked: () => phone.needsCode(),
  enterPhone(sound, paste, next) {
    voice.sound(!!sound);
    route(paste ? 'iphone' : 'iphone/home', { phoneCode: paste ? next : undefined });
  },
  locked: () => lock.locked,
  leaveMac() {
    if (!inMac) return false;
    // A direct #intro visit may not have created the studio yet. Prepare
    // the projected screen behind the responsive lock before the pullback.
    world.render(approach, performance.now(), 1.849, 0);
    if (!world.enabled) return false;
    lock.depart();
    return true;
  },
  returnToMac() {
    world.render(approach, performance.now(), 1.85, 0);
    lock.settle();
  },
  enter(sound, paste, arrived) {
    if (!inMac) route('intro', { sound, arrived });
    if (paste) lock.paste();
  },
});
mountStillScreen();
const phone = mountPhone({
  world,
  desktop,
  voice,
  reduced,
  route,
  record,
  guest: {
    solved: () => solved === true,
    unlock() {
      const first = solved == null;
      lock.release(false);
      solved = true;
      store('solved', true);
      if (first && voice.enabled) voice.start(welcome.handoff);
    },
  },
  onReturn: () => notebook.backToDesk(),
  onBook(next) {
    if (inMac) {
      const sound = voice.enabled;
      route('home');
      voice.sound(sound);
    }
    notebook.openPhone(next);
  },
});
const quick = quickAccess(() => {
  if (notebook.seeking) {
    notebook.reset();
    voice.sound(false);
  }
}, mobile);
let current = 'home';
const aliases = {
  gallery: 'intro',
  rooms: 'intro',
  work: 'projects',
  skills: 'about',
  contacts: 'contact',
  desktop: 'intro',
};
const titles = {
  home: 'Forward Deployed Engineer',
  iphone: 'My iPhone',
  terminal: 'Terminal',
  developer: 'Developer Mode',
  intro: 'My Mac',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  finder: 'Applications',
  contact: 'Contact',
  resume: 'Résumé',
  about: 'About me',
  settings: 'Desktop Settings',
};
let inMac = false,
  arrival = 0,
  settled = false,
  destination,
  searchPending = false;
const desk = { view: 'home' },
  approach = { view: 'intro' };
const canvas = stage.querySelector('canvas');
canvas.addEventListener('webglcontextlost', desktop.refresh);
canvas.addEventListener('staticviews', desktop.refresh);
canvas.addEventListener('webglcontextrestored', desktop.refresh);

function record(path, replace = false, fromHistory = false) {
  const [section, id] = path.split('/');
  if (section !== 'developer' && section !== 'iphone') current = path;
  const selected =
    section === 'projects'
      ? collections.projects.find((item) => item.id === id)
      : Object.hasOwn(collections, section)
        ? collections[section][Number(id) - 1]
        : undefined;
  document.title = 'Mohamed Charfi — ' + (selected?.title || titles[section]);
  const address = location.pathname + location.search + (path === 'home' ? '' : '#' + path);
  if (!fromHistory && address !== location.pathname + location.search + location.hash)
    history[replace ? 'replaceState' : 'pushState']({}, '', address);
}

function route(
  request,
  { history = false, sound, initial = false, search = false, arrived = false, phoneCode } = {},
) {
  quick.close();
  notebook.reset();
  const device = request.replace(/^#\/?/, '');
  if (device === 'iphone' || device.startsWith('iphone/')) {
    if (exhibit.active) exhibit.hide();
    if (initial) route('home', { initial: true, history: true });
    phone.open(current, device.slice(7) || 'lock', initial || history, phoneCode);
    record(device, false, history);
    return;
  }
  if (phone.active) {
    const restore = phone.origin;
    phone.clear();
    if ((device || 'home') === restore) {
      record(restore, true, history);
      return;
    }
  }
  searchPending = search;
  // Older gallery and embedded demo bookmarks open the project details.
  const original = request.replace(/^#\/?/, '');
  const normalized =
    original === 'rooms/lamp'
      ? 'projects/aura'
      : original.replace(/^rooms\//, '').replace(/^(projects\/[^/]+)\/(?:demo|lamp)\/?$/, '$1');
  const [name, ...parts] = normalized.split('/');
  const key = Object.hasOwn(aliases, name) ? aliases[name] : name;
  const retired =
    key === 'projects' &&
    parts.length > 0 &&
    !(parts[0] === 'category' && ['maya', 'epfl'].includes(parts[1])) &&
    !collections.projects.some((item) => item.id === parts[0]);
  const path = retired
    ? 'projects'
    : !Object.hasOwn(titles, key)
      ? 'home'
      : Object.hasOwn(collections, key)
        ? [key, ...parts].join('/')
        : key;
  const legacy = retired || name === 'rooms' || name === 'gallery' || normalized !== original;
  if (key === 'developer') {
    if (initial) route('intro', { initial: true, history: true });
    record(path, legacy || initial, history && !initial);
    exhibit.open(current);
    return;
  }
  if (exhibit.active) {
    const restored = path === exhibit.origin;
    exhibit.hide();
    if (restored) {
      record(path, legacy, history);
      return;
    }
  }
  // A shared app or résumé link should open the requested content directly.
  if (path !== 'home' && path !== 'intro') lock.release(false);
  record(path, legacy, history && !legacy);
  const wasInMac = inMac;
  inMac = path !== 'home';
  if (!inMac || !wasInMac) {
    document.body.dataset.view = inMac ? 'intro' : 'home';
    document.body.classList.toggle(
      'still-approach',
      !world.enabled && path === 'intro' && !initial && !history && !search && !reduced.matches,
    );
    document.body.classList.toggle('night', inMac);
    $('header').hidden = $('#home').hidden = inMac;
    desktop.activate(inMac);
    screen.inert = true;
    caption.hidden = true;
    if (!initial) $('main').focus({ preventScroll: true });
  }
  if (!inMac) {
    lock.sync(false, false);
    voice.pause();
    if (wasInMac || (initial && !lock.locked)) notebook.backToDesk();
    voice.sound(false);
    screen.classList.remove('mc-live');
    return;
  }
  if (!wasInMac) {
    if (sound !== undefined) voice.sound(sound);
    arrival = performance.now();
    settled = arrived || initial || history || reduced.matches || !world.enabled;
    if (settled && !initial) world.render(approach, arrival, 1.85, 0);
    if (!arrived) {
      screen.classList.toggle('mc-live', settled);
      screen.inert = !settled;
    }
  }
  destination = path;
  arrive(arrived);
}
function arrive(animate) {
  // Typing the last digit during camera travel can complete the unlock
  // synchronously inside settle(). The guest callback handles that case.
  const unlocked = !lock.locked;
  if (animate) lock.settle();
  else lock.sync(true, settled);
  if (!settled || !unlocked) return;
  desktop.show(destination, solved === true);
  if (searchPending) desktop.search();
}
let lastDeskFrame = -Infinity;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  if (phone.active) {
    const track = voice.playing && voice.tick(now);
    if (track && track.story >= 0.999) voice.pause();
    phone.signalVoice(track ? track.energy : 0);
    return phone.draw(now);
  }
  if (exhibit.active) {
    exhibit.draw(now);
    return;
  }
  notebook.advance(now);
  if (!inMac || notebook.live) {
    const idle = desktop.idle(now);
    desk.reading = notebook.progress;
    desk.guideTime = notebook.guideTime;
    // Keep the dolly and page turn at display speed. Only throttle after
    // the book is completely open, or while displaying the still fallback.
    let interval = idle > 60000 ? 80 : idle > 4000 ? 32 : 0;
    if (desk.guideTime) interval = 0;
    if (notebook.active) interval = notebook.live && desk.reading < 1 ? 0 : 100;
    if (now - lastDeskFrame < interval) return;
    desk.idle = interval > 0;
    lastDeskFrame = now;
    world.render(desk, now, notebook.clock, 0);
    return;
  }
  const { story, line, energy } = voice.tick(now);
  const hideCaption = !voice.playing || !line;
  if (caption.hidden !== hideCaption) {
    caption.hidden = hideCaption;
    caption.setAttribute('aria-live', caption.hidden ? 'off' : 'polite');
  }
  if (line && caption.textContent !== line) caption.textContent = line;
  if (story >= 0.999 && voice.playing) voice.pause();
  if (!settled) {
    const t = Math.max(0, now - arrival) / 1000;
    if (t < 1.85 && !reduced.matches && world.enabled) {
      world.render(approach, now, t, energy);
      return;
    }
    world.render(approach, now, 1.85, 0);
    settled = true;
    arrive(true);
  }
  if (!lock.locked) desktop.draw(now, energy, story);
}
const tools = document.createElement('div');
tools.className = 'desk-tools';
tools.innerHTML = `<button id="light" aria-label="Dark mode"></button>
<button id="inspect" title="Developer Mode (D)" aria-label="Developer Mode">${$('[data-action=developer] svg').outerHTML}</button>`;
$('header').insertBefore(tools, $('#menu-button'));
const light = $('#light');
function syncLight(dusk) {
  light.setAttribute('aria-pressed', dusk);
  light.title = dusk ? 'Switch to light mode' : 'Switch to dark mode';
  light.innerHTML = dusk
    ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/></svg>';
}
syncLight(document.body.classList.contains('dusk'));
light.onclick = () => {
  const dusk = document.body.classList.toggle('dusk');
  syncLight(dusk);
  window.dispatchEvent(new CustomEvent('studio-light', { detail: dusk }));
};
$('#inspect').onclick = () => route('developer');
window.addEventListener('desk-cue', (e) => {
  if (voice.enabled) voice.cue(e.detail === 'coffee' ? 'open' : 'next');
});
const browse = $('#menu-button');
browse.removeAttribute('aria-expanded');
browse.removeAttribute('aria-controls');
browse.title = mobile ? 'Search my iPhone' : 'Search my Mac';
browse.setAttribute('aria-label', browse.title);
browse.onclick = () => route(mobile ? 'iphone/search' : 'intro', { search: true, sound: voice.enabled });
$('#screen-start').setAttribute('aria-label', 'Explore my Mac with sound');
$('#shortcut')?.remove();
$('#exit')?.remove();
$('#rooms')?.remove();
$('#menu a[href="#rooms"]')?.remove();
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]');
  if (!link || e.defaultPrevented || e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
  e.preventDefault();
  route(link.hash, { sound: link.hash === '#intro' });
});
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || document.body.classList.contains('booting')) return;
  if (quick.open) return;
  if (phone.active) return phone.keydown(e);
  if (exhibit.active) {
    exhibit.keydown(e);
    return;
  }
  if (notebook.active) return;
  if (!inMac && notebook.seeking && e.key === 'Escape') {
    voice.sound(false);
    notebook.reset();
    return;
  }
  if (lock.keydown(e)) return;
  if (
    !(inMac && (!settled || screen.classList.contains('ms-open'))) &&
    !e.repeat &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.target.closest('input,textarea,[contenteditable]') &&
    e.key.toLowerCase() === 'd'
  ) {
    e.preventDefault();
    route('developer');
    return;
  }
  if (inMac) {
    if (settled) desktop.keydown(e);
    return;
  }
  if (!e.target.closest('button,a') && !e.repeat && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    $('#screen-start').click();
  }
});
window.addEventListener('popstate', () => route(location.hash, { history: true }));
export function prepare() {
  const now = performance.now();
  if (!location.hash || location.hash === '#home') world.render(desk, now, 0, 0);
}
export function start() {
  route(location.hash, { initial: true, history: true });
  requestAnimationFrame(frame);
}
