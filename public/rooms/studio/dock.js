import { appIcons } from './app-icons.js';
// The icons share a continuous corner curve and a fine bevel around the rim.
const tile =
  'M32 1H68C79.8 1 86.1 2.4 91.9 8.1S99 20.2 99 32V68C99 79.8 97.6 86.1 91.9 91.9S79.8 99 68 99H32C20.2 99 13.9 97.6 8.1 91.9S1 79.8 1 68V32C1 20.2 2.4 13.9 8.1 8.1S20.2 1 32 1Z';

function gradient(id, ...colors) {
  const stops = colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`);
  return `<linearGradient id="${id}" x2="0" y2="1">${stops.join('')}</linearGradient>`;
}

// Isolate each SVG's gradients and clip path from the host document.
function icon(colors, art) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <clipPath id="mask"><path d="${tile}"/></clipPath>
      ${gradient('base', ...colors)}
      ${gradient('rim', '#fff', '#ffffff3b', '#0004')}
      <radialGradient id="glint" cx=".35" cy="-.1" r=".75">
        <stop stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <filter id="diffusion" color-interpolation-filters="sRGB" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="2.2"/>
      </filter>
    </defs>
    <g clip-path="url(#mask)" stroke-linecap="round" stroke-linejoin="round">
      <rect width="100" height="100" fill="url(#base)"/>
      <rect width="100" height="100" fill="url(#glint)"/>
      ${art}
      <path d="${tile}" fill="none" stroke="url(#rim)" stroke-width="5" opacity=".36" filter="url(#diffusion)"/>
    </g>
    <path d="${tile}" fill="none" stroke="url(#rim)" stroke-width="1.4" opacity=".65"/>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

const finder = icon(
  ['#41d8ff', '#159dff', '#0160ed'],
  `${gradient('face', '#f8fdff', '#ebf7ff', '#bedaff')}
   <path fill="none" stroke="#002871" opacity=".42" stroke-width="6" filter="url(#diffusion)" d="M54 0Q35 28 33 60H46Q43 83 50 100"/>
   <path fill="url(#face)" stroke="#fff" stroke-width="1.2" d="M55 0H100V100H50Q43 83 46 60H33Q35 28 55 0Z"/>
   <path fill="none" stroke="#092650" stroke-width="4.45" d="M26 30V40M74 30V40M16 62C32 79 65 80 84 62"/>`,
);

const notes = icon(
  ['#d7d7d7', '#fff', '#f4f4f5'],
  `${gradient('cover', '#ffe668', '#ffbe00')}
   <path fill="#fff" d="M0 30H100V50H0Z"/>
   <path stroke="#6b4400" stroke-width="4" opacity=".26" filter="url(#diffusion)" d="M0 28H100"/>
   <path fill="url(#cover)" d="M0 0H100V27H0Z"/>
   <path stroke="#d79709" d="M0 27H100"/>
   <path stroke="#a7a7a7" stroke-width="1.6" stroke-dasharray="3 4" d="M2 33H98"/>
   <path stroke="#bec0c4" stroke-width="1.7" d="M0 48H100M0 65H100M0 82H100"/>`,
);

const mail = icon(
  ['#0054f8', '#087cff', '#42caff'],
  `${gradient('paper', '#e3edff', '#fff')}
   ${gradient('fold', '#b0c7f1', '#f1f6ff')}
   <rect x="12" y="28" width="76" height="54" rx="7" fill="#003bac" opacity=".52" filter="url(#diffusion)"/>
   <rect x="12" y="23" width="76" height="54" rx="7" fill="url(#paper)"/>
   <path fill="url(#fold)" stroke="#1686ff" stroke-width="3.6" d="M13 74L40 48H60L87 74"/>
   <path fill="url(#paper)" stroke="#238dff" stroke-width="3.7" d="M12 26L45 54Q50 58 55 54L88 26"/>`,
);

// Alternating milled edges and shadows keep the gear legible at Dock size.
function repeatAround(count, path) {
  return Array.from(
    { length: count },
    (_, n) => `<path transform="rotate(${(n * 360) / count} 50 50)" d="${path}"/>`,
  ).join('');
}
const settings = icon(
  ['#f7f8fb', '#c4c6cf', '#9497a2'],
  `${gradient('steel', '#fff', '#c3c7d1', '#8e919e')}
   ${gradient('reverse', '#81838c', '#d8dce8', '#fff')}
   ${gradient('well', '#16171e', '#43444b')}
   <circle cx="50" cy="51" r="44" fill="url(#reverse)"/>
   <circle cx="50" cy="50" r="42.5" fill="url(#well)"/>
   <g fill="url(#steel)">${repeatAround(36, 'M47.6 7H52.4L51.7 15.6H48.3Z')}</g>
   <circle cx="50" cy="50" r="31.7" fill="none" stroke="#0f1119" stroke-width="11"/>
   <g fill="url(#steel)">${repeatAround(24, 'M47.8 13H52.2L53.1 22H46.9Z')}</g>
   <circle cx="50" cy="51.6" r="29.7" stroke="#0b0b10" stroke-width="4" fill="url(#well)"/>
   <g stroke="#12141c" stroke-width="1" fill="url(#steel)">
     ${repeatAround(3, 'M46 18H54L53 50H47Z')}
   </g>
   <circle cx="50" cy="50" r="27.6" fill="none" stroke="url(#steel)" stroke-width="7.2"/>
   <circle cx="50" cy="50" r="31.5" fill="none" stroke="url(#reverse)" stroke-width="1.1"/>
   <circle cx="50" cy="50" r="36.9" fill="none" stroke="url(#steel)" stroke-width="1.6"/>
   <circle cx="50" cy="50" r="15" fill="url(#well)" stroke="url(#steel)" stroke-width="5"/>
   <circle cx="50" cy="50" r="12" stroke="url(#reverse)" stroke-width="1.8" fill="none"/>`,
);

const shellIcon = icon(
  ['#52585e', '#121215'],
  `
  ${gradient('bezel', '#94989a', '#38383d', '#68686f')}
  ${gradient('screen', '#27272c', '#110f13')}
  <rect x="6" y="6" width="88" height="88" rx="20.5" fill="url(#screen)" stroke="url(#bezel)" stroke-width="2"/>
  <path d="M24 30l17 17-17 17M47 66h23" stroke="#f8fafb" stroke-linecap="square" stroke-width="6" fill="none"/>`,
);
const apps = [
  ['finder', 'Finder', finder],
  ['contact', 'Contact', mail],
  ['about', 'About me', notes],
  ['education', 'Education', appIcons.education],
  ['experience', 'Experience', appIcons.experience],
  ['projects', 'Projects', appIcons.projects],
  ['terminal', 'Terminal', shellIcon],
  ['settings', 'System Settings', settings],
  ['resume', 'Résumé.pdf', '/rooms/studio/resume-1.svg'],
];

// A reusable field of inward normals bends the backdrop around the rounded
// glass edge. feImage stretches the field along with Dock magnification.
function makeLens(container) {
  const defs = document.querySelector('svg.defs');
  if (!defs || !CSS.supports('backdrop-filter', 'url(#dock-lens)')) return;
  const map = document.createElement('canvas');
  const w = 440,
    h = 56,
    radius = 19.6,
    bevel = 9;
  map.width = w;
  map.height = h;
  const ctx = map.getContext('2d');
  const pixels = ctx.createImageData(w, h);
  let i = 0;
  function normal(distance, length) {
    return Math.max(0, Math.abs(distance) - length / 2 + radius) * Math.sign(distance);
  }
  for (let y = 0; y < h; y++) {
    const dy = normal(y + 0.5 - h / 2, h);
    for (let x = 0; x < w; x++) {
      const dx = normal(x + 0.5 - w / 2, w);
      const d = Math.hypot(dx, dy);
      const depth = Math.max(0, radius - d);
      const strength = (-124 * Math.max(0, 1 - depth / bevel) ** 2) / Math.max(1, d);
      pixels.data[i++] = 127.5 + strength * dx;
      pixels.data[i++] = 127.5 + strength * dy;
      pixels.data[i++] = 0;
      pixels.data[i++] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  defs.insertAdjacentHTML('beforeend', `
    <filter id="dock-lens" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
      <feImage href="${map.toDataURL()}" preserveAspectRatio="none" result="lens"/>
      <feDisplacementMap in="SourceGraphic" in2="lens" scale="32" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`);
  container.style.setProperty('--lens', 'url(#dock-lens)');
}

// Distances use the resting icon centers. Reading the animated button bounds
// on every pointermove would feed the growing edges back into the next frame.
function magnify(container, buttons) {
  const enabled = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  let metrics;
  function update(e) {
    if (e.pointerType !== 'mouse' || !enabled.matches || e.buttons) return;
    if (!metrics) {
      const style = getComputedStyle(container);
      const unit = parseFloat(style.fontSize);
      const pitch = parseFloat(style.getPropertyValue('--pitch')) * unit;
      const spacer = parseFloat(style.getPropertyValue('--divider')) * unit;
      const width = pitch * buttons.length + spacer;
      const available = container.parentElement.clientWidth - width - 2 * parseFloat(style.paddingLeft) - 20;
      const bounds = container.getBoundingClientRect();
      metrics = {
        first: bounds.left + (bounds.width - width + pitch) / 2,
        reach: pitch * 2.25,
        peak: Math.min(0.56, Math.max(0, available / unit / 2.3)),
        pitch,
        spacer,
      };
    }
    const { first, pitch, spacer, reach, peak } = metrics;
    const pos = (e.clientX - first + pitch / 2) / (buttons.length * pitch + spacer);
    container.style.setProperty('--light-x', Math.min(100, Math.max(0, pos * 100)).toFixed(1) + '%');
    buttons.forEach((button, i) => {
      const x = first + i * pitch + (i === buttons.length - 1 ? spacer : 0);
      const distance = Math.min(1, Math.abs(e.clientX - x) / reach);
      const growth = (peak * (1 + Math.cos(Math.PI * distance))) / 2;
      button.style.setProperty('--grow', growth.toFixed(3));
    });
  }
  function reset() {
    metrics = undefined;
    container.style.removeProperty('--light-x');
    buttons.forEach((button) => button.style.removeProperty('--grow'));
  }
  container.addEventListener('pointermove', update);
  container.addEventListener('pointerleave', reset);
  container.addEventListener('pointercancel', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  enabled.addEventListener('change', reset);
}

export function mountDock(container, onAction) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const buttons = apps.map(([action, label, src]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.app = action;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-expanded', 'false');
    if (Object.hasOwn(appIcons, action)) button.classList.add('dock-feature');
    button.innerHTML = `<span class="dock-icon">
      <span class="dock-tile"><img src="${src}" draggable="false" alt=""></span>
      <span class="dock-label" aria-hidden="true">${label}</span></span>`;
    const tile = button.querySelector('.dock-tile');
    button.addEventListener('pointerleave', () => button.classList.remove('dock-clicked'));
    button.addEventListener('click', (e) => {
      if (e.detail) button.classList.add('dock-clicked');
      if (motion.matches && button.getAttribute('aria-expanded') !== 'true') {
        tile.getAnimations().forEach((animation) => animation.cancel());
        tile.animate(
          [
            { transform: 'translateY(0)', easing: 'ease-out' },
            { transform: 'translateY(-23%)', offset: 0.32, easing: 'ease-in' },
            { transform: 'translateY(0)', offset: 0.61, easing: 'ease-out' },
            { transform: 'translateY(-5%)', offset: 0.81, easing: 'ease-in' },
            { transform: 'translateY(0)' },
          ],
          425,
        );
      }
      onAction(action);
    });
    return button;
  });
  container.replaceChildren(...buttons);
  makeLens(container);
  magnify(container, buttons);
  container.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !buttons.includes(e.target)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
      return;
    }
    const i = buttons.indexOf(e.target);
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 };
    if (!Object.hasOwn(next, e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    buttons[(next[e.key] + buttons.length) % buttons.length].focus({ preventScroll: true });
  });
  return (open) => buttons[0].setAttribute('aria-expanded', String(open));
}
