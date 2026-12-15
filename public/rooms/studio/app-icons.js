// Match the continuous corners of the other Dock tiles.
const tile =
  'M32 1H68C79.8 1 86.1 2.4 91.9 8.1S99 20.2 99 32V68C99 79.8 97.6 86.1 91.9 91.9S79.8 99 68 99H32C20.2 99 13.9 97.6 8.1 91.9S1 79.8 1 68V32C1 20.2 2.4 13.9 8.1 8.1S20.2 1 32 1Z';

function gradient(id, colors, horizontal = false) {
  const stops = colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`);
  return `<linearGradient id="${id}" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}">${stops.join('')}</linearGradient>`;
}

function icon(colors, shadow, defs, art) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <path id="tile" d="${tile}"/>
      ${gradient('base', colors)}
      ${gradient('rim', ['#ffffffcc', '#ffffff30', '#1702383d'])}
      <radialGradient id="light" cx=".34" cy=".05" r=".74">
        <stop stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <filter id="lift" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB">
        <feDropShadow dx="0" dy="4" stdDeviation="3.6" flood-color="${shadow}" flood-opacity=".52"/>
        <feDropShadow dx="0" dy="1" stdDeviation=".8" flood-color="${shadow}" flood-opacity=".6"/>
      </filter>
      ${defs}
    </defs>
    <use href="#tile" fill="url(#base)"/>
    <use href="#tile" fill="url(#light)" stroke="url(#rim)" stroke-width="1.4"/>
    <g filter="url(#lift)" stroke-linecap="round" stroke-linejoin="round">${art}</g>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/>\s+</g, '><'));
}

const education = icon(
  ['#52ccff', '#1182ff', '#0146d2'],
  '#001c80',
  `${gradient('crown', ['#94b7f4', '#eef8ff', '#fff', '#eaf2ff', '#accbff', '#6a91d5'], true)}
   ${gradient('board', ['#fff', '#fffef9', '#e1efff'])}
   ${gradient('edge', ['#cddfff', '#a7c5fc', '#eef8ff', '#93b4eb', '#678bd6'], true)}
   ${gradient('gold', ['#ec7904', '#fff5a5', '#ffcc27', '#ff9a00', '#d86808'], true)}
   ${gradient('button', ['#fffccf', '#ffd933', '#ea8700'])}
   <filter id="shade"><feGaussianBlur stdDeviation="1.6"/></filter>
   <path id="cap" d="M25 42H73V64C73 70 58 74 51 78Q49 79 47 78C40 74 25 70 25 64Z"/>
   <clipPath id="capSurface"><use href="#cap"/></clipPath>
   <path id="boardTop" d="M10 37L46 20Q49 18.7 52 20L88 37Q91.5 38.7 88 40.4L52 57.4Q49 58.8 46 57.4L10 40.4Q6.5 38.7 10 37Z"/>
   <path id="cord" d="M49 38L76.3 45Q80 46 80 50V62"/>`,
  `<use href="#cap" fill="#6688cd" y="1.2"/>
   <use href="#cap" fill="url(#crown)" stroke="#d8efff" stroke-width=".6"/>
   <g clip-path="url(#capSurface)">
     <use href="#boardTop" y="7" fill="#183a92" opacity=".45" filter="url(#shade)"/>
   </g>
   <path d="M8.25 38.7H89.75V42Q89.75 43.2 88 44L52 61Q49 62.4 46 61L10 44Q8.25 43.2 8.25 42Z" fill="url(#edge)"/>
   <use href="#boardTop" fill="url(#board)" stroke="#fff" stroke-width="1.1"/>
   <g fill="none">
     <use href="#cord" y="1.4" stroke="#764518" stroke-width="3.9" opacity=".27"/>
     <use href="#cord" stroke="#dc7100" stroke-width="3.4"/>
     <use href="#cord" y="-.4" stroke="#ffbf00" stroke-width="2.6"/>
     <use href="#cord" x=".3" y="-.9" stroke="#fff395" stroke-width=".9"/>
   </g>
   <ellipse cx="49" cy="38.8" rx="5.5" ry="3.4" fill="#a7621d" opacity=".35"/>
   <ellipse cx="49" cy="37.5" rx="5" ry="3.3" fill="url(#button)" stroke="#dd8b0d" stroke-width=".55"/>
   <path d="M78.4 63H81.6Q84.3 66.8 85 77Q80 80.5 75 77Q75.7 66.8 78.4 63Z" fill="url(#gold)"/>
   <path d="M78.3 67L76.6 77M79.5 67L79 78M81 67L82 77.6M82 67L84 77" stroke="#b35300" opacity=".32" stroke-width=".48"/>
   <circle cx="80" cy="61" r="4" fill="url(#button)" stroke="#e17b00" stroke-width=".8"/>
   <rect x="76.9" y="64" width="6.2" height="2.3" rx="1.1" fill="url(#gold)" stroke="#ba6104" stroke-width=".5"/>`,
);

const experience = icon(
  ['#ffe379', '#ffb435', '#ff7310'],
  '#852600',
  `${gradient('body', ['#632109', '#9d3914', '#bd5425', '#8e300d'])}
   ${gradient('flap', ['#ffb863', '#e6813d', '#c45725', '#ad4016'])}
   ${gradient('brass', ['#fff4b2', '#ffd566', '#d18226', '#ffe99d', '#d48a38'])}
   ${gradient('handle', ['#bc5323', '#85290d', '#5a1905'])}
   <pattern id="grain" width="3" height="3" patternUnits="userSpaceOnUse">
     <path stroke="#642005" stroke-width=".55" d="M.4.5L1 .2M2 2.4L2.5 2"/>
     <path stroke="#ffdcaa" stroke-width=".5" d="M.6 1L1.2.7M2.1 2.9L2.5 2.6"/>
   </pattern>
   <path id="grip" d="M36 32V25Q36 19 42 19H58Q64 19 64 25V32"/>
   <path id="lid" d="M13 39Q13 30.5 22 30.5H78Q87 30.5 87 39V49Q87 53 83 54.2Q50 64.8 17 54.2Q13 53 13 49Z"/>`,
  `<g fill="none">
     <use href="#grip" stroke="#641c03" stroke-width="7.3"/>
     <use href="#grip" stroke="url(#handle)" stroke-width="5.7"/>
     <use href="#grip" y="-2.2" stroke="#ffc07b" stroke-width=".8" opacity=".65"/>
   </g>
   <g fill="url(#brass)" stroke="#9b4607" stroke-width=".8">
     <rect x="30.8" y="26.5" width="10.4" height="8" rx="2"/>
     <rect x="58.8" y="26.5" width="10.4" height="8" rx="2"/>
   </g>
   <rect x="13.5" y="32" width="73" height="49.5" rx="9" fill="#611c08"/>
   <rect x="14.8" y="32" width="70.4" height="47.3" rx="7" fill="url(#body)" stroke="#cf652b" stroke-width=".8"/>
   <path d="M18 50V72Q18 76.3 22 76.3H78Q82 76.3 82 72V50" fill="none" stroke="#ffa96d" stroke-width=".73" stroke-dasharray="1.4 1.65" opacity=".65"/>
   <use href="#lid" y="4" fill="#511603" opacity=".42"/>
   <use href="#lid" y="2.2" fill="#671c03"/>
   <use href="#lid" fill="url(#flap)" stroke="#a34011" stroke-width=".9"/>
   <use href="#lid" fill="url(#grain)" opacity=".24"/>
   <path d="M14 39Q14 31.5 22 31.5H78Q86 31.5 86 39" fill="none" stroke="#ffd7a1" stroke-width="1.3"/>
   <path d="M16.1 39V49Q16.1 51 18 51.6Q50 61.6 82 51.6Q83.9 51 83.9 49V39" fill="none" stroke="#ffbb7b" stroke-width=".85" stroke-dasharray="1.4 1.65"/>
   <rect x="41.5" y="49" width="17" height="19.8" rx="4.3" fill="#571600" opacity=".65"/>
   <rect x="42" y="48.3" width="16" height="18.5" rx="3.8" fill="url(#brass)" stroke="#792b01" stroke-width=".9"/>
   <rect x="44" y="50.4" width="12" height="9.5" rx="2" fill="#9c500c"/>
   <rect x="44.8" y="50.1" width="10.4" height="8" rx="1.6" fill="url(#brass)"/>
   <path stroke="#804007" stroke-width="2" d="M48.5 62.8H51.5"/>`,
);

const projects = icon(
  ['#bd99ff', '#884dff', '#4921d2'],
  '#21006c',
  `${gradient('shell', ['#fff', '#e1e2ff', '#9893ce'])}
   ${gradient('panel', ['#2c2163', '#22194f', '#141237'])}
   ${gradient('code', ['#fff', '#f5f7ff', '#cfd5ff'])}
   <path id="brackets" d="M37.5 46L26.5 55L37.5 64M62.5 46L73.5 55L62.5 64M54.5 41L45.5 69"/>`,
  `<rect x="12" y="21.5" width="76" height="60" rx="10" fill="#7671ba"/>
   <rect x="12" y="19" width="76" height="60" rx="10" fill="url(#shell)" stroke="#fff" stroke-width=".8"/>
   <path d="M15 33H85V69Q85 76 78 76H22Q15 76 15 69Z" fill="url(#panel)" stroke="#170b4e" stroke-width=".9"/>
   <path d="M15 33H73L38 76H22Q15 76 15 69Z" fill="#b8afff" opacity=".09"/>
   <path d="M16 34H84" stroke="#a699ff" opacity=".38"/>
   <g stroke-width=".6">
     <circle cx="22" cy="26.3" r="3.4" fill="#ff6057" stroke="#e0332f"/>
     <circle cx="32" cy="26.3" r="3.4" fill="#ffbf2f" stroke="#ed9d00"/>
     <circle cx="42" cy="26.3" r="3.4" fill="#29d550" stroke="#0eae3d"/>
   </g>
   <g fill="none" stroke-width="5.6">
     <use href="#brackets" y="2.4" stroke="#0d002e"/>
     <use href="#brackets" y="1.1" stroke="#9291e6"/>
     <use href="#brackets" stroke="url(#code)"/>
   </g>`,
);

export const appIcons = { education, experience, projects };
