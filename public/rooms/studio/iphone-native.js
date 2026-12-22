import { videos, poster, runtime, glyph as mediaGlyph } from './safari-library.js';
import { glyph, icon } from './iphone-art.js';

// Files is a view of the same portfolio items as Projects, Notes and Photos.
// Their app routes act as the file viewers. No device storage is accessed.
let listView = false;
const fileQueries = new Map();
const itemCount = (n) => n + (n === 1 ? ' item' : ' items');
const folded = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

function files(path, navbar, { photos, notes }) {
  const collections = {
    films: {
      name: 'Films',
      mark: mediaGlyph('movies'),
      contents: videos.map((item) => [item.title, 'projects/' + item.id, runtime(item), poster(item)]),
    },
    notes: {
      name: 'Notes',
      mark: mediaGlyph('list'),
      contents: notes.map((note, i) => [note.name, 'notes/' + i, 'Note']),
    },
    photos: {
      name: 'Photos',
      mark: glyph('gallery'),
      contents: photos.map((photo, i) => [photo.title, 'photos/' + i, 'Photo', photo.src]),
    },
  };
  const id = path.split('/')[1];
  const folder = Object.hasOwn(collections, id) ? collections[id] : null;
  function link([name, target, subtitle, src], nested = false) {
    const [app, key] = target.split('/');
    let image;
    if (app === 'files') image = `<span class="ip-file-folder">${collections[key].mark}</span>`;
    else if (!src) image = icon(app);
    else image = `<img alt="" loading="lazy" src="${src}" draggable="false">`;
    return `<button data-ip="${target}" ${nested ? 'data-nested hidden' : ''}>
      <span class="ip-file-art">${image}</span>
      <span><b>${name}</b><small>${subtitle}</small></span>
    </button>`;
  }
  const items = folder
    ? folder.contents
    : [
        ...Object.entries(collections).map(([id, dir]) => [
          dir.name,
          'files/' + id,
          itemCount(dir.contents.length),
        ]),
        ['Education', 'education', 'Timeline'],
        ['Experience', 'experience', 'Timeline'],
        ['Résumé', 'resume', 'PDF', '/rooms/studio/resume-1.svg'],
      ];
  // Keep nested items out of Browse. A root search also looks inside folders.
  const nested = folder ? [] : Object.values(collections).flatMap((dir) => dir.contents);
  const view = `<button class="ip-file-view" aria-label="${listView ? 'Show grid' : 'Show list'}">
    ${mediaGlyph(listView ? 'grid' : 'list')}</button>`;
  return (
    navbar(folder?.name || 'On My iPhone', folder ? 'files' : 'home', view) +
    `<div class="ip-scroll ip-files" data-folder="${folder ? id : 'root'}">
      <label>${glyph('search')}<input type="search" placeholder="Search" aria-label="Search files"
        enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <div class="ip-file-items" data-list="${listView}">
        ${items.map((item) => link(item)).join('')}
        ${nested.map((item) => link(item, true)).join('')}
      </div>
      <small role="status">${itemCount(items.length)}</small>
    </div>`
  );
}

function wireFiles(root, restore) {
  const scroller = root.querySelector('.ip-files');
  const items = scroller.querySelector('.ip-file-items');
  const view = root.querySelector('.ip-file-view');
  const status = scroller.querySelector('[role="status"]');
  const search = scroller.querySelector('input');
  const { folder } = scroller.dataset;
  view.onclick = () => {
    listView = !listView;
    items.dataset.list = listView;
    view.setAttribute('aria-label', listView ? 'Show grid' : 'Show list');
    view.innerHTML = mediaGlyph(listView ? 'grid' : 'list');
    scroller.scrollTop = 0;
  };
  search.oninput = () => {
    const query = folded(search.value);
    if (query) fileQueries.set(folder, search.value);
    else fileQueries.delete(folder);
    let count = 0;
    for (const item of items.children) {
      item.hidden = query ? !folded(item.textContent).includes(query) : item.hasAttribute('data-nested');
      if (!item.hidden) count++;
    }
    status.textContent = count ? itemCount(count) : 'No results';
    scroller.scrollTop = 0;
  };
  search.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing) search.blur();
  };
  // Restore the same results when returning from a file, never on a fresh launch.
  if (!restore) fileQueries.delete(folder);
  else if (fileQueries.has(folder)) {
    search.value = fileQueries.get(folder);
    search.oninput();
  }
}

const arrow = glyph('right');
const aboutIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 7v.3M10 11h2v6m-2 0h4"/></svg>';
const controlIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="7" rx="3.5"/><rect x="2" y="14" width="20" height="7" rx="3.5" fill="currentColor"/><circle cx="6" cy="6.5" r="1"/><circle cx="17.8" cy="17.5" r="2.4" stroke="none" fill="#383844"/></svg>';
function setting(symbol, title, action, value) {
  const toggle = typeof value === 'boolean';
  const attrs = toggle
    ? `role="switch" aria-checked="${value}" data-setting="${action}"`
    : `data-ip="${action}"`;
  return `<button ${attrs}><span class="ip-setting-icon">${symbol}</span>
    ${title}${toggle ? '<i aria-hidden="true"></i>' : arrow}</button>`;
}

function settings(navbar, voice) {
  return (
    navbar('Settings') +
    `<div class="ip-scroll ip-settings">
      <div class="ip-pref">
        <button data-ip="contact"><span class="ip-pref-avatar">MC</span>
          <span><b>Mohamed Charfi</b><small>My contact card</small></span>${arrow}</button>
      </div>
      <div class="ip-pref">
        ${setting(glyph('moon'), 'Dark Mode', 'theme', document.body.classList.contains('dusk'))}
        ${setting(glyph('volume'), 'Sound', 'sound', voice.enabled)}
        <label>${glyph('mute')}<input type="range" aria-label="Volume" min="0" max="100"
          value="${Math.round(100 * voice.volume)}">${glyph('volume')}</label>
      </div>
      <div class="ip-pref">
        ${setting(controlIcon, 'Control Center', 'control')}
        ${setting(glyph('lock'), 'Lock iPhone', 'lock')}
        ${setting(aboutIcon, 'About', 'settings/about')}
      </div>
    </div>`
  );
}

function about(navbar, { photos, notes }) {
  return (
    navbar('About', 'settings') +
    `<div class="ip-scroll ip-settings">
      <div class="ip-phone-info">
        <div aria-hidden="true"><span class="ip-face"></span></div>
        <h2>Mohamed’s iPhone</h2><small>Interactive portfolio</small>
      </div>
      <div class="ip-pref">
        <button data-ip="contact">Created by <small>Mohamed Charfi</small>${arrow}</button>
        <button data-ip="notes/0">About me${arrow}</button>
      </div>
      <div class="ip-pref">
        <button data-ip="files/films">Films<small>${videos.length}</small>${arrow}</button>
        <button data-ip="files/photos">Photos<small>${photos.length}</small>${arrow}</button>
        <button data-ip="files/notes">Notes<small>${notes.length}</small>${arrow}</button>
      </div>
    </div>`
  );
}

export function nativePage(path, navbar, voice, content) {
  if (path === 'settings/about') return about(navbar, content);
  return path.split('/')[0] === 'settings' ? settings(navbar, voice) : files(path, navbar, content);
}

// Hardware buttons and the on-screen controls must display the same state.
export function syncSettings(root, voice) {
  const slider = root.querySelector('.ip-settings input');
  if (!slider) return;
  root
    .querySelector('[data-setting="theme"]')
    .setAttribute('aria-checked', document.body.classList.contains('dusk'));
  root.querySelector('[data-setting="sound"]').setAttribute('aria-checked', voice.enabled);
  slider.value = Math.round(100 * voice.volume);
  slider.style.setProperty('--ip-volume', slider.value + '%');
}

export function wireNative(root, path, voice, navigate, restore = false) {
  if (path.split('/')[0] === 'files') return wireFiles(root, restore);
  const slider = root.querySelector('.ip-settings input');
  if (!slider) return;
  for (const button of root.querySelectorAll('[data-setting]')) {
    button.onclick = () => {
      navigate(button.dataset.setting);
      syncSettings(root, voice);
    };
  }
  slider.oninput = () => {
    voice.setVolume(slider.valueAsNumber / 100);
    syncSettings(root, voice);
  };
  slider.onchange = () => voice.cue('next');
  syncSettings(root, voice);
}
