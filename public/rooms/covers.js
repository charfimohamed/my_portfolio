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

function editor() {
  return (
    group('rotate(-11 475 50)', grid(95, -75, 22, 15, 31, 16, '#668e76'), 0.43) +
    turn(8, 458, 45, rect(354, -18, 238, 184, '#bbaa80') + rect(362, -11, 223, 165, paper)) +
    turn(
      -10,
      467,
      51,
      rect(345, -23, 230, 165, shade, 5) +
        rect(340, -25, 230, 165, '#e9dfc2', 5) +
        rect(350, -6, 211, 17, '#306e5e') +
        rect(350, 11, 14, 120, '#9bab8c') +
        rect(365, 12, 196, 120, '#f9efcd') +
        grid(365, 11, 5, 8, 39, 15, '#899f8f') +
        rect(404, 26, 117, 45, '#b5d5a8') +
        grid(404, 26, 3, 3, 39, 15, '#71a389') +
        repeat(35, (i) =>
          rect(371 + (i % 5) * 39, 17 + Math.floor(i / 5) * 15, 10 + ((i * 23) % 18), 2.4, '#65766a', 0.6),
        ) +
        line('M404 26H521V71H404Z', '#126440', 2.6) +
        rect(517, 67, 8, 8, '#176642'),
    ) +
    group(
      'translate(513 52) rotate(-25)',
      shape('M0 0L-18 41L-6 36V55H7V36L19 41Z', ink) + shape('M0 7L-13 36L-3 32V52H4V32L14 36Z', '#fff6d7'),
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

function portfolio() {
  return (
    group('', grid(223, -50, 21, 12, 21, 18, '#739a9b'), 0.39) +
    repeat(18, (i) =>
      line(`M240 ${82 + i * 2}C361 ${116 - i * 3} 458 ${-12 + i} 534 42T673 ${27 + i * 3}`, '#f5cf88', 0.55),
    ) +
    shape('M465 71H504L508 97H461Z', metal) +
    rect(444, 95, 79, 6, metal, 3) +
    rect(397, 6, 173, 78, ink, 6) +
    rect(395, 4, 173, 78, paper, 6) +
    rect(402, 11, 159, 60, ink, 2) +
    group('translate(402 18) scale(.248 .4)', mountains()) +
    rect(402, 11, 159, 7, '#b3b4a5', 1) +
    repeat(3, (i) => dot(407 + i * 5, 14.5, 1.5, ['#af4021', amber, '#3d6155'][i])) +
    dot(481, 76, 2, ink) +
    dot(557, 76, 1.5, rust) +
    shape('M391 98H438L445 105H382Z', paper) +
    oval(550, 101, 13, 4, paper)
  );
}

function films() {
  return turn(
    -12,
    490,
    55,
    rect(205, -13, 555, 136, '#1b1d22') +
      repeat(40, (i) => rect(218 + i * 12, -8, 7, 9, '#c78352', 1) + rect(218 + i * 12, 109, 7, 9, '#dda879', 1)) +
      repeat(3, (i) =>
        group(
          `translate(${226 + i * 166} 7)`,
          rect(0, 0, 158, 96, ['#428483', '#c94e2a', '#a2804d'][i], 2) +
            dot(85, 41, 31, '#ffcf80') +
            shape('M0 37L44 65L70 54L95 71L126 45L158 57V96H0Z', '#8a4334') +
            shape('M0 57L36 63L61 79L100 75L158 47V96H0Z', '#2b3240') +
            rect(0, 79, 158, 17, '#b36542') +
            repeat(9, (j) => rect(62 + ((j * 9) % 31), 80 + j * 1.8, 14 - j, 0.9, '#ffd682')) +
            rect(0, 0, 158, 96, hatch),
        ),
      ),
  );
}

function reel() {
  return (
    turn(
      16,
      470,
      57,
      rect(302, 55, 410, 44, ink) +
        repeat(36, (i) => rect(305 + i * 10, 58, 6, 4, paper) + rect(305 + i * 10, 92, 6, 4, paper)) +
        repeat(9, (i) => rect(304 + i * 45, 65, 41, 24, '#c27841')),
    ) +
    dot(489, 59, 86, ink) +
    dot(485, 55, 83, gold) +
    dot(485, 55, 76, '#513b30') +
    dot(485, 55, 72, metal) +
    spokes(485, 55, 6, dot(485, 7, 20, '#795933') + dot(485, 8, 18, '#302a26') + dot(485, 10, 15, ink)) +
    dot(485, 55, 20, gold) +
    dot(485, 55, 10, ink) +
    rect(481, 51, 8, 8, shade)
  );
}

function football() {
  return (
    turn(
      -13,
      480,
      65,
      repeat(8, (i) => rect(278 + i * 54, -84, 27, 280, '#577c4d')) +
        line('M315 60H685M513 -60V200M568 -41V28H632V-41M568 172V92H632V172', paper, 1.2) +
        `<circle cx="513" cy="60" r="47" stroke="${paper}" fill="none"/>` +
        repeat(7, (i) => dot(344 + i * 41, 31 + ((i * 47) % 75), 5.5, i % 2 ? rust : paper)),
    ) +
    oval(491, 101, 59, 6, '#273c28') +
    dot(479, 54, 48, paint('ball')) +
    turn(
      15,
      479,
      54,
      shape('M479 34L498 48L491 70H467L460 48Z', ink) +
        spokes(
          479,
          54,
          5,
          shape('M479 6L495 11L490 22H468L463 11Z', ink) + line('M479 34V21M490 22L509 32', ink, 2),
        ),
    )
  );
}

function pets() {
  return (
    group(
      'translate(362 9)',
      shape('M5 32L0 3L31 20H63L91 0L88 35L98 68L69 116H20L0 62Z', '#ce7335') +
        shape('M47 20H63L91 0L88 35L98 68L69 116H47Z', '#eaa75c') +
        shape('M8 14L21 25L11 30ZM81 14L68 25L79 30Z', '#803723') +
        shape('M16 62L46 39L77 62L59 91L44 99L25 86Z', paper) +
        shape('M40 59H54L47 67Z', ink) +
        repeat(2, (i) => oval(25 + i * 43, 46, 8, 5, '#ffce68') + oval(25 + i * 43, 46, 2, 5, ink)) +
        line('M47 67V71L39 75M47 71L55 75M26 65L-8 61M25 70H-11M70 65L102 61M70 70H104', ink, 1.25),
    ) +
    group(
      'translate(478 4)',
      shape('M30 99L19 56L26 16L52 2L85 12L108 52L91 113Z', paper) +
        shape('M26 16L15 21L-3 69L18 83L44 27L49 4ZM85 12L113 22L134 71L114 77L94 44Z', '#553d31') +
        shape('M40 18L62 33L54 57L26 50Z', '#b96732') +
        dot(46, 43, 5, ink) +
        dot(81, 43, 5, ink) +
        oval(65, 73, 29, 21, '#efcf96') +
        shape('M52 63Q65 58 78 63L74 73L65 77L56 73Z', ink) +
        shape('M58 83Q66 113 75 83Z', rust) +
        line('M65 76V80Q72 88 81 80M65 80Q58 88 50 80', ink, 2),
    )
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

function record() {
  return (
    turn(
      -11,
      413,
      60,
      rect(321, -53, 201, 216, '#f2c47d') +
        repeat(18, (i) =>
          rect(334 + i * 10, 33 - ((i * 37) % 40), 6, 49 + ((i * 29) % 69), i % 3 ? rust : '#693332'),
        ),
    ) +
    dot(484, 50, 98, '#171820') +
    repeat(
      26,
      (i) => `<circle cx="484" cy="50" r="${35 + i * 2.35}" stroke="#4c4850" fill="none" stroke-width=".65"/>`,
    ) +
    shape('M484 50L382 8L402 -11ZM484 50L586 92L566 111Z', '#ffffff16') +
    dot(484, 50, 34, rust) +
    dot(484, 50, 22, amber) +
    dot(484, 50, 7, ink) +
    dot(484, 50, 2, paper) +
    line('M612 -8L582 56L552 68', ink, 11) +
    line('M611 -9L581 54L551 66', metal, 7) +
    turn(-25, 552, 66, rect(532, 58, 32, 15, gold, 2) + rect(535, 58, 6, 15, rust))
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

function ships() {
  return (
    group('', grid(150, -42, 26, 11, 21, 20, '#5b8492'), 0.55) +
    repeat(10, (i) => line(`M188 ${89 + i * 4}q42 -10 78 0t78 0t78 0t78 0t78 0t78 0`, '#8aafad', 0.7)) +
    shape('M360 62L441 68L582 56L562 81H391Z', paper) +
    shape('M368 69L575 67L561 83H390Z', '#bc5032') +
    shape('M400 62V48H432V31H463V44H509V54H538V62Z', '#bacaad') +
    rect(447, 8, 3, 33, paper) +
    line('M386 59L449 9L531 57M468 58L503 26L547 57', paper, 0.8) +
    rect(493, 26, 18, 19, rust) +
    rect(493, 26, 18, 5, ink) +
    repeat(14, (i) => dot(409 + i * 8, 56, 1.8, ink)) +
    repeat(4, (i) => dot(518 + i * 15, 18 - i * 4, 8 + i, '#ffecd535'))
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

function books() {
  return (
    mountains() +
    group(
      'translate(484 79) rotate(-6)',
      shape('M-125 -30L0 -4L116 -32L128 10L0 38L-128 11Z', rust) +
        shape('M-119 -32L0 -14L114 -35L118 6L0 32L-116 7Z', '#c5a372') +
        repeat(10, (i) => line(`M-116 ${5 - i * 2}L0 ${30 - i * 2}L118 ${4 - i * 2}`, '#845a36', 0.8)) +
        shape('M-119 -37Q-38 -43 0 -15Q39 -44 114 -38L117 -10Q54 -15 0 13Q-34 -17 -116 -10Z', paper) +
        repeat(6, (i) =>
          line(
            `M-105 ${-32 + i * 3}Q-41 ${-35 + i * 3} -10 ${-17 + i * 3}M10 ${-17 + i * 3}Q53 ${-35 + i * 3} 104 ${-32 + i * 3}`,
            '#8a7958',
            0.85,
          ),
        ) +
        shape('M53 -10L68 -13L73 26L63 21L57 29Z', rust),
    )
  );
}

function search() {
  return (
    repeat(4, (i) =>
      turn(
        i * 6 - 16,
        455,
        57,
        rect(336 + i * 10, -32, 173, 182, ['#6b5140', '#b38e63', '#dbc092', paper][i]) +
          rows(378, 8, 24, 147, '#594b37'),
      ),
    ) +
    turn(
      -34,
      486,
      44,
      rect(477, 81, 18, 102, gold, 8) +
        rect(480, 90, 12, 83, '#5f3426', 6) +
        dot(486, 44, 54, ink) +
        dot(486, 44, 51, gold) +
        dot(486, 44, 45, '#c5dbc9') +
        rows(451, 27, 9, 72, '#29404c') +
        rect(452, 38, 65, 6, '#ff7a2d99') +
        line('M449 45Q450 13 481 7', paper, 3),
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
  editor: ['#102b26', '#427c66', editor],
  films: ['#311822', '#97492d', films],
  portfolio: ['#102936', '#41767a', portfolio],
  movies: ['#281a18', '#a16a39', reel],
  football: ['#102c23', '#4b7645', football],
  mlops: ['#30232d', '#bc7751', pets],
  robot: ['#0d283b', '#267c82', pong],
  music: ['#391626', '#a44236', record],
  tchu: ['#172830', '#d7c495', train],
  arcade: ['#201633', '#3c306b', arcade],
  ships: ['#102335', '#2c586c', ships],
  debate: ['#172537', '#467683', debate],
  course: ['#203437', '#95bfc6', books],
  search: ['#311d1c', '#b35f3a', search],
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
