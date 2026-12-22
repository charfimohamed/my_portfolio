import { recall, store } from './visit.js';
import { films } from './films.js';
import { shelves } from '/four/content.js';
import { cover } from '../covers.js';

// Card titles in viewing order. Video URLs come from the project records.
const stories = {
  aura: 'A 3D remote for my apartment',
  bot: 'My team of personal AI agents',
  fingerprint: 'My first Android app for aid registration',
  debate: 'An AI debate partner for students',
  'journey-planner': 'Can I make a two-minute connection?',
  'road-mapping': 'How three models saw the same street',
  robot: 'Turning an arm exercise into a game',
  tchu: 'A two-player railway game in Java',
  arcade: 'How our Java game remembers a turn',
  cipher: 'How my first Java ciphers worked',
};
export const channel = 'https://www.youtube.com/@mohamedcharfi7968';
const all = Object.values(shelves).flat();
export const project = (id) => all.find((item) => item.id === id);
export const groupOf = (item) => Object.keys(shelves).find((group) => shelves[group].includes(item));
export const videos = Object.keys(stories).map(project);
const projects = [...videos, ...shelves.MAYA];
export const runtime = ({ id }) => films[id];
export const youtube = (item) => item.site[1];
export const poster = (item) => (runtime(item) ? '/rooms/studio/posters/' + item.id + '.webp' : cover(item));
const names = {
  All: ['Home', 'home'],
  Videos: ['Videos', 'movies'],
  Saved: ['Watch later', 'clock'],
  History: ['History', 'history'],
  Personal: ['Personal', 'personal'],
  EPFL: ['EPFL', 'cap'],
  Internship: ['Internship', 'case'],
  MAYA: ['MAYA', 'building'],
  GitHub: ['GitHub', 'code'],
};

const paths = {
  back: 'M15.5 4 7.5 12l8 8',
  forward: 'm8.5 4 8 8-8 8',
  home: 'M2 11 12 2.5 22 11M5 9v11a1 1 0 0 0 1 1h4v-7h4v7h4a1 1 0 0 0 1-1V9',
  tabs: 'M8 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2M5 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  share:
    'M8 9H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2M12 15V2M7.5 6.5 12 2l4.5 4.5',
  new: 'M12 3v18M3 12h18',
  close: 'm6 6 12 12M18 6 6 18',
  video: 'M6 4Q6 2 8 3l13 8q1.6 1 0 2L8 21q-2 1-2-1Z',
  external: 'M5 19 19 5M5 5h14v14',
  check: 'M4 12l5.5 5.5L20 6',
  history: 'M3.6 9a9 9 0 1 1 .5 7.3M3 4v6h6M12 7v5l3 2',
  clock: 'M21.4 12a9.4 9.4 0 1 1-18.8 0 9.4 9.4 0 0 1 18.8 0ZM12 6.8V12l3.7 2.2',
  movies: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM6 3h12M10 11l5 3-5 3Z',
  cap: 'M2 9 12 4l10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7',
  personal: 'M16 7.2a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20c0-8.2 16-8.2 16 0Z',
  code: 'm7.5 6-6 6 6 6m9-12 6 6-6 6M14 3l-4 18',
  case: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V4q0-1 1-1h6q1 0 1 1v3M2 11q10 5 20 0M12 13v2',
  building: 'M2 21h20M4 21V4a1 1 0 0 1 1-1h9v18M14 9h6v12M8 7h2m-2 4h2m-2 4h2',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  list: 'M3 5h.5M3 12h.5M3 19h.5M8 5h13M8 12h13M8 19h13',
  theater: 'M2 5h20v14H2z',
  compact: 'M2 5h13v14H2zM18 5h4v4h-4zM18 12h4M18 16h4',
};
export const glyph = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="${name === 'video' ? 'currentColor' : 'none'}" d="${paths[name]}"/></svg>`;
export const tool = (name, label, symbol = name) =>
  `<button data-sf="${name}" aria-label="${label}" title="${label}">${glyph(symbol)}</button>`;
const link = (label, url) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}${glyph('external')}</a>`;
export const image = (item) => `<img draggable="false" alt="" src="${poster(item)}">`;
const avatar = '<span class="sf-avatar"><img src="/images/room/charfi.png" alt="" draggable="false"></span>';

// Save only known videos and their elapsed seconds. The iPhone and Mac
// share the same in-memory library, even when local storage is unavailable.
const librarySettings = recall('projects') || {};
let progress = recall('playback');
if (!progress) {
  // Retain playheads from visits that started before cross-session resume.
  try {
    progress = JSON.parse(sessionStorage.getItem('charfi.projects.v1'));
  } catch {}
}
const known = (ids) => (Array.isArray(ids) ? ids.filter((id) => videos.includes(project(id))) : []);
export const prefs = {
  saved: known(librarySettings.saved),
  list: librarySettings.list === true,
  history: known(progress?.history),
  position: {},
};
for (const id of prefs.history) {
  const seconds = progress.position?.[id];
  if (Number.isSafeInteger(seconds) && seconds >= 3) prefs.position[id] = seconds;
}
export function persist() {
  const { saved, list } = prefs;
  store('projects', { saved, list });
  window.dispatchEvent(new Event('studio-library'));
}
export function saveProgress() {
  const { history, position } = prefs;
  store('playback', { history, position });
  window.dispatchEvent(new Event('studio-library'));
}
export function remember(item) {
  prefs.history = [item.id, ...prefs.history.filter((id) => id !== item.id)].slice(0, videos.length);
  saveProgress();
}
export function saveLabel(item) {
  const saved = prefs.saved.includes(item.id);
  return `${glyph(saved ? 'check' : 'clock')}<span>${saved ? 'Saved' : 'Watch later'}</span>`;
}
function thumbnail(item) {
  const time = runtime(item);
  const seconds = time?.split(':').reduce((a, b) => a * 60 + Number(b), 0);
  const progress = Math.min(100, ((Number(prefs.position[item.id]) || 0) * 100) / seconds);
  return `<span class="sf-cover">${image(item)}
    ${time ? `<span class="sf-badge">${time}</span><span class="sf-hover-play">${glyph('video')}</span>` : ''}
    ${progress > 0 ? `<span class="sf-resume" style="width:${progress}%"></span>` : ''}</span>`;
}
function card(item) {
  const time = runtime(item);
  const saved = prefs.saved.includes(item.id);
  const description = stories[item.id];
  return `<div class="sf-tile">
    <button class="sf-card" data-project="${item.id}" aria-label="${item.title}">
      ${thumbnail(item)}
      <span class="sf-meta"><strong>${item.title}${description ? ' · ' + description : ''}</strong><small>${item.company}</small></span>
    </button>
    ${time ? `<button class="sf-quick" data-save="${item.id}" aria-pressed="${saved}" title="${saved ? 'Remove from Watch later' : 'Watch later'}" aria-label="${saved ? 'Remove from Watch later' : 'Watch later'}">${glyph(saved ? 'check' : 'clock')}</button>` : ''}
  </div>`;
}
function banner() {
  return `<div class="sf-banner">
    <a href="${channel}" target="_blank" rel="noopener noreferrer" title="Mohamed Charfi on YouTube">${avatar}
      <span><strong>Mohamed Charfi</strong><small>${videos.length} videos &nbsp;·&nbsp; ${shelves.MAYA.length} projects at MAYA</small></span>
    </a>
  </div>`;
}
function sidebar(active) {
  return `<nav class="sf-side" aria-label="Project library">
    <div class="sf-brand"><span>${glyph('video')}</span>Projects</div>
    ${Object.entries(names)
      .map(
        ([id, [label, icon]]) => `
      ${id === 'Personal' ? '<div class="sf-divider">Collections</div>' : ''}
      <button data-filter="${id}" aria-pressed="${active === id}">${glyph(icon)}${label}</button>
    `,
      )
      .join('')}
    </nav>`;
}
export function library(page) {
  const query = page.query.trim().toLowerCase();
  const source =
    page.filter === 'History'
      ? prefs.history.map(project).filter(Boolean)
      : page.filter === 'Saved'
        ? prefs.saved.map(project).filter(Boolean)
        : page.filter === 'Videos'
          ? videos
          : page.filter === 'GitHub'
            ? projects.filter((i) => i.link?.[0] === 'GitHub')
            : shelves[page.filter] || projects;
  const items = source.filter((item) =>
    [
      item.title,
      stories[item.id],
      item.company,
      item.note,
      groupOf(item),
      item.link?.[0],
      runtime(item) ? 'video' : '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(query),
  );
  const heading = query ? 'Search results' : page.filter === 'All' ? 'All projects' : names[page.filter][0];
  const empty = query
    ? 'No matching projects'
    : page.filter === 'History'
      ? 'No videos watched yet'
      : 'Your watch list is empty';
  return `<div class="sf-library">${sidebar(page.filter)}
    <div class="sf-feed">
      ${!query && page.filter === 'All' ? banner() : ''}
      <div class="sf-section">
        <h3 aria-live="polite">${heading} <span>${items.length}</span></h3>
        <div class="sf-layout">
        ${tool('grid', 'Grid view')}${tool('list', 'List view')}
        </div>
      </div>
      ${
        items.length
          ? `<div class="sf-grid">${items.map(card).join('')}</div>`
          : `<div class="sf-empty">${glyph(query ? 'search' : names[page.filter][1])}<strong>${empty}</strong>
           <button data-sf="clear">${query ? 'Clear search' : 'Browse projects'}</button></div>`
      }
    </div>
  </div>`;
}

export function recommendations(item) {
  const pool = runtime(item) ? videos : shelves.MAYA;
  const i = pool.indexOf(item);
  return pool.slice(i + 1).concat(pool.slice(0, i));
}
export function detail(item) {
  const time = runtime(item);
  const more = recommendations(item);
  const related = more
    .map(
      (other) => `<button class="sf-suggestion" data-project="${other.id}" aria-label="${other.title}">
    ${thumbnail(other)}<span class="sf-meta"><strong>${other.title}</strong><small>${other.company}</small></span>
  </button>`,
    )
    .join('');
  const links = [item.link && link(...item.link), time && link('YouTube', youtube(item))]
    .filter(Boolean)
    .join('');
  return `<div class="sf-detail">
    <div class="sf-article">
      <div class="sf-stage">
        <div class="sf-art${time ? '' : ' sf-illustration'}">${image(item)}
          ${time ? `<button class="sf-play" aria-label="Play ${item.title}" data-play="${item.id}">${glyph('video')}</button>` : ''}
        </div>
        <div class="sf-player" hidden></div>
      </div>
      <div class="sf-info">
        <div class="sf-title-row"><h2>${item.title}</h2>${time ? tool('done', 'Close player', 'close') : ''}</div>
        <div class="sf-byline">
          <div class="sf-author">${avatar}<div><strong>Mohamed Charfi</strong><small>${item.company}</small></div></div>
          ${
            time
              ? `<div class="sf-options">
            <button data-save="${item.id}" aria-label="${prefs.saved.includes(item.id) ? 'Remove from Watch later' : 'Watch later'}" aria-pressed="${prefs.saved.includes(item.id)}">${saveLabel(item)}</button>
            <button data-sf="copy" title="Copy link" aria-label="Copy link">${glyph('share')}<span>Share</span></button>
            ${tool('theater', 'Theater mode (T)')}
          </div>`
              : ''
          }
        </div>
        <div class="sf-note"><p>${item.note}</p>${links ? `<div class="sf-links">${links}</div>` : ''}</div>
      </div>
    </div>
    <aside class="sf-related" aria-label="Related projects"><h3>${time ? 'Up next' : 'More at MAYA'}</h3>${related}</aside>
  </div>`;
}
