// A shared 100-point grid keeps all three drawings aligned at Dock size.
const tile =
  'M32 1H68C79.8 1 86.1 2.4 91.9 8.1S99 20.2 99 32V68C99 79.8 97.6 86.1 91.9 91.9S79.8 99 68 99H32C20.2 99 13.9 97.6 8.1 91.9S1 79.8 1 68V32C1 20.2 2.4 13.9 8.1 8.1S20.2 1 32 1Z';

function gradient(id, colors, horizontal = false) {
  const stops = colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`);
  return `<linearGradient id="${id}" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">${stops.join('')}</linearGradient>`;
}
function icon(colors, shadow, defs, art) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      ${gradient('base', colors)}
      ${gradient('rim', ['#ffffffbf', '#ffffff40', '#00000020'])}
      <radialGradient id="light" cx=".28" cy="0" r=".78">
        <stop stop-color="#fff" stop-opacity=".26"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <filter id="lift" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB">
        <feDropShadow dy="2" dx="0" stdDeviation="2.3" flood-color="${shadow}" flood-opacity=".4"/>
      </filter>
      ${defs}
    </defs>
    <path d="${tile}" fill="url(#base)"/>
    <path d="${tile}" fill="url(#light)" stroke="url(#rim)" stroke-width="1.5"/>
    <g stroke-linejoin="round" stroke-linecap="round">${art}</g>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/>\s+</g, '><'));
}

const education = icon(
  ['#ffad27', '#ff7408', '#ff4608'],
  '#b33700',
  `${gradient('leaf', ['#fff', '#fffdf5', '#fffaf0', '#ffe2b9'], true)}
   <g id="page">
     <path d="M12 30Q12 27 15 26Q35 20 49 30V80C39 73 28 73 15 76Q12 77 12 74Z" fill="#ffcf96"/>
     <path d="M14 27Q14 24 17 23Q36 18 48.5 27V77Q35 68 17 72Q14 73 14 70Z" fill="#fff1d8"/>
     <path d="M17 24Q17 21 20 20Q37 15 48.4 25V74Q37 65 20 69Q17 70 17 67Z" fill="url(#leaf)" stroke="#fff" stroke-width=".9"/>
   </g>`,
  `<g filter="url(#lift)" transform="translate(0 1)">
    <use href="#page"/>
    <use href="#page" transform="translate(100) scale(-1 1)"/>
   </g>`,
);

const experience = icon(
  ['#a692ff', '#7552f6', '#5330d7'],
  '#270092',
  `${gradient('card', ['#fff', '#f9f8ff', '#ddd9ff'])}
   ${gradient('mark', ['#9075ff', '#623cee'])}
   <mask id="slot"><rect width="100" height="100" fill="white"/><rect x="37" y="29" width="26" height="6" rx="3" fill="black"/></mask>`,
  `<g filter="url(#lift)">
    <rect x="12" y="22" width="76" height="58" rx="11" fill="url(#card)" mask="url(#slot)"/>
    <path d="M43 14Q43 10 47 10H53Q57 10 57 14V31H43Z" fill="#fff" fill-opacity=".7" stroke="#fff" stroke-opacity=".8"/>
    <g fill="url(#mark)">
      <circle cx="34" cy="49" r="8.3"/>
      <path d="M20 68Q21 59 34 59Q47 59 48 68Q48 70 45 70H23Q20 70 20 68Z"/>
    </g>
    <path d="M56 50H77M56 61H71" stroke="#805def" stroke-width="5"/>
   </g>`,
);

const ticks = Array.from(
  { length: 60 },
  (_, i) =>
    `<path transform="rotate(${i * 6} 50 50)" d="M50 11v${i % 5 ? 3 : 6.7}" stroke-width="${i % 5 ? 1 : 1.7}"/>`,
).join('');
const projects = icon(
  ['#fff', '#f7f8fc', '#d9e0f1'],
  '#103877',
  `${gradient('sea', ['#37dafa', '#009afa', '#0067fd', '#0058dd'])}
   ${gradient('needle', ['#ff733b', '#ff3632', '#ea1817'], true)}`,
  `<circle cx="50" cy="50" r="44.5" fill="#b0ceee" stroke="#fff" stroke-width="1.5"/>
   <circle cx="50" cy="50" r="43" fill="url(#sea)"/>
   <g stroke="#fff" opacity=".96">${ticks}</g>
   <g transform="rotate(43 50 50)" filter="url(#lift)">
     <path d="M50 7L59 50H41Z" fill="url(#needle)"/>
     <path d="M50 93L41 50H59Z" fill="white"/>
     <path d="M50 7L59 50L50 93Z" fill="#391842" opacity=".18"/>
   </g>`,
);

export const appIcons = { education, experience, projects };
