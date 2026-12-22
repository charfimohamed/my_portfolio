import { icon, glyph } from './iphone-art.js';

export const labels = {
  projects: 'Projects',
  education: 'Education',
  experience: 'Experience',
  resume: 'Résumé',
  files: 'Files',
  maps: 'Maps',
  shortcuts: 'Shortcuts',
  mail: 'Mail',
  messages: 'Messages',
  photos: 'Photos',
  notes: 'Notes',
  contact: 'Contacts',
  calendar: 'Calendar',
  clock: 'Clock',
  calculator: 'Calculator',
  settings: 'Settings',
};
const portfolio = ['projects', 'education', 'experience', 'resume'];
const tools = ['files', 'maps', 'shortcuts', 'mail'];
const dock = ['messages', 'photos', 'notes', 'contact'];
const utilities = ['calendar', 'clock', 'calculator', 'settings'];
const launch = (key) =>
  `<button data-ip="${key}" aria-label="${labels[key]}">${icon(key)}<span>${labels[key]}</span></button>`;
const row = (apps) => `<div class="ip-row">${apps.map(launch).join('')}</div>`;
const dateString = (now, format) => now.toLocaleDateString('en-US', format);
function timeWidget(now) {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', timeStyle: 'medium' })
    .format(now)
    .split(':')
    .map(Number);
  const hands = [30 * (h + m / 60), 6 * (m + s / 60), 6 * s]
    .map((angle, i) => `<i style="--angle:${angle}deg;--period:${[43200, 3600, 60][i]}s"></i>`)
    .join('');
  return `<button data-ip="clock" aria-label="World Clock in Lausanne">
    <div class="ip-dial">${Array.from({ length: 12 }, (_, i) => `<span style="--n:${i}">${i || 12}</span>`).join('')}${hands}</div>
    <span>Lausanne</span>
  </button>`;
}
function monthWidget(now) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const count = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const offset = (start.getDay() + 6) % 7;
  return `<button data-ip="calendar" aria-label="${dateString(now, { dateStyle: 'full' })}">
    <div class="ip-agenda">
      <strong>${dateString(now, { month: 'long' })}</strong>
      <span>${[...'MTWTFSS'].map((day) => '<b>' + day + '</b>').join('')}${Array.from(
        { length: count + offset },
        (_, i) => {
          const date = i + 1 - offset;
          return `<i${date === now.getDate() ? ' class="ip-today"' : ''}>${date > 0 ? date : ''}</i>`;
        },
      ).join('')}</span>
    </div><span>Calendar</span></button>`;
}
const photoWidget = `<button class="ip-wide ip-wide-photo" data-ip="photos/0" aria-label="Open Aura Home in Photos"><img alt="" draggable="false" src="/rooms/studio/album/aura.webp"></button>`;
const noteWidget = `<button class="ip-wide ip-wide-note" data-ip="notes/0">
  <span>${icon('notes')} About me</span>
  <strong>Hi, I’m Mohamed.</strong><img src="/images/room/charfi.png" alt="" draggable="false">
</button>`;
const pageNames = ['Today View', 'Home Screen 1', 'Home Screen 2', 'App Library'];
function layout(n) {
  const now = new Date();
  if (n === 0)
    return `<div class="ip-day"><button data-ip="calendar">${dateString(now, { weekday: 'long', month: 'long', day: 'numeric' })}</button></div>
    ${noteWidget}
    <div class="ip-favorites">${row(['projects', 'messages', 'notes', 'resume'])}</div>
    <button class="ip-wide ip-wide-map" data-ip="maps">
    <span>${glyph('external')} Lausanne</span><strong>Where I’ve studied and worked</strong></button>
    ${photoWidget}`;
  if (n === 1)
    return `<div class="ip-widgets">${timeWidget(now)}${monthWidget(now)}</div>
    ${row(portfolio)}${row(tools)}`;
  if (n === 2)
    return `${photoWidget}<div class="ip-wide-label">Photos</div>${row(utilities)}${noteWidget}<div class="ip-wide-label">Notes</div>`;
  return `<button class="ip-lib-search" data-ip="search">${glyph('search')} App Library</button>
    <div class="ip-collections">${[
      ['Portfolio', portfolio],
      ['Personal', dock],
      ['Productivity', tools],
      ['Utilities', utilities],
    ]
      .map(
        ([name, apps]) =>
          `<div role="group" aria-label="${name}"><div>${apps.map(launch).join('')}</div><b>${name}</b></div>`,
      )
      .join('')}</div>`;
}

// One active page, plus a neighbour only for the duration of the drag.
// The Dock stays in the same layer throughout both Home Screens.
export function springboard(host, reduced) {
  const limit = (n) => Math.max(0, Math.min(3, n));
  let index = 1,
    root,
    active,
    neighbor,
    touch,
    until = 0,
    settling;
  const isOuter = (n) => n === 0 || n === 3;
  function page(n) {
    const content = document.createElement('div');
    content.className = 'ip-sheet';
    content.setAttribute('role', 'group');
    content.dataset.sheet = n;
    content.setAttribute('aria-label', pageNames[n]);
    content.innerHTML = layout(n);
    root.prepend(content);
    return content;
  }
  function sync() {
    root.dataset.page = index;
    for (const node of root.querySelectorAll('[data-page-index]')) {
      node.setAttribute('aria-pressed', String(Number(node.dataset.pageIndex) === index));
    }
    for (const node of root.querySelectorAll('.ip-tray,.ip-pager')) node.inert = isOuter(index);
    active.inert = false;
  }
  function reset() {
    settling?.cancel();
    settling = null;
    neighbor?.remove();
    neighbor = null;
    active?.getAnimations().forEach((a) => a.cancel());
    if (active) active.style.transform = '';
    root?.classList.remove('ip-paging');
    touch = null;
  }
  function prepare(n) {
    if (!neighbor || Number(neighbor.dataset.sheet) !== n) {
      neighbor?.remove();
      neighbor = page(n);
      neighbor.inert = true;
    }
    return neighbor;
  }
  const offset = (p) => 'translate3d(' + p * 100 + '%,0,0)';
  function go(n, from = 0) {
    if (!root) return;
    if (settling) reset();
    const next = limit(n);
    const step = Math.sign(next - index);
    const side = step || -Math.sign(from);
    if (!side) return reset();
    const incoming = step ? prepare(next) : neighbor;
    const leaving = active;
    if (step) {
      leaving.inert = true;
      active = incoming;
      neighbor = leaving;
      index = next;
      sync();
      if (!root.contains(document.activeElement)) host.focus({ preventScroll: true });
    }
    touch = null;
    if (reduced.matches) return reset();
    const timing = { duration: step ? 370 : 235, easing: 'cubic-bezier(.17,.82,.22,1)', fill: 'both' };
    const glide = (el, start, end) =>
      el.animate([{ transform: offset(start) }, { transform: offset(end) }], timing);
    const out = glide(leaving, from, -step);
    const into = incoming && glide(incoming, side + from, side - step);
    settling = step ? into : out;
    settling.onfinish = reset;
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('.ip-pager')) return;
    reset();
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, width: host.clientWidth, at: e.timeStamp, dx: 0 };
  }
  function move(e) {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX - touch.x;
    if (!touch.drag) {
      const dy = Math.abs(e.clientY - touch.y);
      if (Math.max(Math.abs(dx), dy) < 7) return;
      if (Math.abs(dx) < dy) {
        touch = null;
        return;
      }
      root.setPointerCapture(e.pointerId);
      touch.drag = true;
      root.classList.add('ip-paging');
    }
    const side = dx < 0 ? 1 : -1;
    const edge = limit(index + side) === index;
    const delta = Math.min(1, Math.abs(dx) / touch.width) * (edge ? 0.19 : 1);
    touch.dx = -side * delta;
    if (reduced.matches) return;
    if (!edge) prepare(index + side).style.transform = offset(side + touch.dx);
    else {
      neighbor?.remove();
      neighbor = null;
    }
    active.style.transform = offset(touch.dx);
  }
  function up(e) {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.drag) {
      touch = null;
      return;
    }
    e.preventDefault();
    const { dx, at, width } = touch;
    const commit =
      e.type === 'pointerup' && (Math.abs(dx) > 0.21 || (Math.abs(dx) * width > 24 && e.timeStamp - at < 290));
    go(index - (commit ? Math.sign(dx) : 0), dx);
  }
  function show(read) {
    host.innerHTML = `<div class="ip-spring ${read ? 'ip-read' : ''}">
      <div class="ip-pager" role="group" aria-label="Home Screen pages">
        ${[1, 2].map((n) => `<button data-page-index="${n}" aria-label="Home Screen ${n}"></button>`).join('')}
        <button class="ip-search-pill" data-ip="search" aria-label="Search">${glyph('search')}</button>
      </div>
      <div class="ip-row ip-tray">${dock.map(launch).join('')}</div>
    </div>`;
    root = host.firstElementChild;
    active = page(index);
    sync();
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('dragstart', (e) => e.preventDefault());
    root.addEventListener('click', (e) => {
      const to = e.target.closest('[data-page-index]');
      if (to) go(Number(to.dataset.pageIndex));
    });
    root.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) < Math.max(6, Math.abs(e.deltaY))) return;
        e.preventDefault();
        if (e.timeStamp > until) go(index + Math.sign(e.deltaX));
        until = e.timeStamp + 220;
      },
      { passive: false },
    );
  }
  return {
    show,
    stop() {
      reset();
      root = active = null;
    },
    first() {
      if (index === 1) return false;
      go(1);
      return true;
    },
    key(e) {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      go(index + (e.key === 'ArrowRight' ? 1 : -1));
    },
  };
}
