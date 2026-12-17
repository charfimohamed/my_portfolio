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
  defs.insertAdjacentHTML(
    'beforeend',
    `
    <filter id="dock-lens" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
      <feImage href="${map.toDataURL()}" preserveAspectRatio="none" result="lens"/>
      <feDisplacementMap in="SourceGraphic" in2="lens" scale="32" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`,
  );
  container.style.setProperty('--lens', 'url(#dock-lens)');
}

// Keep the resting slots fixed. Each spring adds width at its own centre
// and moves the neighbours out evenly. Only transforms change during motion.
function magnify(container, buttons, plate) {
  const enabled = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  const shine = plate.firstElementChild;
  const slots = buttons.map((button) => ({ button, size: 0, goal: 0, speed: 0 }));
  let metrics, frame, last;
  let pointer = false;

  function measure() {
    const unit = parseFloat(getComputedStyle(container).fontSize);
    const { left, width } = container.getBoundingClientRect();
    const pitch = buttons[0].offsetWidth;
    const margin = container.parentElement.clientWidth - width - 18;
    return {
      width,
      unit,
      pitch,
      left,
      centres: buttons.map((button) => button.offsetLeft + button.offsetWidth / 2),
      limit: Math.min(0.68, Math.max(0, margin / (2.5 * unit))),
    };
  }

  function draw(now) {
    const dt = Math.max(0.001, Math.min(0.08, (now - last) / 1000));
    last = now;
    frame = 0;
    let width = 0;
    for (const slot of slots) {
      // Exact solution for a critically damped spring. A slightly slower
      // release lets the wave settle even on variable-refresh displays.
      const frequency = slot.goal ? 44 : 33;
      const decay = Math.exp(-frequency * dt);
      const delta = slot.size - slot.goal;
      const slope = slot.speed + frequency * delta;
      slot.size = slot.goal + (delta + slope * dt) * decay;
      slot.speed = (slot.speed - frequency * slope * dt) * decay;
      if (Math.abs(slot.size - slot.goal) < 0.0008 && Math.abs(slot.speed) < 0.03) {
        slot.size = slot.goal;
        slot.speed = 0;
      } else if (!frame) frame = requestAnimationFrame(draw);
      width += slot.size;
    }
    let x = -width / 2;
    for (const { button, size } of slots) {
      const distance = x + size / 2;
      button.style.transform = width ? 'translateX(' + distance.toFixed(4) + 'em)' : '';
      button.style.setProperty('--grow', size ? size.toFixed(4) : '');
      x += size;
    }
    plate.style.transform = width ? 'scaleX(' + (1 + (width * metrics.unit) / metrics.width) + ')' : '';
    if (!frame && !width) metrics = null;
  }
  function aim(x) {
    if (!metrics) return;
    const { centres, pitch, limit, width } = metrics;
    // Smooth cosine footprint gives the two neighbouring icons a softer lift.
    slots.forEach((slot, i) => {
      const distance = x == null ? 1 : Math.min(1, Math.abs(centres[i] - x) / (2.35 * pitch));
      slot.goal = (limit * (1 + Math.cos(Math.PI * distance))) / 2;
    });
    const offset = x == null ? width * 0.27 : Math.max(0, Math.min(width, x));
    shine.style.transform = 'translateX(' + Math.round(offset) + 'px)';
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = false;
    metrics = null;
    shine.style.transform = plate.style.transform = '';
    for (const slot of slots) {
      slot.size = slot.goal = slot.speed = 0;
      slot.button.style.transform = '';
      slot.button.style.removeProperty('--grow');
    }
  }
  function move(e) {
    container.removeAttribute('data-keyboard');
    if (e.pointerType !== 'mouse' || !enabled.matches || e.buttons) return;
    pointer = true;
    metrics ||= measure();
    aim(e.clientX - metrics.left);
  }
  container.addEventListener('pointermove', move);
  container.addEventListener('pointerleave', () => {
    pointer = false;
    aim(null);
  });
  container.addEventListener('focusin', (e) => {
    if (!e.target.matches('button:focus-visible')) return;
    container.toggleAttribute('data-keyboard', true);
    if (!enabled.matches) return;
    pointer = false;
    metrics ||= measure();
    aim(metrics.centres[buttons.indexOf(e.target)]);
  });
  container.addEventListener('focusout', () => {
    container.removeAttribute('data-keyboard');
    if (!pointer) aim(null);
  });
  container.addEventListener('pointercancel', reset);
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  enabled.addEventListener('change', reset);
  const pause = new MutationObserver(() => {
    if (container.closest('[inert]')) reset();
  });
  for (const node of [container, container.parentElement])
    pause.observe(node, { attributeFilter: ['inert'] });
}

// App launches from Finder, the desktop and Spotlight get the same feedback.
// Bringing an existing app to the front leaves the Dock at rest.
function animateLaunches(container) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const live = container.parentElement;
  const updates = new MutationObserver((records) => {
    if (!motion.matches || !live.classList.contains('mc-live')) return;
    for (const { target, oldValue } of records) {
      if (oldValue !== null || !target.hasAttribute('data-running')) continue;
      const tile = target.querySelector('.dock-tile');
      tile.animate(
        [
          { transform: 'translateY(0)', easing: 'cubic-bezier(.21,.68,.36,1)' },
          { transform: 'translateY(-36%)', offset: 0.34, easing: 'ease-in' },
          { transform: 'translateY(0)', offset: 0.64, easing: 'ease-out' },
          { transform: 'translateY(-6%)', offset: 0.81, easing: 'ease-in' },
          { transform: 'translateY(0)' },
        ],
        490,
      );
    }
  });
  updates.observe(container, { subtree: true, attributeFilter: ['data-running'], attributeOldValue: true });
}

export function mountDock(container, onAction) {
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
    button.addEventListener('pointerleave', () => button.classList.remove('dock-clicked'));
    button.addEventListener('contextmenu', () => button.classList.add('dock-clicked'));
    button.addEventListener('click', (e) => {
      if (e.detail) button.classList.add('dock-clicked');
      onAction(action);
    });
    return button;
  });
  const plate = document.createElement('span');
  plate.className = 'dock-glass';
  plate.setAttribute('aria-hidden', 'true');
  plate.append(document.createElement('span'));
  container.replaceChildren(plate, ...buttons);
  makeLens(plate);
  magnify(container, buttons, plate);
  animateLaunches(container);
  let selected = buttons[0];
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.key !== 'F3' || !e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    if (container.closest('[inert]') || !container.parentElement.classList.contains('mc-live')) return;
    e.preventDefault();
    selected.focus({ preventScroll: true, focusVisible: true });
  });
  container.addEventListener('focusin', (e) => {
    if (buttons.includes(e.target)) selected = e.target;
  });
  container.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !buttons.includes(e.target)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      // Keep the browser's button activation but reserve Space for the Dock.
      e.stopPropagation();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const tile = e.target.querySelector('.dock-tile').getBoundingClientRect();
      e.target.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: tile.left + tile.width / 2,
          clientY: tile.top,
        }),
      );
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
