import { mountTerminal } from './terminal.js';
import { appIcons } from './app-icons.js';
import { windowManager } from './windows.js';
import { createCatalog } from './catalog.js';
import { mountNotes, mountMail } from './personal-apps.js';
import { mountPreview } from './preview.js';
import { sceneWindows } from './scene-windows.js';
import { desktopFiles, mountFiles } from './desk-files.js';
import { mountSettings } from './settings.js';
import { ember } from './ember.js';
import { coast } from './coast.js';
import { lakePaper } from './lake-paper.js';
import { mountDock } from './dock.js';

const symbols = {
  cube: '<path d="m12 1 9.5 5.5v11L12 23l-9.5-5.5v-11Z M12 23V12L2.5 6.5 M12 12l9.5-5.5M7.25 3.75l9.5 5.5"/>',
  controls:
    '<rect x="2" y="3.7" width="20" height="6.6" rx="3.3" fill="currentColor" stroke="none"/><circle cx="5.6" cy="7" r="1.95" fill="#29304a" stroke="none"/><rect x="2.8" y="14" width="18.4" height="6" rx="3"/><circle cx="18" cy="17" r="1.8" fill="currentColor" stroke="none"/>',
  wifi: '<path d="M1 8a16.6 16.6 0 0 1 22 0m-19 3.5a12.2 12.2 0 0 1 16 0M7.2 15a7.3 7.3 0 0 1 9.6 0" style="stroke-width:2.65;stroke-linecap:butt"/><path d="M9 18.5q3-2.9 6 0L12 22Z" stroke="none" fill="currentColor"/>',
  settings:
    '<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  apple:
    '<path fill="currentColor" stroke="none" d="M15.8 1.4c.2 2.3-1.7 4.9-4.3 4.8-.2-2.4 2.1-4.6 4.3-4.8ZM19.7 8.4c-3.5 2.1-3.3 6.8.6 8.4-.7 2.1-2.7 5.7-4.8 5.7-1.3 0-2.2-.9-3.8-.9s-2.4.9-3.7.9c-2.2 0-5.6-5.7-5.6-9.7 0-3.7 2.4-6.4 5.6-6.4 1.3 0 2.8 1 3.8 1 .8 0 2.6-1.1 4.1-1.1 1.4 0 2.8.6 3.8 2.1Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.7M3 12h.7M3 19h.7"/>',
  sidebar: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M9 4v16M5 8h1M5 11h1M5 14h1"/>',
  eye: '<path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4"/>',
  person: '<circle cx="12" cy="8" r="5"/><path d="M3 21c0-10 18-10 18 0Z"/>',
  mail: '<rect x="1" y="5" width="22" height="15" rx="3"/><path d="m2 6 9 7q1 1 2 0l9-7"/>',
  file: '<path d="M6 2h8l5 5v15H5V2Zm8 0v6h5M8 12h8M8 16h6"/>',
  education: '<path d="M1 9 12 4l11 5-11 5ZM5 11v6q7 5 14 0v-6M22 10v7"/>',
  experience: '<rect x="2" y="7" width="20" height="14" rx="2.5"/><path d="M8 7V4h8v3M2 12q10 4 20 0M12 13v3"/>',
  projects: '<path d="m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};
const icon = (key) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + symbols[key] + '</svg>';
const label = {
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  resume: 'Résumé.pdf',
  about: 'About me',
  contact: 'Contact',
  finder: 'Applications',
  settings: 'Desktop Settings',
  developer: 'Developer Mode',
  terminal: 'Terminal',
};
const features = Object.keys(appIcons);
const photo = (key) => '/rooms/studio/' + key + '.jpg';
const tools = (action, title, symbol) =>
  '<button data-action="' +
  action +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  icon(symbol) +
  '</button>';

function application(key) {
  return `<button class="mc-item" data-room="${key}" aria-pressed="false">
    <img class="mc-app-icon" alt="" draggable="false" src="${appIcons[key]}">
    <span class="mc-label">${label[key]}</span>
    <span class="mc-kind">Application</span>
  </button>`;
}
function layout() {
  return `
  <canvas class="mc-paper" width="2400" height="1350"></canvas>
  <div class="mc-glare" aria-hidden="true"></div>
  <div class="mc-saver" aria-hidden="true"><span></span><strong></strong>
   <svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
  </div>
  <div class="mc-bar">
    <button data-menu="Mac" aria-label="Apple menu">${icon('apple')}</button>
    ${['Finder', 'File', 'Edit', 'View', 'Go', 'Window', 'Help'].map((key) => '<button data-menu="' + key + '">' + key + '</button>').join('')}
    <span class="mc-space"></span>
    <div class="mc-volume"><svg class="mc-idle"><use href="#audible"/></svg></div>
    <span class="mc-wifi" aria-hidden="true">${icon('wifi')}</span>
    ${tools('developer', 'Developer Mode (D)', 'cube')}
    ${tools('search', 'Spotlight', 'search')}
    <button data-menu="Control" aria-label="Control Center">${icon('controls')}</button>
    <time></time>
  </div>
  <div class="mc-menu" hidden></div>
  <nav class="mc-launch" aria-label="Desktop">${desktopFiles(label)}</nav>
  <div class="mc-window" role="group" aria-label="Finder window">
    <div class="mc-lights" data-drag>
      <button data-action="close" aria-label="Close window">×</button>
      <button data-action="min" aria-label="Minimize window">−</button>
      <button data-action="zoom" aria-label="Zoom window">⤢</button>
    </div>
    <div class="mc-side">
      <div class="mc-sub">Favorites</div>
      <button data-action="finder" aria-current="page">${icon('grid')}Applications</button>
      <button data-action="about">${icon('person')}About me</button>
      <button data-action="resume">${icon('file')}Résumé</button>
      <button data-action="contact">${icon('mail')}Contact</button>
    </div>
    <div class="mc-toolbar" data-drag>
      ${tools('side', 'Toggle sidebar', 'sidebar')}
      <b>Applications</b>
      <span class="mc-space"></span>
      ${tools('grid', 'Show icons', 'grid')}${tools('list', 'Show list', 'list')}
      <i></i>
      ${tools('preview', 'Quick Look (Space)', 'eye')}
      ${tools('search', 'Search portfolio', 'search')}
    </div>
    <div class="mc-grid">
      <div class="mc-head"><span>Name</span><span>Kind</span></div>
      ${features.map(application).join('')}
    </div>
    <div class="mc-status">
      <span class="mc-tip"></span>
      <button data-action="open"></button>
    </div>
  </div>
  <nav id="mac-dock" aria-label="Dock"></nav>
  <div class="mc-overlay" hidden>
    <div class="mc-preview" role="dialog" aria-label="Quick Look" hidden>
      <div>${tools('dismiss', 'Close Quick Look', 'close')}<span class="mc-preview-title"><img alt="" draggable="false"><b></b></span><span class="mc-space"></span><button data-action="open">Open ${icon('arrow')}</button></div>
      <img alt="" draggable="false">
    </div>
    <div class="mc-search" role="dialog" aria-label="Search portfolio" hidden>
      <div>${icon('search')}<input type="search" placeholder="Search Mohamed’s Mac" autocomplete="off" aria-label="Search Mohamed’s Mac">${tools('dismiss', 'Close search', 'close')}</div>
      <div class="mc-results"></div>
    </div>
  </div>`;
}

export function createDesktop({ collections, record, home, voice, reduced, world, explore }) {
  const root = document.getElementById('mac');
  root.innerHTML = layout();
  const $ = (selector) => root.querySelector(selector);
  const win = $('.mc-window'),
    items = [...root.querySelectorAll('.mc-item')];
  const menu = $('.mc-menu'),
    overlay = $('.mc-overlay'),
    preview = $('.mc-preview');
  const search = $('.mc-search'),
    input = $('.mc-search input'),
    results = $('.mc-results');
  const speaker = document.getElementById('speaker');
  const gridButton = $('[data-action=grid]'),
    listButton = $('[data-action=list]');
  mountDock($('#mac-dock'), (key) => {
    dismiss();
    navigate(paths[key], false, false, $('[data-app=' + key + ']'));
  });
  const defaults = {
    finder: 'finder',
    terminal: 'terminal',
    settings: 'settings',
    about: 'about',
    contact: 'contact',
    resume: 'resume',
    education: 'education',
    experience: 'experience',
    projects: 'projects',
  };
  const paths = { ...defaults };
  const setScene = (key) => voice.setScene(features.includes(key) ? key : 'intro');
  const windows = windowManager(root, reduced, (key) => {
    record(paths[key] || 'intro', true);
    setScene(key);
  });
  const catalog = createCatalog({ windows, collections, navigate, icon, reduced, world });
  const scenes = sceneWindows({ windows, world, catalog });
  const files = mountFiles($('.mc-launch'), (button) =>
    navigate(paths[button.dataset.launch], false, false, button.querySelector('.df-icon')),
  );
  const papers = [
    { id: 'ember', name: 'Ember', draw: (ctx) => ember(ctx, document.body.classList.contains('dusk')) },
    { id: 'coast', name: 'Pacific', draw: coast },
    { id: 'lake', name: 'Lac Léman', draw: lakePaper },
  ];
  let wallpaper, refreshSettings;
  function setWallpaper(id, force = false) {
    const paper = papers.find((p) => p.id === id) || papers[0];
    if (!force && wallpaper === paper.id) return;
    const ctx = $('.mc-paper').getContext('2d');
    ctx.save();
    paper.draw(ctx);
    ctx.restore();
    root.dataset.wallpaper = wallpaper = paper.id;
  }
  // Keep only visual preferences between visits. Drafts stay in memory.
  const preferenceKey = 'charfi-desktop-v1';
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(preferenceKey));
  } catch {}
  setWallpaper(saved?.wallpaper);
  window.addEventListener('studio-light', () => {
    if (wallpaper === 'ember') setWallpaper(wallpaper, true);
    const thumb = root.querySelector('button[data-wallpaper=ember] img');
    if (thumb) {
      const preview = document.createElement('canvas');
      preview.width = 320;
      preview.height = 180;
      papers[0].draw(preview.getContext('2d'));
      thumb.src = preview.toDataURL('image/jpeg', 0.91);
    }
  });
  if (Number.isFinite(saved?.size)) files.setSize(saved.size);
  function remember() {
    try {
      localStorage.setItem(preferenceKey, JSON.stringify({ wallpaper, size: files.getSize() }));
    } catch {}
  }
  function preferences(host) {
    const preview = document.createElement('canvas');
    preview.width = 320;
    preview.height = 180;
    const temp = document.createElement('canvas');
    temp.width = 2400;
    temp.height = 1350;
    const wallpapers = papers.map(({ id, name, draw }) => {
      if (id !== wallpaper) draw(temp.getContext('2d'));
      preview.getContext('2d').drawImage(id === wallpaper ? $('.mc-paper') : temp, 0, 0, 320, 180);
      return { id, name, src: preview.toDataURL('image/jpeg', 0.91) };
    });
    refreshSettings = mountSettings(host, {
      wallpapers,
      getWallpaper: () => wallpaper,
      setWallpaper: (id) => {
        setWallpaper(id);
        remember();
      },
      getSound: () => voice.enabled,
      setSound: (on) => {
        if (voice.enabled !== on) speaker.click();
      },
      cleanUp: files.cleanUp,
      getSize: files.getSize,
      setSize: (size) => {
        files.setSize(size);
        remember();
      },
    });
  }
  speaker.addEventListener('click', () => refreshSettings?.());
  const mounts = {
    terminal: mountTerminal,
    about: mountNotes,
    contact: mountMail,
    resume: mountPreview,
    settings: preferences,
  };
  const mount = (key) => {
    if (mounts[key]) {
      mounts[key](windows.content(key), navigate);
      delete mounts[key];
    }
    if (key === 'settings') refreshSettings();
  };
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const short = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fullDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', month: 'long', day: 'numeric' });
  function setTime() {
    const now = new Date();
    const digits = time.format(now);
    $('time').textContent = short.format(now).replaceAll(',', '') + '  ' + digits;
    $('time').dateTime = now.toISOString();
    $('.mc-saver span').textContent = fullDay.format(now);
    $('.mc-saver strong').textContent = digits;
  }
  setTime();
  setInterval(setTime, 5000);
  // The monitor shows the real desktop. Leave it alone for a minute
  // and the clock takes over until the next gesture.
  let lastActivity = performance.now();
  function wakeScreen() {
    lastActivity = performance.now();
    if (root.classList.contains('mc-asleep')) root.classList.remove('mc-asleep');
  }
  for (const event of ['pointermove', 'pointerdown', 'pointerup', 'keydown', 'keyup', 'popstate', 'focus', 'resize']) {
    window.addEventListener(event, wakeScreen, { passive: true });
  }
  setInterval(() => {
    if (document.body.dataset.view !== 'home' || document.body.dataset.mode) {
      lastActivity = performance.now();
      return;
    }
    if (!document.hidden && !reduced.matches && performance.now() - lastActivity > 60000)
      root.classList.add('mc-asleep');
  }, 1500);
  const touch = matchMedia('(hover: none)');
  let selected = -1,
    previousFocus,
    resultIndex = 0,
    lastClick = 0;
  const current = () => files.current()?.dataset.launch || features[selected] || features[0];
  function select(i) {
    selected = i;
    items.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    const key = current();
    $('.mc-tip').textContent = touch.matches
      ? 'Tap an app to open'
      : i < 0
        ? 'Double-click an app to open'
        : 'Space to preview';
    $('.mc-status button').hidden = i < 0;
    $('.mc-status button').innerHTML = 'Open ' + label[key] + icon('arrow');
    if (!preview.hidden) renderPreview();
  }
  function view(list) {
    win.classList.toggle('mc-list', list);
    gridButton.setAttribute('aria-pressed', String(!list));
    listButton.setAttribute('aria-pressed', String(list));
  }
  function animate(node, frames, duration = 210) {
    if (!reduced.matches) node.animate(frames, { duration, easing: 'cubic-bezier(.22,.75,.27,1)' });
  }
  function dismiss(restoreFocus = true) {
    menu.hidden = true;
    root.querySelector('[data-menu][aria-expanded=true]')?.removeAttribute('aria-expanded');
    if (overlay.hidden) return;
    overlay.hidden = preview.hidden = search.hidden = true;
    for (const node of Object.values(windows.apps)) node.inert = false;
    $('#mac-dock').inert = $('.mc-launch').inert = false;
    if (restoreFocus) (files.current() || previousFocus)?.focus({ preventScroll: true });
  }
  function modal(content) {
    if (overlay.hidden) previousFocus = document.activeElement;
    for (const node of Object.values(windows.apps)) node.inert = true;
    $('#mac-dock').inert = $('.mc-launch').inert = true;
    overlay.hidden = false;
    search.hidden = content !== search;
    preview.hidden = content !== preview;
    animate(content, [
      { scale: '.91', opacity: 0 },
      { scale: 1, opacity: 1 },
    ]);
    content.querySelector('input,[data-action=open]')?.focus({ preventScroll: true });
  }
  function renderPreview() {
    const key = current();
    $('.mc-preview b').textContent = label[key];
    const doc = key === 'resume';
    const artwork = $('.mc-preview > img');
    const appIcon = $('.mc-preview-title img');
    appIcon.hidden = doc;
    if (!doc) appIcon.src = appIcons[key];
    artwork.src = doc ? '/rooms/studio/resume-1.svg' : photo(key);
    artwork.classList.toggle('df-pdf', doc);
    artwork.alt = doc ? 'First page of Mohamed’s résumé' : label[key] + ' in 3D';
  }
  const index = [
    'terminal',
    'developer',
    ...features,
    'about',
    'contact',
    'resume',
    'finder',
    'settings',
  ].map((key) => ({
    title: label[key],
    key,
    info: $('[data-app=' + key + ']')?.getAttribute('aria-label') || 'wireframe source 3d model',
  }));
  for (const key of features) {
    collections[key].forEach((item, i) =>
      index.push({
        title: item.title,
        info: [item.id, item.company, item.when, item.note].join(' '),
        key,
        path: key + '/' + (key === 'projects' ? item.id : i + 1),
      }),
    );
  }
  function highlight(n) {
    const rows = [...results.querySelectorAll('button')];
    if (!rows.length) return;
    resultIndex = (n + rows.length) % rows.length;
    rows.forEach((r, i) => r.classList.toggle('mc-hit', i === resultIndex));
    rows[resultIndex].scrollIntoView({ block: 'nearest' });
  }
  const simplify = (str) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  input.oninput = () => {
    const phrase = simplify(input.value.trim());
    const query = phrase.split(/\s+/);
    const ranked = [];
    for (const entry of index) {
      if (!phrase && entry.path) continue;
      const title = simplify(entry.title);
      const corpus = simplify([entry.title, entry.info, entry.key].join(' '));
      if (!query.every((word) => corpus.includes(word))) continue;
      const score =
        title === phrase
          ? 5
          : title.startsWith(phrase)
            ? 4
            : title.includes(phrase)
              ? 3
              : query.every((w) => title.includes(w))
                ? 2
                : entry.path
                  ? 0
                  : 1;
      ranked.push({ entry, score });
    }
    ranked.sort((a, b) => b.score - a.score);
    results.replaceChildren();
    for (const { entry } of ranked) {
      const row = document.createElement('button');
      const text = document.createElement('span'),
        kind = document.createElement('small');
      text.textContent = entry.title;
      kind.textContent = entry.path ? label[entry.key] : features.includes(entry.key) ? 'Application' : '';
      const art = (
        entry.key === 'developer' ? $('[data-action=developer] svg') : $('[data-app=' + entry.key + '] img')
      ).cloneNode(true);
      row.append(art, text, kind);
      row.onclick = () => navigate(entry.path || entry.key);
      results.append(row);
    }
    if (!results.children.length) results.textContent = 'No matches';
    highlight(0);
  };
  function navigate(path, replace = false, fromHistory = false, source = null) {
    dismiss(false);
    files.select();
    if (path === 'home') return home();
    if (path === 'developer') return explore(path);
    if (path === 'intro') {
      windows.desktop();
      setScene('intro');
      if (!fromHistory) record('intro', replace);
      return;
    }
    const app = path.split('/')[0];
    if (!Object.hasOwn(windows.apps, app)) return;
    if (features.includes(app) && path === app && !fromHistory) path = paths[app];
    const opening = windows.front() !== app;
    if (voice.playing) voice.pause();
    if (paths[app] !== path || opening) voice.cue(opening ? 'open' : 'next');
    setScene(app);
    mount(app);
    windows.show(app, !fromHistory, source);
    if (features.includes(app)) catalog.open(app, path);
    // After launching an app, arrow keys belong to its content. Tab back
    // to the Dock to navigate between icons again.
    if (app === 'terminal') windows.apps[app].querySelector('input,textarea')?.focus({ preventScroll: true });
    else if (document.activeElement?.closest('#mac-dock')) {
      const target = windows.apps[app];
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    paths[app] = path;
    if (!fromHistory) record(path, replace);
  }
  function action(key) {
    if (key === 'dismiss') return dismiss();
    if (key === 'open') {
      const source = files.current()?.querySelector('.df-icon') || items[selected]?.querySelector('.mc-app-icon');
      return navigate(current(), false, false, source);
    }
    dismiss();
    switch (key) {
      case 'clean':
        files.cleanUp();
        break;
      case 'sound':
        speaker.click();
        break;
      case 'all':
        files.selectAll();
        break;
      case 'reveal': {
        const entry = features.indexOf(current());
        navigate('finder');
        select(entry);
        items[entry]?.focus({ preventScroll: true });
        break;
      }
      case 'finder':
        win.style.translate = '';
        navigate('finder');
        break;
      case 'close':
      case 'min':
        windows.close(key === 'min');
        voice.cue('close');
        break;
      case 'look':
        windows.apps[windows.front()]?.querySelector('.sc-look')?.click();
        break;
      case 'left':
      case 'right':
        windows.tile(key);
        break;
      case 'browse':
        $('.sc-browse').click();
        break;
      case 'zoom':
        windows.zoom();
        break;
      case 'side':
        win.classList.toggle('mc-no-side');
        break;
      case 'grid':
      case 'list':
        if (windows.front() !== 'finder') navigate(paths.finder);
        view(key === 'list');
        break;
      case 'preview':
        modal(preview);
        renderPreview();
        break;
      case 'search':
        modal(search);
        input.value = '';
        input.oninput();
        input.focus();
        break;
      case 'replay':
        navigate('intro');
        voice.start();
        break;
      default:
        navigate(key);
    }
  }
  const menus = {
    Mac: [
      ['About Mohamed', 'about'],
      [],
      ['Developer Mode', 'developer', 'D'],
      [],
      ['System Settings…', 'settings'],
      ['Applications', 'finder'],
      [],
      ['Show desktop', 'intro'],
      ['Back to desk', 'home'],
    ],
    Finder: [
      ['Show Applications', 'finder'],
      ['Search…', 'search'],
      ['Replay welcome', 'replay'],
    ],
    Control: [],
    Help: [
      ['Search…', 'search', '/'],
      ['Replay Welcome', 'replay'],
      [],
      ['About Mohamed', 'about'],
      ['Contact Mohamed', 'contact'],
    ],
    Edit: [['Select All on Desktop', 'all'], ['Clean Up Desktop', 'clean'], [], ['Find…', 'search', '/']],
    File: [
      ['Open', 'open'],
      ['Quick Look', 'preview'],
      ['Résumé.pdf', 'resume'],
    ],
    View: [
      ['as Icons', 'grid'],
      ['as List', 'list'],
      ['Show Applications', 'finder'],
    ],
    Go: [
      ['Show Desktop', 'intro'],
      ['Terminal', 'terminal'],
      [],
      ...features.map((key) => [label[key], key]),
      ['Contact', 'contact'],
    ],
    Window: [
      ['Show Finder', 'finder'],
      ['Minimize', 'min'],
      ['Zoom', 'zoom'],
      ['Close', 'close'],
    ],
  };
  function openMenu(button) {
    const wasOpen = button.hasAttribute('aria-expanded');
    dismiss();
    if (wasOpen) return;
    button.setAttribute('aria-expanded', 'true');
    const key = button.dataset.menu;
    let commands = menus[key];
    if (key === 'Control')
      commands = [
        [voice.enabled ? 'Mute Sound' : 'Enable Sound', 'sound'],
        ['Replay Welcome', 'replay'],
        [],
        ['Desktop Settings…', 'settings'],
        ['Show Desktop', 'intro'],
      ];
    if (key === 'Finder' && windows.front() && windows.front() !== 'finder')
      commands = [
        ['Show Finder', 'finder'],
        ['Search…', 'search'],
        ['Replay welcome', 'replay'],
      ];
    if (key === 'File' && !files.current() && windows.front() !== 'finder')
      commands = [
        ['Open in Finder', 'finder'],
        ['Résumé.pdf', 'resume'],
        ['Close Window', 'close'],
      ];
    if (key === 'View' && !windows.front())
      commands = [['Clean Up', 'clean'], ['Change Wallpaper…', 'settings'], [], ['Show Applications', 'finder']];
    if (key === 'View' && features.includes(windows.front())) {
      const look = windows.apps[windows.front()].querySelector('.sc-look');
      commands = [
        ...(windows.front() === 'projects' && !$('.sc-browse').hidden ? [[$('.sc-browse').title, 'browse']] : []),
        ...(!look.hidden ? [[look.title, 'look']] : []),
        ['Zoom', 'zoom'],
      ];
    }
    if (key === 'Window')
      commands = [
        ['Finder', 'finder'],
        ...features.map((key) => [label[key], key]),
        ['Notes', 'about'],
        ['Mail', 'contact'],
        ['Preview', 'resume'],
        ['System Settings', 'settings'],
        ['Terminal', 'terminal'],
        [],
        ...(windows.front() && windows.canTile()
          ? [
              ['Tile Left', 'left'],
              ['Tile Right', 'right'],
            ]
          : []),
        ...menus.Window.slice(1),
      ];
    displayMenu(commands, button.offsetLeft, $('.mc-bar').offsetHeight);
  }
  function displayMenu(options, x, y) {
    menu.hidden = false;
    menu.replaceChildren(
      ...options.map(([name, key, shortcut]) => {
        if (!name) return document.createElement('hr');
        const b = document.createElement('button');
        b.textContent = name;
        if (shortcut) {
          const hint = document.createElement('small');
          hint.textContent = shortcut;
          b.append(hint);
        }
        b.dataset.action = key;
        b.disabled = !windows.front() && ['min', 'zoom', 'close'].includes(key);
        return b;
      }),
    );
    menu.style.left = Math.min(root.clientWidth - menu.offsetWidth - 5, x) + 'px';
    menu.style.top =
      Math.max($('.mc-bar').offsetHeight, Math.min(root.clientHeight - menu.offsetHeight - 5, y)) + 'px';
  }
  let wallpaperDown = false;
  root.addEventListener('pointerdown', (e) => {
    wallpaperDown = menu.hidden && e.button === 0 && e.target.matches('.mc-launch') && !files.current();
    if (e.target.closest('[data-window],#mac-dock')) files.select();
    if (e.target.closest('#mac-dock')) return;
    if (!e.target.closest('.mc-menu,[data-menu],.mc-overlay')) dismiss();
    if (e.target === root || (e.target.closest('.mc-grid') && !e.target.closest('button'))) select(-1);
  });
  root.addEventListener('click', (e) => {
    if (e.target === overlay) return dismiss();
    if (
      wallpaperDown &&
      e.target.matches('.mc-launch') &&
      !files.didDrag() &&
      !e.shiftKey &&
      !e.metaKey &&
      !e.ctrlKey
    ) {
      windows.toggleDesktop();
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.menu) return openMenu(button);
    if (button.dataset.action) return action(button.dataset.action, button);
    if (!button.dataset.room) return;
    const i = items.indexOf(button),
      again = i === selected && performance.now() - lastClick < 620;
    select(i);
    lastClick = performance.now();
    if (touch.matches || e.pointerType === 'touch' || !e.detail || again || e.detail >= 2) action('open');
  });
  $('.mc-bar').onpointerover = (e) => {
    const next = e.target.closest('[data-menu]');
    if (
      e.pointerType === 'mouse' &&
      next &&
      root.querySelector('[data-menu][aria-expanded=true]') &&
      !next.hasAttribute('aria-expanded')
    )
      openMenu(next);
  };
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.mc-launch')) {
      e.preventDefault();
      dismiss();
      const file = e.target.closest('[data-launch]');
      files.select(file);
      displayMenu(
        file
          ? [
              ['Open', 'open'],
              ['Quick Look “' + label[current()] + '”', 'preview'],
              ...(current() === 'resume' ? [] : [[], ['Show in Finder', 'reveal']]),
            ]
          : [['Show Desktop', 'intro'], ['Clean Up', 'clean'], [], ['Desktop Settings…', 'settings']],
        e.clientX,
        e.clientY,
      );
      return;
    }
    const button = e.target.closest('[data-room]');
    if (!button) return;
    e.preventDefault();
    dismiss();
    select(items.indexOf(button));
    displayMenu(
      [
        ['Open', 'open'],
        ['Quick Look “' + label[current()] + '”', 'preview'],
      ],
      e.clientX,
      e.clientY,
    );
  });
  function keydown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'Escape') {
      e.preventDefault();
      if (!overlay.hidden || !menu.hidden) dismiss();
      else if (files.current()) {
        files.select();
        document.activeElement.blur();
      } else if (windows.front() === 'finder') {
        if (selected >= 0) select(-1);
        else windows.close();
      } else if (catalog.back(windows.front())) return;
      else if (windows.front()) windows.close();
      else action('home');
      return;
    }
    if (!search.hidden) {
      if (k === 'Enter' && e.target === input) {
        e.preventDefault();
        results.querySelector('.mc-hit')?.click();
      }
      if (['ArrowUp', 'ArrowDown'].includes(k)) {
        e.preventDefault();
        highlight(resultIndex + (k === 'ArrowUp' ? -1 : 1));
      }
      return;
    }
    if (!menu.hidden) {
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        const visible = [...root.querySelectorAll('.mc-bar [data-menu]')].filter((el) => el.offsetWidth);
        const at = visible.findIndex((el) => el.hasAttribute('aria-expanded'));
        if (at >= 0) {
          e.preventDefault();
          openMenu(visible[(at + visible.length + (k === 'ArrowLeft' ? -1 : 1)) % visible.length]);
          menu.querySelector('button:enabled')?.focus();
        }
        return;
      }
      const opts = [...menu.querySelectorAll('button:enabled')];
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        const i = opts.indexOf(document.activeElement);
        opts[
          i < 0
            ? k === 'ArrowDown'
              ? 0
              : opts.length - 1
            : (i + (k === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length
        ].focus();
      }
      return;
    }
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (k === '/' && !e.repeat) {
      e.preventDefault();
      action('search');
      return;
    }
    if (files.current() || (!windows.front() && preview.hidden)) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
        e.preventDefault();
        files.step(k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1);
        if (!preview.hidden) renderPreview();
        return;
      }
      if (files.current() && k === ' ' && !e.repeat) {
        e.preventDefault();
        action(preview.hidden ? 'preview' : 'dismiss');
        return;
      }
      if (files.current() && k === 'Enter' && !e.target.closest('button')) {
        e.preventDefault();
        action('open');
        return;
      }
      if (preview.hidden) return;
    }
    if (preview.hidden && windows.front() !== 'finder') {
      catalog.keydown(e, windows.front());
      return;
    }
    if (
      k === ' ' &&
      !e.repeat &&
      (e.target.closest('[data-room]') || !e.target.closest('button') || !preview.hidden)
    ) {
      e.preventDefault();
      action(preview.hidden ? 'preview' : 'dismiss');
      return;
    }
    if (k === 'Enter' && !preview.hidden && !e.target.matches('[data-action=dismiss]:focus-visible')) {
      e.preventDefault();
      action('open');
      return;
    }
    if (win.hidden && preview.hidden) return;
    if (k === 'Enter' && selected >= 0 && !e.target.closest('button')) {
      e.preventDefault();
      action('open');
      return;
    }
    if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(k)) {
      e.preventDefault();
      const back = ['ArrowLeft', 'ArrowUp'].includes(k);
      select(selected < 0 ? (back ? 2 : 0) : (selected + (back ? 2 : 1)) % 3);
      if (preview.hidden) items[selected].focus();
    }
  }
  view(false);
  select(-1);
  function activate(active) {
    dismiss();
    if (!active) {
      root.classList.remove('mc-invite');
      files.select();
      scenes.release();
      windows.reset();
      Object.assign(paths, defaults);
      catalog.reset();
      win.classList.remove('mc-no-side');
      view(false);
      select(-1);
    }
    root.inert = !active;
    $('.mc-idle').toggleAttribute('hidden', active);
    if (active) $('.mc-volume').append(speaker);
    else document.querySelector('footer').prepend(speaker);
    speaker.hidden = !active;
  }
  function draw(now, energy, story) {
    root.classList.toggle('mc-invite', voice.playing && story > 0.73 && !windows.front());
    scenes.draw(now, energy);
  }
  return {
    activate,
    idle: (now) => now - lastActivity,
    suspend: scenes.release,
    keydown,
    draw,
    show: (path) => navigate(path, false, true),
    refresh: scenes.refresh,
    search: () => action('search'),
  };
}
