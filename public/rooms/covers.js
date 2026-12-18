// All plates share a 640 × 110 composition. Extra bleed above and below
// keeps the artwork in frame on narrower cards using object-fit: cover.
const cache = new Map();
const paper = '#f6e8c8',
  ink = '#172532',
  rust = '#e36738',
  amber = '#f5b867';
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const rect = (x, y, w, h, fill, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, width = 1) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
const group = (transform, content, opacity = 1) =>
  `<g transform="${transform}" opacity="${opacity}">${content}</g>`;
const turn = (a, x, y, content) => group(`rotate(${a} ${x} ${y})`, content);
const paint = (name) => 'url(#' + name + ')';
const round = (id, colors, attrs = '') => `<radialGradient id="${id}" ${attrs}>${stops(colors)}</radialGradient>`;
const blend = (id, colors, vertical = false) =>
  `<linearGradient id="${id}" ${vertical ? 'x2="0" y2="1"' : ''}>${stops(colors)}</linearGradient>`;
const stops = (colors) =>
  colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('');
const stripe = (id, color, degrees) =>
  `<pattern id="${id}" patternUnits="userSpaceOnUse" width="2.25" height="2.25" patternTransform="rotate(${degrees})">${rect(0, 0, 2.25, 0.54, color)}</pattern>`;
const metal = paint('metal'),
  gold = paint('gold'),
  shade = paint('shade');
const hatch = paint('hatch');
const grid = (x, y, cols, rows, w, h, color) =>
  line(
    repeat(cols + 1, (i) => `M${x + i * w} ${y}v${h * rows}`) +
      repeat(rows + 1, (i) => `M${x} ${y + i * h}h${w * cols}`),
    color,
    0.65,
  );
const spokes = (x, y, count, art) => repeat(count, (i) => turn((i * 360) / count, x, y, art));
const rows = (x, y, n, width, color) => repeat(n, (i) => rect(x, y + i * 4, width - ((i * 17) % 30), 1.35, color));

function lamp() {
  const dome = 'M427 54C426 22 451 1 484 1S542 22 541 54Q540 65 484 65T427 54Z';
  return (
    `<defs>
    ${blend('glass', ['#cc340d', '#fc6114', '#ff9b1c', '#ffdf78'], true)}
    ${round('pool', ['#ffe58d', '#e58627', '#933819', '#57241b'])}
    ${round('halo', ['#ffe593', '#fbaa41', '#c3501a', '#903419', '#57241b'])}
  </defs>` +
    oval(481, 60, 161, 155, paint('halo')) +
    shape('M299 84L640 73V148H210Z', '#57241b') +
    oval(482, 92, 143, 15, paint('pool')) +
    line('M505 92q40 8 72 1t82 8', '#30160f', 1.9) +
    oval(486, 93, 32, 4, '#5d2e18') +
    shape(
      'M459 92Q460 88 470 86C480 83 479 61 465 55H503C489 61 488 83 498 86Q508 88 509 92Q484 98 459 92Z',
      gold,
    ) +
    oval(484, 91, 24, 2.7, '#ffbd47') +
    line('M460 92Q484 97 508 92M476 74h16m-16 2h16', '#723312', 1.3) +
    shape(dome, paint('glass')) +
    repeat(29, (i) => {
      const a = Math.sin((i - 14) * 0.106);
      return line(`M${484 + a * 56} 54Q${484 + a * 56} 11 484 1`, i % 2 ? '#f3630b' : '#ffe895', 0.68);
    }) +
    line('M428 50C430 21 454 3 484 2S537 22 540 51', '#ffc458', 1.5) +
    line('M438 34Q440 25 453 16M446 29l4-6', '#ffeba8', 3) +
    oval(484, 56, 57, 8.5, '#a53c10') +
    oval(484, 55, 56, 7.2, '#ffe77d') +
    oval(484, 56, 51, 5, '#fffad1') +
    repeat(3, (i) =>
      turn(
        -2,
        385,
        83,
        rect(320 + i * 5, 77 - i * 8, 85 - i * 4, 9, ['#203732', '#b7391d', '#754022'][i], 2) +
          rect(328 + i * 5, 78 - i * 8, 72 - i * 4, 6, '#edb963', 1),
      ),
    ) +
    repeat(8, (i) =>
      turn(
        (i - 3) * 22,
        595,
        59,
        shape('M595 59Q567 27 590 -8Q605 14 595 59Z', ['#392e1d', '#263128', '#4f4928'][i % 3]) +
          line('M595 59L590 -4', '#96713a', 0.8),
      ),
    ) +
    shape('M567 49h56l-7 30q-19 7-42 0Z', '#3a2319') +
    rect(566, 47, 58, 6, '#703d20', 2)
  );
}

function assistant() {
  return (
    group('', grid(236, -36, 24, 11, 18, 18, '#a0c6c5'), 0.23) +
    repeat(25, (i) =>
      line(
        `M120 ${54 + i * 0.5}C267 ${-22 + i * 5} 313 ${149 - i * 2} 379 ${59 - i}
      S538 ${10 + i * 5} 660 ${6 + i * 3.9}`,
        i % 5 ? '#7cbbc1' : '#ffca81',
        0.65,
      ),
    ) +
    oval(488, 106, 65, 5, '#123346') +
    group(
      'translate(486 54) rotate(-7)',
      rect(-63, -14, 125, 34, gold, 12) +
        rect(-53, -40, 106, 88, '#20313f', 32) +
        rect(-53, -43, 106, 87, metal, 32) +
        rect(-49, -42, 97, 80, '#e8e1cc', 30) +
        rect(-44, -31, 88, 59, '#506572', 24) +
        rect(-41, -29, 82, 56, ink, 21) +
        line('M-34 -14Q-30 -26 -16 -26H19', '#688e9c', 2) +
        repeat(
          2,
          (i) => rect(-21 + 32 * i, -13, 10, 22, '#ff9947', 5) + rect(-19 + 32 * i, -10, 4, 11, '#ffe19c', 2),
        ) +
        repeat(7, (i) => dot(i * 4 - 12, 35, 1.2, ink)) +
        rect(-2, -54, 4, 12, metal) +
        dot(0, -54, 5, rust),
    )
  );
}

function mountains() {
  return (
    dot(514, 15, 34, '#ff8742') +
    shape('M220 61L301 18L355 38L423 9L453 37L478 19L537 36L585 11L650 50V128H220Z', '#94a8a1') +
    shape('M200 66L324 17L371 43L395 36L442 -5L499 48L524 31L568 42L631 2L668 59V85H200Z', '#506976') +
    shape(
      'M409 25L442 -5L477 28L451 14L445 21L439 7L420 29L425 16ZM590 29L631 2L643 14L627 10L617 23L616 15Z',
      paper,
    ) +
    shape('M0 31L301 9L361 45L471 73H509L587 47L651 36V152H0Z', '#193f47') +
    shape('M194 83L434 68H513L640 77V148H0Z', '#5d9997') +
    repeat(38, (i) => rect(358 + ((i * 103) % 284), 69 + ((i * 13) % 54), 8 + (i % 21), 0.7, '#b9d0b4')) +
    shape('M462 85H500L492 89H468Z', ink) +
    shape('M483 52V84H463ZM485 60L496 83H485Z', paper)
  );
}

function pong() {
  return (
    group('skewX(-26)', grid(268, 3, 14, 5, 30, 21, '#78b0a6') + rect(494, -31, 4, 180, paper)) +
    turn(
      -33,
      464,
      55,
      rect(457, 29, 16, 112, gold, 5) +
        oval(464, 46, 42, 48, ink) +
        oval(464, 41, 42, 48, rust) +
        oval(464, 41, 40, 46, hatch) +
        rect(458, 90, 12, 51, '#eab36a', 4),
    ) +
    line('M541 11Q563 21 582 61', '#dde3c9', 1.5) +
    dot(537, 13, 15, paint('ball')) +
    group(
      'translate(373 76)',
      oval(0, 20, 39, 9, ink) +
        rect(-34, 0, 68, 14, metal) +
        oval(0, 14, 34, 11, metal) +
        oval(0, 0, 34, 12, paper) +
        oval(0, 0, 25, 9, ink) +
        oval(0, 0, 16, 6, amber),
    )
  );
}

function train() {
  return (
    mountains() +
    shape('M182 99L650 69V155H182Z', '#23373a') +
    turn(
      -4,
      459,
      70,
      line('M224 84H670', paper, 2) +
        line('M214 82H670', ink, 4) +
        repeat(3, (i) =>
          group(
            `translate(${347 + i * 84} 49)`,
            rect(0, 0, 82, 31, rust, 4) +
              rect(0, 2, 82, 6, paper) +
              rect(0, 9, 82, 13, ink) +
              repeat(5, (j) => rect(4 + j * 16, 10, 11, 10, '#62858b')) +
              rect(62, 6, 12, 24, '#792e23') +
              dot(12, 31, 4, ink) +
              dot(68, 31, 4, ink),
          ),
        ) +
        repeat(6, (i) => rect(300 + i * 60, 21, 1, 62, ink)) +
        line('M240 22H680', ink, 1.5),
    )
  );
}

function arcade() {
  return (
    group('', grid(200, -37, 28, 15, 16, 14, '#725da0'), 0.5) +
    repeat(2, (i) =>
      group(
        `translate(478 56) scale(${i ? -1 : 1} 1)`,
        line('M-20 -65V-40H-70V-18H-125V15H-63V43H-10V66M-140 -67V-39H-98V-66M-149 57V39H-98V76', '#8b9ee2', 5) +
          repeat(10, (j) => rect(-150 + j * 10, -3, 5, 5, amber)) +
          rect(-96, -6, 11, 11, paper),
      ),
    ) +
    shape('M456 65Q468 32 499 21Q512 12 523 31Q505 36 499 27L492 66H485L493 28Q470 39 462 65Z', '#c4db78') +
    repeat(2, (i) =>
      group(
        `translate(${456 + i * 34} ${70 - i * 8})`,
        shape('M-8 -16H8V-12H15V-5H19V9H12V15H-10V10H-16V-7H-8Z', '#e0493c') + rect(-9, -8, 8, 6, '#ffc98f'),
      ),
    )
  );
}

function debate() {
  return (
    turn(
      -9,
      437,
      48,
      rect(338, 3, 158, 77, '#923b25', 19) +
        shape('M357 67L352 104L408 71Z', rust) +
        rect(340, 0, 156, 76, rust, 19) +
        rows(358, 22, 7, 107, '#fac290'),
    ) +
    turn(
      8,
      521,
      59,
      shape('M537 75L580 101L571 68Z', '#dec08f') +
        rect(458, 18, 137, 66, '#c69b62', 18) +
        rect(458, 15, 137, 66, paper, 18) +
        repeat(3, (i) => dot(495 + i * 31, 48, 8, ['#24454f', rust, '#24454f'][i])),
    )
  );
}

function fingerprint() {
  return (
    group('', grid(208, -35, 27, 11, 16, 16, '#58989b'), 0.55) +
    group(
      'translate(481 55) rotate(21)',
      repeat(23, (i) => {
        const r = 3 + i * 3.7;
        return line(
          `M${-r} ${22 + i * 1.9}V0a${r} ${r * 1.11} 0 1 1 ${r * 2} 0q0 38 -17 ${49 + i * 1.4}`,
          i % 5 === 0 ? amber : paper,
          1.55,
        );
      }),
    ) +
    line('M377 30V9H398M377 80V101H398M590 30V9H569M590 80V101H569', amber, 3) +
    line('M370 58H605', rust, 2.5)
  );
}

function cipher() {
  return (
    group('', grid(240, -55, 22, 11, 20, 21, '#735142'), 0.55) +
    group(
      'translate(481 59)',
      dot(0, 0, 117, ink) +
        dot(0, 0, 112, gold) +
        dot(0, 0, 107, '#313031') +
        spokes(0, 0, 72, rect(-1, -105, 2, 12, paper)) +
        dot(0, 0, 91, gold) +
        spokes(0, 0, 36, rect(-0.6, -89, 1.2, 18, ink) + dot(6, -80, 2, ink)) +
        dot(0, 0, 70, ink) +
        dot(0, 0, 67, metal) +
        spokes(0, 0, 18, rect(-6, -63, 12, 14, '#623d2e', 3) + dot(0, -57, 3, amber)) +
        dot(0, 0, 43, ink) +
        dot(0, 0, 39, gold) +
        dot(0, 0, 22, '#6b3923') +
        dot(0, -4, 7, ink) +
        shape('M-3 0L-7 13H7L3 0Z', ink),
    )
  );
}

const plates = {
  aura: ['#251718', '#57241b', lamp],
  bot: ['#0b192c', '#1b5e79', assistant],
  robot: ['#0d283b', '#267c82', pong],
  tchu: ['#172830', '#d7c495', train],
  arcade: ['#201633', '#3c306b', arcade],
  debate: ['#172537', '#467683', debate],
  fingerprint: ['#0d2932', '#1f616a', fingerprint],
  cipher: ['#291d18', '#925e33', cipher],
};

export function cover({ id }) {
  if (!Object.hasOwn(plates, id)) return '/images/editions/' + id + '.svg';
  if (cache.has(id)) return cache.get(id);
  const [dark, light, draw] = plates[id];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="180" viewBox="0 -35 640 180">
    <defs>
      ${round('bg', [light, dark], 'cx=".75" cy=".4" r=".78"')}
      ${round('ball', ['#ffefd0', '#efddb7', '#ae9678'], 'cx=".33" cy=".26" r=".72"')}
      ${blend('metal', ['#656b67', '#e3e1cf', '#a49e8b', '#545d5c', '#99a5a1'])}
      ${blend('gold', ['#783d1c', '#c58133', '#fff1ae', '#d99744', '#64341b', '#edbd72'])}
      ${blend('shade', ['#151218', '#4a3530'])}
      ${stripe('hatch', '#28160766', 38)}${stripe('screen', '#faebc9', -37)}
      <linearGradient id="veil"><stop stop-color="${dark}"/><stop offset=".29" stop-color="${dark}" stop-opacity=".86"/><stop offset=".64" stop-color="${dark}" stop-opacity="0"/></linearGradient>
    </defs>
    ${rect(0, -35, 640, 180, paint('bg'))}
    ${draw()}
    ${rect(0, -35, 640, 180, paint('veil'))}
    <g opacity=".36">${rect(0, -35, 640, 180, hatch)}</g>
    <g opacity=".105">${rect(0, -35, 640, 180, paint('screen'))}</g>
  </svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  cache.set(id, url);
  return url;
}
