import { journey, shelves } from '/four/content.js';
import { notes as sharedNotes } from './personal-apps.js';
import { project, videos, runtime, poster, prefs, persist, glyph as mediaGlyph } from './safari-library.js';
import { mountPlayer } from './safari-player.js';
import { icon, glyph } from './iphone-art.js';

import { labels, springboard } from './iphone-home.js';
import { nativePage, wireNative, syncSettings } from './iphone-native.js';
import { utilityPage, wireUtility, utilityKey } from './iphone-utilities.js';
import { shortcuts, composeMail } from './iphone-actions.js';
import { appSwitcher } from './iphone-switcher.js';
import { mapPage, wireMap } from './iphone-maps.js';

const notes = sharedNotes.map((note) =>
  note.name === 'This Mac'
    ? {
        ...note,
        name: 'This iPhone',
        title: 'The red notebook',
        paragraphs: [
          'I wanted to give you my phone for a few minutes. So I built one you can open in a browser.',
          'I like the idea that you have to put the phone down and open a paper notebook to get in.',
        ],
        links: [['About me', 'notes/0']],
      }
    : note,
);
const photos = ['aura', 'bot', 'robot', 'tchu', 'debate', 'journey-planner'].map((id) => ({
  src: '/rooms/studio/album/' + id + '.webp',
  title: project(id).title,
  target: 'projects/' + id,
}));
const all = [...videos, ...shelves.MAYA];
const list = (name) =>
  name === 'saved' ? prefs.saved.map(project) : name === 'history' ? prefs.history.map(project) : all;
const email = 'mohamedcharfi@icloud.com';
const itemLink = (title, href) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer">${title}${glyph('external')}</a>`;
const open = (to, label, mark = 'right') => `<button data-ip="${to}">${label}${glyph(mark)}</button>`;
const navbar = (title, back = 'home', right = '') => `<div class="ip-navbar">
  <button data-ip="${back}" aria-label="Back">${glyph('back')}</button>
  <strong>${title}</strong>${right}</div>`;
function playback(item) {
  const time = runtime(item);
  if (!time) return '';
  const duration = time.split(':').reduce((sum, digits) => sum * 60 + Number(digits), 0);
  const seconds = prefs.position[item.id] || 0;
  const marker = seconds
    ? `<i class="ip-progress" style="--played:${Math.min(100, (seconds * 100) / duration)}%"></i>`
    : '';
  return `<small>${time}</small>${marker}`;
}
const card = (item) => `<button class="ip-project" data-ip="projects/${item.id}">
  <span><img loading="lazy" src="${poster(item)}" alt="">
  ${playback(item)}</span>
  <span><strong>${item.title}</strong><small>${item.company}</small></span>${glyph('right')}</button>`;
const filters = [
  ['all', 'All projects', 'grid'],
  ['saved', 'Watch later', 'bookmark'],
  ['history', 'History', 'history'],
];
const libraryPaths = new Set(['projects', ...filters.map(([id]) => 'projects/' + id)]);
const scrollKey = (path) => (path === 'projects' ? 'projects/all' : path);

function library(key) {
  return (
    navbar('Projects') +
    `<div class="ip-scroll ip-library">
      ${list(key).map(card).join('') || '<p class="ip-empty">' + (key === 'saved' ? 'Save a video to watch it here.' : 'Videos you play will appear here.') + '</p>'}
    </div>
    <nav class="ip-filters" aria-label="Project library" style="--tab:${filters.findIndex(([id]) => id === key)}">
      <i aria-hidden="true"></i>
      ${filters.map(([id, title, symbol]) => `<button data-ip="projects/${id}" aria-pressed="${id === key}">${id === 'saved' ? glyph(symbol) : mediaGlyph(symbol)}${title}</button>`).join('')}
    </nav>`
  );
}

function detail(item, previous) {
  const film = !!runtime(item);
  const next = videos[(videos.indexOf(item) + 1) % videos.length];
  return (
    navbar(
      'Projects',
      previous,
      film
        ? `<button data-save aria-label="Watch later" aria-pressed="${prefs.saved.includes(item.id)}">${glyph('bookmark')}</button>`
        : '',
    ) +
    `<div class="ip-scroll ip-detail"><div class="ip-media">
      <img src="${poster(item)}" alt="">
      ${film ? `<button data-film aria-label="Play ${item.title}">${glyph('play')}${playback(item)}</button>` : ''}
    </div>
    <div class="ip-text"><h2>${item.title}</h2><small>${item.company}</small><p>${item.note}</p></div>
    ${item.link ? '<div class="ip-group">' + itemLink(...item.link) + '</div>' : ''}
    ${film ? `<div class="ip-next"><strong>Up next</strong>${card(next)}</div>` : ''}</div>`
  );
}

function resumeApp() {
  return (
    navbar('Résumé') +
    `<div class="ip-scroll"><div class="ip-group">
    ${itemLink('Open PDF', '/resume.pdf')}</div>
    ${[1, 2].map((i) => `<a href="/resume.pdf#page=${i}" target="_blank" rel="noopener"><img class="ip-document" loading="lazy" alt="Résumé page ${i}" src="/rooms/studio/resume-${i}.svg"></a>`).join('')}</div>`
  );
}

function background(app) {
  return (
    navbar(labels[app]) +
    '<div class="ip-scroll">' +
    journey[labels[app]]
      .map(
        (item, i) => `<div class="ip-story">
      <img src="/rooms/studio/${app}${i ? '-' + (i + 1) : ''}.jpg" loading="lazy" alt="">
      <div class="ip-text"><small>${item.when}</small><h2>${item.title}</h2><b>${item.company}</b><p>${item.note}</p></div>
      ${item.link ? '<div class="ip-group">' + open(item.link[1].slice(1).replace('category/', ''), item.link[0]) + '</div>' : ''}</div>`,
      )
      .join('') +
    '</div>'
  );
}

function messages() {
  return (
    navbar('Aura Bot') +
    `<div class="ip-scroll ip-chat">
    ${icon('bot')}<small>Messages · Demo</small>
    <p>Can you watch for a used Echo Dot? I want to take one apart for Aura.</p>
    <p>Sure. I’ll check once a day.</p>
    <p>Only ping me if there’s a good one.</p>
    <small>Today</small>
    <p>Found a secondhand Echo Dot near Lausanne. Want a look?</p>
    <button class="ip-bubble" data-ip="projects/bot">
      <img src="${poster(project('bot'))}" alt=""><b>See how I built Aura Bot</b>
      <small>mohamedcharfi.com</small></button>
    <div class="ip-group">${open('notes/4', 'Why an Echo Dot?')}</div>
  </div>`
  );
}

function contact() {
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:Mohamed Charfi',
    'N:Charfi;Mohamed;;;',
    'EMAIL:' + email,
    'URL:https://mohamedcharfi.com',
    'END:VCARD',
    '',
  ].join('\r\n');
  return (
    navbar('My Card') +
    `<div class="ip-scroll ip-contact">
    <div class="ip-initials">MC</div><h2>Mohamed Charfi</h2><p>Forward Deployed Engineer</p>
    <div class="ip-group"><a href="mailto:${email}">${email}${glyph('mail')}</a>
      <button data-copy>Copy email${glyph('copy')}</button></div>
    <div class="ip-group">${itemLink('LinkedIn', 'https://www.linkedin.com/in/mohamedcharfi/')}${itemLink('GitHub', 'https://github.com/charfimohamed')}</div>
    <div class="ip-group"><a href="data:text/vcard;charset=utf-8,${encodeURIComponent(vcard)}" download="Mohamed-Charfi.vcf">Save contact${glyph('share')}</a></div>
  </div>`
  );
}

function notebook(i) {
  const note = notes[i];
  if (!note)
    return (
      navbar('Notes') +
      '<div class="ip-scroll"><div class="ip-group ip-notes">' +
      notes
        .map((n, index) => open('notes/' + index, `<span><b>${n.name}</b><small>${n.preview}</small></span>`))
        .join('') +
      '</div></div>'
    );
  const target = (path) => (path === 'iphone' ? 'messages' : path.replace('category/', ''));
  return (
    navbar('Notes', 'notes') +
    `<div class="ip-scroll"><div class="ip-text ip-paper">
    <h2>${note.title}</h2>${note.paragraphs.map((p) => '<p>' + p + '</p>').join('')}${note.illustration || ''}</div>
    <div class="ip-group">${note.links.map(([label, path]) => open(target(path), path === 'iphone' ? 'Open Messages' : label)).join('')}</div></div>`
  );
}

const photoAt = (i) => (i + photos.length) % photos.length;
function gallery(i) {
  const photo = photos[i];
  if (!photo)
    return (
      navbar('Photos') +
      `<div class="ip-scroll ip-photos"><h2>Project stills</h2><div>
    ${photos.map((p, j) => `<button data-ip="photos/${j}" aria-label="${p.title}"><img alt="" src="${p.src}"></button>`).join('')}</div><small>${photos.length} photos</small></div>`
    );
  return (
    navbar(photo.title, 'photos') +
    `<div class="ip-scroll ip-photo">
    <div class="ip-stage"><div class="ip-roll">
      ${[-1, 0, 1].map((offset) => `<img draggable="false" alt="${offset ? '' : photo.title}" src="${photos[photoAt(i + offset)].src}">`).join('')}
    </div></div>
    <div class="ip-strip">
    ${photos.map((p, j) => `<button data-ip="photos/${j}" aria-current="${j === i}" aria-label="${p.title}"><img alt="" src="${p.src}"></button>`).join('')}
    </div><div class="ip-group">${open(photo.target, 'View project')}</div></div>`
  );
}

function worldClock() {
  const cities = ['Lausanne', 'Tunis', 'Copenhagen'];
  return (
    navbar('World Clock') +
    '<div class="ip-scroll">' +
    cities
      .map((city, i) => {
        const timeZone = ['Europe/Zurich', 'Africa/Tunis', 'Europe/Copenhagen'][i];
        return `<div class="ip-city"><span>${city}</span><time>${new Intl.DateTimeFormat('en-GB', { timeZone, timeStyle: 'short' }).format(new Date())}</time></div>`;
      })
      .join('') +
    '<div class="ip-group">' +
    open('education', 'My education') +
    open('experience', 'My work') +
    '</div></div>'
  );
}

function search() {
  return (
    navbar('Search') +
    `<div class="ip-scroll ip-search"><label>${glyph('search')}<input aria-label="Search iPhone" type="search" enterkeyhint="search" placeholder="Apps and projects" autocomplete="off" autocapitalize="off"></label><div class="ip-results"></div></div>`
  );
}
function results(query) {
  const match = (text) => text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const apps = Object.entries(labels)
    .filter(([, label]) => match(label))
    .map(([k, label]) => open(k, icon(k) + label))
    .join('');
  const found = query.trim()
    ? all
        .filter((item) => match(item.title + ' ' + item.company + ' ' + item.note))
        .map(card)
        .join('')
    : '';
  return (
    (apps ? '<div class="ip-group">' + apps + '</div>' : '') + found || '<p class="ip-empty">No results</p>'
  );
}

export function mountApps(host, { navigate, voice, reduced, indicate }) {
  let current,
    player,
    previous = 'projects',
    searchText = '',
    beforeControl,
    ticker,
    swipe;
  const scroll = new Map();
  const home = springboard(host, reduced);
  const mail = composeMail(email);
  const switcher = appSwitcher(host, navigate, reduced, mail);
  let resuming = false;
  const trail = [];
  const glass = host.parentElement;
  host.tabIndex = -1;
  const $ = (selector) => host.querySelector(selector);
  const viewport = window.visualViewport;
  // On iOS the keyboard can cover part of the layout viewport. Reserve
  // that space for scrolling without shrinking the simulated phone itself.
  function fitSearch() {
    const scroller = $('.ip-search');
    if (!viewport || !scroller) return;
    const overlap = scroller.getBoundingClientRect().bottom - viewport.height - viewport.offsetTop;
    scroller.style.setProperty('--keyboard', Math.max(0, overlap) + 'px');
  }
  function stop() {
    swipe = null;
    home.stop();
    viewport?.removeEventListener('resize', fitSearch);
    clearInterval(ticker);
    if (player) {
      player.dispose();
      const item = project(current.split('/')[1]);
      if (item && $('.ip-media')) {
        const thumbnail = new Image();
        thumbnail.src = poster(item);
        thumbnail.alt = '';
        $('.ip-media').replaceChildren(thumbnail);
      }
      player = undefined;
      voice.setWatching(false);
    }
  }
  // A backgrounded video should neither keep playing nor autoplay on return.
  function parkPlayer() {
    if (!player) return;
    const path = current;
    show(path, null, false, true);
  }
  window.addEventListener('pagehide', parkPlayer);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) parkPlayer();
  });
  function dispose() {
    stop();
    host.replaceChildren();
    trail.length = 0;
    mail.clear();
    switcher.clear();
    scroll.clear();
    searchText = '';
    previous = 'projects';
    current = null;
    glass.removeAttribute('data-phone-app');
  }
  function back() {
    if (current === 'control') return navigate(beforeControl || 'home');
    if (current === 'home') return home.first() || navigate('exit');
    if (current === 'switcher') return navigate('home');
    const target = $('.ip-navbar [data-ip]');
    navigate(target?.dataset.ip || 'home');
  }
  let brightness = 100;
  function control() {
    const dark = document.body.classList.contains('dusk');
    const slider = (key, label, symbol, value) => `<label class="ip-level">${glyph(symbol)}
        <input type="range" data-level="${key}" min="0" max="100" value="${value}" aria-label="${label}"><span>${label}</span>
      </label>`;
    return (
      navbar('Control Center', beforeControl || 'home') +
      `<div class="ip-scroll ip-controls">
        <div class="ip-switches">
          ${open('theme', dark ? 'Light mode' : 'Dark mode', dark ? 'sun' : 'moon')}
          ${open('sound', voice.enabled ? 'Mute' : 'Sound on', voice.enabled ? 'mute' : 'volume')}
        </div>
        <div class="ip-levels">
          ${slider('brightness', 'Brightness', 'sun', brightness)}
          ${slider('volume', 'Volume', 'volume', Math.round(voice.volume * 100))}
        </div>
        <div class="ip-switches">
          ${open('lock', 'Lock iPhone', 'lock')}
          ${open('switcher', 'App Switcher', 'copy')}
          ${open('exit', 'Put down', 'down')}
        </div>
      </div>`
    );
  }
  function showControl() {
    host.innerHTML = control();
    for (const input of host.querySelectorAll('[data-level]')) {
      const update = () => input.style.setProperty('--level', input.value + '%');
      update();
      input.oninput = () => {
        update();
        if (input.dataset.level === 'brightness') {
          brightness = input.valueAsNumber;
          glass.style.setProperty('--dim', (100 - brightness) * 0.006);
          indicate('sun', brightness + '%');
        } else {
          const enabled = voice.enabled;
          voice.setVolume(input.valueAsNumber / 100);
          indicate(voice.enabled ? 'volume' : 'mute', input.value + '%');
          if (voice.enabled !== enabled)
            $('[data-ip=sound]').outerHTML = open(
              'sound',
              voice.enabled ? 'Mute' : 'Sound on',
              voice.enabled ? 'mute' : 'volume',
            );
        }
      };
      if (input.dataset.level === 'volume') input.onchange = () => voice.cue('next');
    }
  }
  function show(path, anchor, read, refresh = false) {
    if (!/^[a-z-]+(?:\/[a-z0-9-]+)?$/.test(path)) return navigate('home');
    const [app, key] = path.split('/');
    const which = /^\d+$/.test(key) ? Number(key) : -1;
    const item = app === 'projects' && project(key);
    const wasSwitcher = current === 'switcher';
    const saved = switcher.card(path);
    const resume = (wasSwitcher || resuming) && saved?.path === path;
    resuming = false;
    const oldTrail = trail.slice();
    if (app === 'control' && current !== 'control') beforeControl = current || 'lock';
    if (!refresh && path === current && app !== 'control') {
      if (app === 'home') home.first();
      return;
    }
    if (!refresh && item && current !== 'control' && (wasSwitcher || !$('.ip-detail'))) {
      const linked = ['messages', 'search', 'notes', 'photos', 'files', 'shortcuts', 'calendar'].includes(
        current?.split('/')[0],
      );
      previous = libraryPaths.has(current) || linked ? current : 'projects';
    }
    const prev = current;
    const reverse = !wasSwitcher && $('.ip-navbar [data-ip]')?.dataset.ip === path;
    // Preserve the entry point when a file, note or map pin opens another app.
    if (resume) trail.splice(0, trail.length, ...saved.trail);
    else if (wasSwitcher || app === 'switcher') trail.length = 0;
    else if (!refresh && prev && prev !== 'control' && app !== 'control') {
      if (app === 'home' || prev === 'home') trail.length = 0;
      else if (reverse) trail.pop();
      else if (!(
        (libraryPaths.has(prev) && libraryPaths.has(path)) ||
        (prev.startsWith('photos/') && app === 'photos') ||
        ($('.ip-detail') && item)
      )) {
        if (trail.includes(path)) trail.splice(trail.indexOf(path));
        else trail.push(prev);
      }
    }
    const tab = !wasSwitcher && $('.ip-filters')?.style.getPropertyValue('--tab');
    const container = !wasSwitcher && $('.ip-scroll');
    if (container) scroll.set(scrollKey(prev), container.scrollTop);
    if (prev === 'search') searchText = $('.ip-search input').value;
    if (app === 'home') {
      scroll.clear();
      searchText = '';
    }
    const photoChange = !wasSwitcher && photos[which] && app === 'photos' && $('.ip-roll');
    const offset = swipe?.offset || 0;
    host.getAnimations().forEach((animation) => animation.cancel());
    const from = anchor?.getBoundingClientRect();
    const bounds = from && host.getBoundingClientRect();
    stop();
    switcher.capture(prev, path, oldTrail);
    current = path;
    glass.dataset.phoneApp = app;
    switch (app) {
      case 'switcher':
        switcher.display();
        host.focus({ preventScroll: true });
        return;
      case 'home':
        home.show(read);
        break;
      case 'settings':
      case 'files':
        host.innerHTML = nativePage(path, navbar, voice, { photos, notes });
        wireNative(host, path, voice, navigate, reverse || prev === 'control' || resume);
        break;
      case 'calendar':
      case 'calculator':
        if (saved?.surface.childElementCount) {
          host.replaceChildren(...saved.surface.childNodes);
          $('.ip-navbar [aria-label="Back"]').dataset.ip = 'home';
        } else {
          host.innerHTML = utilityPage(app, navbar);
          wireUtility(host, app);
        }
        break;
      case 'maps':
        host.innerHTML = mapPage(navbar);
        wireMap(host);
        break;
      case 'shortcuts':
        host.innerHTML = shortcuts(navbar);
        break;
      case 'mail':
        mail.show(host, navbar);
        break;
      case 'education':
      case 'experience':
        host.innerHTML = background(app);
        if (which > 0) {
          const story = host.querySelectorAll('.ip-story')[which - 1];
          if (story) $('.ip-scroll').scrollTop = story.offsetTop;
        }
        break;
      case 'projects':
        if (key === 'maya' || key === 'epfl') {
          const name = key.toUpperCase();
          host.innerHTML =
            navbar(name + ' projects', 'projects') +
            '<div class="ip-scroll ip-library">' +
            shelves[name].map(card).join('') +
            '</div>';
          break;
        }
        host.innerHTML = item
          ? detail(item, previous)
          : library(['saved', 'history'].includes(key) ? key : 'all');
        if (item && runtime(item)) {
          $('[data-film]').onclick = () => {
            voice.setWatching(true);
            $('.ip-scroll').scrollTop = 0;
            player = mountPlayer($('.ip-media'), item);
          };
          const save = $('[data-save]');
          save.onclick = () => {
            prefs.saved = prefs.saved.includes(item.id)
              ? prefs.saved.filter((id) => id !== item.id)
              : [item.id, ...prefs.saved];
            persist();
            save.setAttribute('aria-pressed', prefs.saved.includes(item.id));
            indicate('bookmark', prefs.saved.includes(item.id) ? 'Saved' : 'Removed');
          };
        }
        break;
      case 'notes':
        host.innerHTML = notebook(which);
        break;
      case 'photos':
        host.innerHTML = gallery(which);
        break;
      case 'messages':
        host.innerHTML = messages();
        break;
      case 'resume':
        host.innerHTML = resumeApp();
        break;
      case 'control':
        showControl();
        break;
      case 'clock':
        host.innerHTML = worldClock();
        ticker = setInterval(() => {
          const doc = document.createElement('div');
          doc.innerHTML = worldClock();
          host
            .querySelectorAll('time')
            .forEach((t, i) => (t.textContent = doc.querySelectorAll('time')[i].textContent));
        }, 15000);
        break;
      case 'contact':
        host.innerHTML = contact();
        $('[data-copy]').onclick = async (e) => {
          const button = e.currentTarget;
          try {
            await navigator.clipboard.writeText(email);
            button.textContent = 'Email copied';
          } catch {
            button.textContent = email;
            button.style.userSelect = 'text';
          }
        };
        break;
      case 'search': {
        host.innerHTML = search();
        const input = $('input');
        input.value = searchText;
        input.oninput = () => {
          $('.ip-results').innerHTML = results(input.value);
          $('.ip-scroll').scrollTop = 0;
        };
        input.oninput();
        if (!reverse) input.focus({ preventScroll: true });
        viewport?.addEventListener('resize', fitSearch);
        fitSearch();
        break;
      }
      default:
        return navigate('home');
    }
    const backButton = $('.ip-navbar [aria-label="Back"]');
    if (app !== 'control' && backButton && trail.length) backButton.dataset.ip = trail.at(-1);
    if (app !== 'search' || reverse) host.focus({ preventScroll: true });
    if (resume && $('.ip-scroll')) $('.ip-scroll').scrollTop = saved.top;
    else if (scroll.has(scrollKey(path)) && (reverse || refresh || libraryPaths.has(path)))
      $('.ip-scroll').scrollTop = scroll.get(scrollKey(path));
    if (reduced.matches || prev === current) return;
    const ease = 'cubic-bezier(.17,.86,.21,1)';
    if (photoChange) {
      const former = Number(prev.split('/')[1]);
      const direction =
        which === photoAt(former + 1) ? 1 : which === photoAt(former - 1) ? -1 : Math.sign(which - former);
      $('.ip-roll').animate(
        [{ transform: `translateX(calc(${direction * 100}% + ${offset}px))` }, { transform: 'none' }],
        { duration: 320, easing: ease },
      );
      return;
    }
    if (tab && libraryPaths.has(path)) {
      const bar = $('.ip-filters');
      const selected = bar.style.getPropertyValue('--tab');
      if (tab !== selected) {
        bar.firstElementChild.animate(
          [{ transform: `translateX(${tab * 100}%)` }, { transform: `translateX(${selected * 100}%)` }],
          { duration: 310, easing: ease },
        );
        $('.ip-scroll')?.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 180 });
      }
      return;
    }
    // Keep the status area and shared navigation still between detail screens.
    if (
      prev &&
      !wasSwitcher &&
      !resume &&
      prev !== 'home' &&
      app !== 'home' &&
      app !== 'control' &&
      prev !== 'control'
    ) {
      $('.ip-scroll')?.animate(
        [
          { transform: reverse ? 'translateX(-11%)' : 'translateX(18%)', opacity: 0.28 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 285, easing: ease },
      );
      return;
    }
    const spring = app === 'home';
    const zoom = from && prev === 'home' && bounds.width;
    const start = zoom
      ? {
          transform: `translate(${from.left + from.width / 2 - bounds.left - bounds.width / 2}px,${from.top + from.height / 2 - bounds.top - bounds.height / 2}px) scale(.125)`,
          borderRadius: '28%',
          opacity: 0.38,
        }
      : { transform: spring ? 'scale(1.12)' : 'translateX(8%)', opacity: 0.38 };
    host.animate([start, { transform: 'none', opacity: 1, borderRadius: '0%' }], {
      duration: zoom ? 395 : 280,
      easing: ease,
    });
  }
  // Keep only three project stills in the strip so swiping is immediate
  // even on a slow connection. Leave the left screen edge for Back.
  host.addEventListener('pointerdown', (e) => {
    const stage = e.target.closest('.ip-stage');
    if (!stage || e.button !== 0 || !e.isPrimary || e.clientX - host.getBoundingClientRect().left < 24) return;
    const roll = $('.ip-roll');
    roll.getAnimations().forEach((a) => a.cancel());
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, width: stage.clientWidth, offset: 0, roll };
    stage.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove', (e) => {
    if (e.pointerId !== swipe?.id || reduced.matches) return;
    const limit = swipe.width;
    swipe.offset = Math.max(-limit, Math.min(limit, e.clientX - swipe.x));
    swipe.roll.style.transform = `translateX(${swipe.offset}px)`;
  });
  function slidePhoto(direction) {
    const i = Number(current.split('/')[1]);
    navigate('photos/' + photoAt(i + direction));
  }
  function endSwipe(e) {
    if (e.pointerId !== swipe?.id) return;
    const { x, y, offset, roll } = swipe;
    const dx = e.clientX - x;
    if (e.type === 'pointerup' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - y)) {
      e.preventDefault();
      slidePhoto(dx > 0 ? -1 : 1);
    } else if (offset) {
      roll.style.transform = '';
      if (!reduced.matches)
        roll.animate([{ transform: `translateX(${offset}px)` }, { transform: 'none' }], {
          duration: 220,
          easing: 'ease-out',
        });
    }
    swipe = null;
  }
  host.addEventListener('pointerup', endSwipe);
  host.addEventListener('pointercancel', endSwipe);
  return {
    show,
    showControl,
    dispose,
    back,
    quickSwitch() {
      const last = switcher.recent(current);
      if (last) {
        resuming = true;
        navigate(last);
      }
    },
    syncSettings: () => syncSettings(host, voice),
    adjustFilmSound: (key) => player?.adjustSound(key),
    keydown(e) {
      if (current === 'home') return home.key(e);
      if (current === 'switcher' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const deck = $('.ip-deck');
        deck.scrollBy({
          left: (e.key === 'ArrowLeft' ? -1 : 1) * deck.clientWidth * 0.71,
          behavior: reduced.matches ? 'instant' : 'smooth',
        });
        return;
      }
      if (current === 'calculator' || current === 'calendar') return utilityKey(host, e);
      if (current === 'search' && e.key === 'Enter' && e.target === $('input')) {
        e.preventDefault();
        $('.ip-results button')?.click();
      }
      if (current?.startsWith('photos/') && ['ArrowLeft', 'ArrowRight'].includes(e.key))
        slidePhoto(e.key === 'ArrowLeft' ? -1 : 1);
      player?.keydown(e);
    },
  };
}
