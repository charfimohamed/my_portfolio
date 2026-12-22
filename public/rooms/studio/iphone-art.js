// Artwork shared across Messages, the Home Screen and lock notifications.
// The academic and work apps keep the same marks as the Mac Dock.
import { appIcons } from './app-icons.js';

const paths = {
  back: 'M15 4 7 12l8 8',
  right: 'm9 4 8 8-8 8',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  x: 'm6 6 12 12M6 18 18 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  external: 'M5 19 19 5H7m12 0v12',
  play: 'M6 4Q6 2 8 3l13 8q1.6 1 0 2L8 21q-2 1-2-1Z',
  gallery: 'M3 7h18v14H3zM6 4h12M3 18l6-6 4 4 3-3 5 5',
  moon: 'M20.5 14A9 9 0 0 1 10 3.5 9.1 9.1 0 1 0 20.5 14Z',
  sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 1 1 0-10Zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  mac: 'M3 3h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 21h6m-3-5v5',
  mail: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2Zm-2 2 10 7L22 7',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  share: 'M7 9H4v12h16V9h-3M12 15V2M7 7l5-5 5 5',
  copy: 'M8 8h12v13H8ZM4 16V3h11',
  clock: 'M2 12a10 10 0 1 1 20 0 10 10 0 0 1-20 0ZM12 6v6l4 3',
  lock: 'M6 10h12q1 0 1 1v9q0 1-1 1H6q-1 0-1-1v-9q0-1 1-1zM8 10V7a4 4 0 1 1 8 0v3H8z',
  volume: 'M2 9h4l6-5v16l-6-5H2z M15 8q3 4 0 8m3-11q6 7 0 14',
  mute: 'M2 9h4l6-5v16l-6-5H2zM16 9l6 6m-6 0 6-6',
  check: 'M4 13l5 5L20 6',
  down: 'm5 9 7 7 7-7',
};
export const glyph = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';

export const signal = `<svg class="ip-signal" viewBox="0 0 76 16" aria-hidden="true">
  <g fill="currentColor" stroke="none">
    <rect y="9" width="3.6" height="5" rx="1"/><rect x="5" y="7" width="3.6" height="7" rx="1"/>
    <rect x="10" y="4" width="3.6" height="10" rx="1"/><rect x="15" y="1" width="3.6" height="13" rx="1"/>
    <path d="M24 5Q33 -3 42 5L40 7Q33 1 26 7ZM27 8Q33 3 39 8L37 10Q33 7 29 10ZM30 11.5Q33 8.7 36 11.5L33 14.5Z"/>
    <rect x="49.6" y="3.6" rx="1.5" width="19.8" height="8.8"/>
    <path d="M73.3 5.5q3 2.5 0 5z" opacity=".6"/>
  </g>
  <rect x="47.5" y="1.5" width="24" height="13" rx="4" stroke-width="1" opacity=".55"/>
</svg>`;

// Each tile is an isolated SVG image, so repeated icons can share a cached
// drawing without any gradient or mask IDs leaking into the document.
function gradient(name, ...colors) {
  const stops = colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`);
  return `<linearGradient id="${name}" x2="0" y2="1">${stops.join('')}</linearGradient>`;
}
function tile(colors, drawing, defs = '') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      ${gradient('base', ...colors)}
      <radialGradient id="glint" cx=".24" cy="0" r=".85">
        <stop stop-color="white" stop-opacity=".17"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </radialGradient>
      ${defs}
    </defs>
    <rect width="100" height="100" fill="url(#base)"/>
    <rect width="100" height="100" fill="url(#glint)"/>
    <g stroke-linecap="round" stroke-linejoin="round">${drawing}</g>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/>\s+</g, '><'));
}
const paper = ['#fff', '#fafbfe', '#e4e7ed'];
const graphite = ['#39393d', '#17171b', '#08080a'];
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

function calendar(now) {
  const day = now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  return tile(
    paper,
    `<g font-family="system-ui,sans-serif" text-anchor="middle">
    <text x="50" y="26" font-weight="600" font-size="18" fill="#ef3132">${day}</text>
    <text x="49" y="83" font-size="67" letter-spacing="-2" font-weight="300" fill="#121318">${now.getDate()}</text>
  </g>`,
  );
}

function clock(now) {
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const hand = (period, length, thickness, paint, end = 0) => {
    const degrees = ((seconds % period) * 360) / period;
    const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? ''
      : `<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${period}s" repeatCount="indefinite"/>`;
    return `<g transform="rotate(${degrees})"><path d="M0 ${end}V-${length}" stroke="${paint}" stroke-width="${thickness}">${motion}</path></g>`;
  };
  return tile(
    graphite,
    `<circle cx="50" cy="50" r="44" fill="#fff"/>
    <g transform="translate(50 50)" font-family="system-ui,sans-serif" text-anchor="middle" fill="#101014" font-size="11.5" font-weight="550">
      ${repeat(12, (i) => `<text transform="rotate(${i * 30}) translate(0 -34) rotate(${-i * 30})" y="4">${i || 12}</text>`)}
      ${hand(43200, 22, 3.7, '#14141a')}${hand(3600, 31, 3.1, '#14141a')}
      <circle r="3.6"/>${hand(60, 42, 1.5, '#ff8b00', 9)}<circle r="2.1" fill="#ff8b00"/>
    </g>`,
  );
}

function settings() {
  return tile(
    ['#d4d7dd', '#a9acb1', '#84868d'],
    `<g transform="translate(50 50)">
      <circle r="42" stroke="#edeff3" stroke-width="1.9" fill="#232429"/>
      <g fill="none" stroke-linecap="butt">
        <circle r="36.5" pathLength="40" stroke="url(#metal)" stroke-width="8" stroke-dasharray=".35 .65"/>
        <circle r="32" stroke="#595b60" stroke-width="3"/>
        <circle r="27.5" pathLength="28" stroke="url(#metal)" stroke-width="9" stroke-dasharray=".51 .49"/>
        <circle r="21" stroke="url(#metal)" stroke-width="6"/>
      </g>
      <path d="M0 0V20M0 0l17-10M0 0l-17-10" stroke="#b1b3b8" stroke-width="4.2"/>
      <circle r="8" stroke="url(#metal)" stroke-width="4.8" fill="#24252a"/>
    </g>`,
    gradient('metal', '#f2f4f7', '#bfc2ca', '#9da0a7'),
  );
}

const art = {
  clock,
  calendar,
  photos: () => {
    const petals = ['#ff9300', '#ffd209', '#71cf2b', '#00c39c', '#1096ff', '#6659fe', '#ea2c9d', '#ff4530'];
    return tile(
      paper,
      `<g style="isolation:isolate">
      ${petals.map((c, i) => `<rect transform="rotate(${45 * i} 50 50)" x="38.5" y="7" width="23" height="39.5" rx="11.5" fill="${c}" opacity=".89" style="mix-blend-mode:multiply"/>`).join('')}
    </g>`,
    );
  },
  messages: () =>
    tile(
      ['#65f673', '#15d640', '#07b72d'],
      `<path fill="url(#bubble)" stroke="#ffffffee" d="M50 15C71 15 87 29 87 47S71 79 50 79Q44 79 39 77.5Q29 85 19 85Q26 79 27 72C18 66 13 57 13 47C13 29 30 15 50 15Z"/>`,
      gradient('bubble', '#fff', '#fff', '#eaffed'),
    ),
  contact: () =>
    tile(
      ['#eeeef0', '#d8dadd', '#bfc1c6'],
      `<rect x="84" width="16" height="100" fill="#278df3"/>
     <rect x="84" y="34" width="16" height="66" fill="#ff9d00"/>
     <rect x="84" y="66" width="16" height="34" fill="#39c974"/>
     <path fill="#ffffffc9" d="M82 0h2v100h-2z"/>
     <g transform="translate(43 50)">
       <circle r="34.7" fill="#fff9"/><circle r="33" fill="url(#person)"/>
       <circle cy="-9" r="12.2" fill="url(#card)"/>
       <path d="M-23 20C-21 0 21 0 23 20Q0 41 -23 20Z" fill="url(#card)"/>
     </g>`,
      gradient('person', '#9699a0', '#6a6c74') + gradient('card', '#f1f2f5', '#cdd0d5'),
    ),
  notes: () =>
    tile(
      paper,
      `<path fill="url(#header)" d="M0 0h100v31H0Z"/>
     <path d="M0 32h100M0 54h100M0 76h100" stroke="#c4c4c8" stroke-width="1.65"/>
     <path d="M0 38h100" stroke="#afafb2" stroke-width="1.45" stroke-dasharray="3 2"/>`,
      gradient('header', '#ffe245', '#ffbc00'),
    ),
  resume: () =>
    tile(
      ['#49d1ff', '#008dfe', '#005ce0'],
      `<path fill="url(#card)" stroke="#fff" d="M30 12h28q2 0 4 2l12 12q2 2 2 4v51q0 7-7 7H30q-7 0-7-7V19q0-7 7-7Z"/>
     <path fill="#aad7fc" d="M59 12v12q0 5 5 5h12Z"/>
     <path d="M34 36h13M34 48h30M34 58h30M34 68h21" stroke="#2485e4" stroke-width="4.6"/>`,
      gradient('card', '#fff', '#eff9ff'),
    ),
  bot: () =>
    tile(
      ['#352657', '#09092a'],
      `<g fill="none" stroke-width="5" transform="translate(50 50)">
      ${['#f39cff', '#a49aff', '#74fff5'].map((c, i) => `<ellipse rx="35" ry="16" transform="rotate(${60 * i})" stroke="${c}"/>`).join('')}
    </g>`,
    ),
  files: () =>
    tile(
      paper,
      `<path fill="url(#folder)" d="M11 30q0-8 8-8h17q3 0 6 3l3 3q2 2 5 2h31q8 0 8 8v32q0 8-8 8H19q-8 0-8-8Z"/>
     <rect x="15" y="34" width="70" height="38" rx="4" fill="#fff"/>
     <rect x="11" y="37" width="78" height="41" rx="7" fill="url(#cover)" stroke="#a3e2ff"/>`,
      gradient('folder', '#139afa', '#0056b7') + gradient('cover', '#62d6ff', '#119dff', '#007bf6'),
    ),
  mail: () =>
    tile(
      ['#0a63f7', '#008dfb', '#52ccff'],
      `<rect x="11" y="22" width="78" height="56" rx="9" fill="url(#sheet)" stroke="#ffffffdb"/>
     <path d="M13 75l25-25m24 0 25 25M12 26l33 27q5 4 10 0l33-27" stroke="#148efa" stroke-width="3.4" fill="none"/>`,
      gradient('sheet', '#fff', '#fff', '#eaf8ff'),
    ),
  settings,
  maps: () =>
    tile(
      ['#e6e7e3', '#f2f2f0'],
      `<path fill="#59ce73" d="M0 0h32v48L0 66Z"/>
     <path fill="#ffd744" d="M69 0h31v36L75 54Z"/>
     <path fill="#55c6ff" d="M100 42 27 100h73Z"/>
     <path d="M-5 68 105 2M-5 13l110 76M33-2v104" fill="none" stroke="white" stroke-width="8"/>
     <path d="M-5 95 106 11" stroke="#fff" stroke-width="18"/>
     <path d="M-5 95 106 11" stroke="#516790" stroke-width="11"/>
     <circle cx="41" cy="58" r="29" stroke="white" stroke-width="4" fill="url(#location)"/>
     <path d="M41 39 55 73 41 66 27 73Z" stroke="white" stroke-width="2" fill="white"/>`,
      gradient('location', '#24b1ff', '#0062ed'),
    ),
  shortcuts: () =>
    tile(
      ['#232f60', '#131d3e', '#08102c'],
      `<g transform="translate(50 50)">
      <path fill="url(#lower)" d="M-36 10l31-18q5-3 10 0l31 18q6 4 0 8L5 36q-5 3-10 0l-31-18q-6-4 0-8Z"/>
      <path fill="url(#upper)" transform="translate(0 -28)" d="M-36 10l31-18q5-3 10 0l31 18q6 4 0 8L5 36q-5 3-10 0l-31-18q-6-4 0-8Z" opacity=".94"/>
    </g>`,
      gradient('lower', '#1873fd', '#12cff9', '#18eebf') + gradient('upper', '#ff3538', '#ff37ae', '#594bff'),
    ),
  calculator: () =>
    tile(
      graphite,
      `<rect x="12" y="12" width="35.5" height="76" rx="17.75" fill="url(#left)" stroke="#ffffff3d"/>
     <rect x="52.5" y="12" width="35.5" height="76" rx="17.75" fill="url(#right)" stroke="#ffffff4a"/>
     <path d="M21 32h17m-8.5-8.5v17M21 68h17m26-42 12 12m-12 0 12-12M62 64h16m-16 8h16" fill="none" stroke="#fff" stroke-width="4.4"/>`,
      gradient('left', '#85858a', '#3a3a3c') + gradient('right', '#ffb622', '#ff8105'),
    ),
  camera: () =>
    tile(
      ['#e3e4e8', '#b8b9bf', '#92949a'],
      `<path d="M18 27h12q3 0 5-4l2-4q1-2 5-2h16q4 0 5 2l2 4q2 4 5 4h12q8 0 8 8v39q0 8-8 8H18q-8 0-8-8V35q0-8 8-8Z" fill="url(#body)"/>
     <circle cx="79" cy="37" r="4.5" fill="#ffbe28"/>
     <g transform="translate(50 54)">
       <circle r="23.5" fill="#151518" stroke="#a9aaaf" stroke-width="4"/>
       <circle r="17.3" fill="url(#glass)" stroke="#363740" stroke-width="1.5"/>
       <circle r="9" fill="#0a1020"/><ellipse cx="-3" cy="-6" rx="6" ry="2.7" fill="#93c6ff" opacity=".42"/>
     </g>`,
      gradient('body', '#333439', '#111114') + gradient('glass', '#5a6294', '#131727', '#384360'),
    ),
};

const icons = new Map(Object.entries(appIcons));
export function icon(name) {
  let src = icons.get(name);
  if (name === 'clock' || name === 'calendar') src = art[name](new Date());
  else if (!src) {
    src = art[name]();
    icons.set(name, src);
  }
  return `<span class="ip-icon"><img draggable="false" alt="" src="${src}"></span>`;
}
