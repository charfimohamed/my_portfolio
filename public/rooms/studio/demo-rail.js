// A deliberately small timetable simulation. All times and delay samples are illustrative.
const stops = [
  ['Basel', 310, 72, 60, 'M287 196 Q285 163 298 145 T310 72'],
  ['Zürich', 480, 112, 59, 'M287 196 Q290 173 335 151 T387 149 Q440 148 480 112'],
  ['Luzern', 437, 210, 66, 'M287 196 Q326 175 366 202 T437 210'],
  ['Interlaken', 353, 293, 52, 'M287 196 Q287 260 353 293'],
];
const trunk = 'M103 299 Q102 255 148 247 T213 227 Q250 190 287 196';
const station = (text, x, y, i) =>
  `<g ${i != null ? 'data-stop="' + i + '"' : ''}><circle cx="${x}" cy="${y}" r="7"/><text x="${x + 13}" y="${y + 5}">${text}</text></g>`;
const time = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

export function mount({ panel, cue, reduced }) {
  const paths = [...stops.map((s) => s[4]), trunk];
  panel.innerHTML = `<div class="rail-app"><div class="rail-map">
  <canvas aria-hidden="true" width="1240" height="800"></canvas>
  <svg viewBox="0 0 620 400" class="rail-chart" aria-hidden="true">
    <g fill="#91c9d5"><path d="M44 349Q54 322 65 311Q77 302 108 309Q129 314 139 292L146 307Q131 335 92 320Q72 315 44 349"/>
    <path d="M139 208q27-57 62-52q-32 28-62 52M476 121q19 51 44 24q-24 10-44-24M413 220l20-5 13 21 28-8-19 25-22-26-28 3zM308 263l45 23 27-10-27 19-49-21z"/></g>
    <g class="rail-ways">${paths.map((d, i) => `<path data-route="${i}" d="${d}"/>`).join('')}</g>
    <g class="rail-dot">${stops.map(([t, x, y], i) => station(t, x, y, i)).join('')}${station('Lausanne', 103, 299)}${station('Bern', 287, 196)}</g>
    <circle class="rail-train" r="6" fill="#d22932" stroke="#fff" stroke-width="3"/>
  </svg>
  <div class="rail-tag"><i>+</i> Swiss journey planner</div>
  <span class="dm-small">Illustrative network and times</span></div>
  <div class="rail-detail">
  <div class="rail-label">From Lausanne</div>
  <select aria-label="Destination">${stops.map(([name], i) => `<option value="${i}">${name}</option>`).join('')}</select>
  <div class="rail-strip" aria-live="polite"></div>
  <div class="rail-stat"><label for="rail-gap">Transfer in Bern</label><b></b></div>
  <input type="range" min="2" max="24" step="1" value="8" id="rail-gap">
  <div class="rail-score" aria-live="polite"></div>
  </div></div>`;
  const $ = (s) => panel.querySelector(s);
  terrain($('canvas'));
  const to = $('select'),
    gap = $('input'),
    train = $('.rail-train');
  to.value = '1';
  function journey() {
    const [name, , , minutes] = stops[+to.value];
    const wait = +gap.value;
    const samples = [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 4, 5, 6, 7, 9, 12, 19,
    ];
    const chances = Math.round((100 * samples.filter((delay) => delay + 2 <= wait).length) / samples.length);
    $('.rail-strip').innerHTML = [
      ['Lausanne', 480],
      ['Bern', 548],
      [name, 548 + wait + minutes],
    ]
      .map(([city, when]) => `<div><i></i>${city}<strong>${time(when)}</strong></div>`)
      .join('');
    $('.rail-stat b').textContent = wait + ' min';
    $('.rail-score').innerHTML = '<b>' + chances + '%</b><span>Chance of catching the train</span>';
    gap.setAttribute('aria-valuetext', wait + ' minutes');
  }
  function choose(i) {
    to.value = i;
    const tracks = panel.querySelectorAll('[data-route]');
    tracks.forEach((el, j) => el.classList.toggle('is-active', i === j || j === 4));
    panel.querySelectorAll('[data-stop]').forEach((el, j) => el.classList.toggle('is-active', j === i));
    train.getAnimations().forEach((a) => a.cancel());
    const route = [tracks[4], tracks[i]].flatMap((path) =>
      Array.from({ length: 60 }, (_, j) => {
        const p = path.getPointAtLength((path.getTotalLength() * j) / 59);
        return { transform: 'translate(' + p.x + 'px,' + p.y + 'px)' };
      }),
    );
    train.style.transform = route.at(-1).transform;
    if (!reduced.matches) train.animate(route, { duration: 2600, easing: 'ease-in-out' });
    journey();
  }
  to.onchange = () => {
    choose(+to.value);
    cue();
  };
  gap.oninput = journey;
  gap.onchange = cue;
  panel.querySelectorAll('[data-stop]').forEach(
    (el, i) =>
      (el.onclick = () => {
        choose(i);
        cue();
      }),
  );
  choose(1);
}

// Relief engraving, laid underneath the schematic railway. No map service.
function terrain(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  let seed = 3954;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.fillStyle = '#e6e8da';
  ctx.fillRect(0, 0, 620, 400);
  for (let i = 0; i < 700; i++) {
    const x = random() * 620,
      y = random() * 400;
    const alpha = random() * 0.04;
    ctx.fillStyle = 'rgba(41,99,74,' + alpha + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, 36 * random(), 21 * random(), -1.1, 0, 6.29);
    ctx.fill();
  }
  for (let r = 0; r < 108; r++) {
    const y = r * 5 - 40;
    ctx.beginPath();
    for (let x = -2; x < 630; x += 3) {
      const ridge =
        y -
        20 * Math.sin(x * 0.011 + y * 0.009) -
        11 * Math.cos(x * 0.04 - y * 0.007) -
        6 * Math.sin(x * 0.09 + y * 0.08) -
        3 * Math.sin(x * 0.13 + y * 0.03);
      ctx.lineTo(x, ridge);
    }
    ctx.strokeStyle = '#73867435';
    ctx.lineWidth = 0.59;
    ctx.stroke();
  }
  for (let i = 0; i < 260; i++) {
    const x = random() * 620,
      y = random() * 450;
    if (y < 355 - x * 0.18 && x > y * 0.74 - 70) continue;
    const h = 10 + random() * 46;
    ctx.fillStyle = '#c4cfbf';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + h * 0.6, y - h);
    ctx.lineTo(x + h * 1.6, y);
    ctx.fill();
    ctx.fillStyle = '#fafbf0cc';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + h * 0.6, y - h);
    ctx.lineTo(x + h * 0.41, y - h * 0.29);
    ctx.fill();
  }
}
