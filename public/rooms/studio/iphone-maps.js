import { journey } from '/four/content.js';
import { glyph } from './iphone-art.js';

const places = [
  { name: 'Lausanne', institution: 'EPFL', lat: 46.52, lon: 6.566, route: 'education/1' },
  { name: 'Geneva', institution: 'MAYA', lat: 46.205, lon: 6.144, route: 'experience/1' },
  { name: 'DTU', institution: 'DTU · Lyngby', lat: 55.786, lon: 12.524, route: 'education/2' },
  { name: 'Tunis', institution: 'ST2i', lat: 36.806, lon: 10.182, route: 'experience/6' },
];
const symbols = {
  education: '<path d="m2 9 10-5 10 5-10 5Z M6 11v6q6 4 12 0v-6m4-2v7"/>',
  experience:
    '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5q0-1 1-1h4q1 0 1 1v2M3 12h18m-12 0v2m6-2v2"/>',
  places:
    '<path d="M19.4 10c0 5-7.4 12-7.4 12S4.6 15 4.6 10a7.4 7.4 0 1 1 14.8 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  fit: '<path d="M3 9V4q0-1 1-1h5m6 0h5q1 0 1 1v5m0 6v5q0 1-1 1h-5m-6 0H4q-1 0-1-1v-5"/><circle cx="12" cy="12" r="2"/>',
};
const mark = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${symbols[name]}</svg>`;
let selected = -1;

export function mapPage(navbar) {
  return (
    navbar('Maps', 'home', `<button data-fit aria-label="Show all places">${mark('fit')}</button>`) +
    `<div class="ip-scroll ip-map">
      <div class="ip-map-view">
        <div class="ip-map-plane" aria-hidden="true"></div>
        ${places
          .map(
            ({ name }, i) => `<button class="ip-map-pin" data-place="${i}" aria-label="${name}">
          <span>${name}</span></button>`,
          )
          .join('')}
        <small class="ip-map-credit">NASA Earth Observatory</small>
      </div>
      <div class="ip-map-sheet">
        <div aria-live="polite" class="ip-map-info"></div>
        <div class="ip-map-picks">
          ${places.map(({ name }, i) => `<button data-place="${i}">${name}</button>`).join('')}
        </div>
      </div>
    </div>`
  );
}

function details(place) {
  if (!place)
    return `<div>${mark('places')}<span><b>My places</b><small>4 places · 3 countries</small></span></div>`;
  const [app, index] = place.route.split('/');
  const chapters = app === 'education' ? journey.Education : journey.Experience;
  const item = chapters[index - 1];
  const title = app === 'education' ? item.title : item.company.split(' · ')[0];
  return `<button data-ip="${place.route}">${mark(app)}
    <span><b>${place.institution}</b><small>${title} · ${item.when}</small></span>${glyph('right')}</button>`;
}

export function wireMap(root) {
  const map = root.querySelector('.ip-map');
  const plane = map.querySelector('.ip-map-plane');
  const fit = root.querySelector('[data-fit]');
  const choices = map.querySelectorAll('[data-place]');
  // Use the same equirectangular NASA Blue Marble atlas as flight.js.
  // The detailed European inset spans 40 by 24 degrees from 12°W, 63°N.
  function select(index) {
    selected = index;
    const place = places[index];
    const { lat, lon } = place || { lat: 46.5, lon: 9.3 };
    const zoom = !place ? 0.8 : lat < 39 ? 1.025 : 2;
    const x = (lon + 12) / 40;
    const y = (63 - lat) / 24;
    plane.style.transform = `translate(${-100 * x * zoom}%,${-100 * y * zoom}%) scale(${zoom})`;
    choices.forEach((button) => {
      const i = +button.dataset.place;
      button.setAttribute('aria-pressed', i === index);
      if (!button.classList.contains('ip-map-pin')) return;
      const dx = ((places[i].lon - lon) / 40) * 116 * zoom;
      const dy = ((lat - places[i].lat) / 24) * 100 * zoom;
      button.style.translate = `${dx}cqh ${dy}cqh`;
      button.inert = Math.abs(dy) > 38;
    });
    map.querySelector('.ip-map-info').innerHTML = details(place);
    fit.hidden = !place;
  }
  for (const button of choices) button.onclick = () => select(+button.dataset.place);
  fit.onclick = () => select(-1);
  select(selected);
}
