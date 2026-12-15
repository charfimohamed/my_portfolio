// Small original engineering sketches with local sample data.
const examples = {
  robot: bounce,
  music: tracks,
  tchu: network,
  arcade: paths,
  ships: beacon,
  movies: scatter,
  football: radar,
  mlops: classifier,
};
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const line = (x1, y1, x2, y2, color = '#fff', w = 2) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const label = (x, y, text, size = 17) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="currentColor">${text}</text>`;
const figure = (art) => `<svg viewBox="0 0 640 328" aria-hidden="true">${art}</svg>`;
const range = (name, start = 50) =>
  `<label class="xp-range">${name}<input type="range" min="0" max="100" value="${start}"></label>`;
const options = (items) =>
  '<div class="xp-options">' + items.map((t) => '<button>' + t + '</button>').join('') + '</div>';

export function mount({ panel, id, signal, cue, reduced }) {
  const data = ['movies', 'football', 'mlops'].includes(id);
  panel.innerHTML = `<div class="xp xp-${id}"><div class="xp-box">
 <small>${data ? 'Illustrative data' : 'Interactive study'}</small>
 <h4></h4><div class="xp-view"></div><div class="xp-tools"></div>
 <output aria-live="polite"></output></div></div>`;
  const $ = (s) => panel.querySelector(s);
  const view = $('.xp-view'),
    tools = $('.xp-tools'),
    status = $('output');
  const setup = (title, html = '') => {
    $('h4').textContent = title;
    tools.innerHTML = html;
  };
  function tabs(names, change) {
    tools.innerHTML = options(names);
    const buttons = tools.querySelectorAll('button');
    function pick(i) {
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      change(i);
    }
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          pick(i);
          cue();
        }),
    );
    pick(0);
  }
  examples[id]({ $, setup, view, tools, status, signal, cue, reduced, tabs });
}

function bounce({ $, setup, view, status, cue, reduced }) {
  setup('Paddle alignment', range('Robot position', 34) + '<button>Send ball</button>');
  const input = $('input'),
    button = $('.xp-tools button');
  let target = 423,
    hits = 0;
  function draw() {
    const x = 114 + Number(input.value) * 4.1;
    view.innerHTML =
      figure(`<rect x="66" y="12" width="508" height="302" rx="24" fill="#0b453d" stroke="#c4e6c6" stroke-width="3"/>
   ${line(320, 14, 320, 311, '#80ab91')}${line(66, 158, 574, 158, '#e4eddf', 3)}
   ${series(61, (i) => line(72 + i * 8.2, 154, 72 + i * 8.2, 162, '#ddd', 1))}
   <path d="M287 23H353" stroke="white" stroke-width="12" stroke-linecap="round"/>
   <path d="M320 42 L${target} 274" stroke="#afd49c" fill="none" stroke-width="2" stroke-dasharray="4 7"/>
   ${dot(target, 274, 14, '#ffb75155')}
   <path d="M${x - 44} 289h88" stroke="#ff9d52" stroke-width="16" stroke-linecap="round"/>
   <circle class="xp-ball" cx="320" cy="42" r="10" fill="#fff5d9"/>`);
    status.textContent = 'Line up the paddle with the dotted path.';
  }
  input.oninput = draw;
  button.onclick = () => {
    const hit = Math.abs(114 + Number(input.value) * 4.1 - target) <= 51;
    const ball = view.querySelector('.xp-ball');
    input.disabled = button.disabled = true;
    const anim = ball.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + (target - 320) + 'px,232px)' },
        { transform: hit ? 'translate(0,0)' : 'translate(' + (target - 310) + 'px,295px)' },
      ],
      { duration: reduced.matches ? 0 : 1040, easing: 'ease-in-out' },
    );
    anim.onfinish = () => {
      input.disabled = button.disabled = false;
      if (hit) {
        target = target > 310 ? 151 + ((hits * 39) % 129) : 355 + ((hits * 39) % 134);
        hits++;
      }
      draw();
      status.textContent = hit
        ? 'Return successful · ' + hits + ' caught'
        : 'Missed. Adjust the paddle and try again.';
    };
    cue();
  };
  draw();
}

function tracks({ setup, view, tools, status, signal }) {
  const list = [
    ['Night train', 'Ambient', [49, 56, 61, 64, 68, 61, 56, 52]],
    ['Lake light', 'Piano', [60, 64, 67, 71, 69, 67, 65, 64]],
    ['Paper cut', 'Electronic', [45, 57, 52, 60, 62, 60, 57, 55]],
  ];
  setup('Listening queue', '<button>Play preview</button><button>Next track</button>');
  let i = 0,
    context,
    timer,
    animation;
  const [play, next] = tools.children;
  view.innerHTML =
    '<div class="xp-lp"><div></div></div><div class="xp-songs">' +
    list.map(([title, genre]) => '<button>' + title + '<small>' + genre + '</small></button>').join('') +
    '</div>';
  function stop() {
    clearTimeout(timer);
    animation?.cancel();
    context?.close().catch(() => {});
    context = null;
    play.textContent = 'Play preview';
  }
  function select(index) {
    stop();
    i = index;
    view.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    status.textContent = 'Original synth preview · 6 seconds';
  }
  play.onclick = async () => {
    if (context) {
      stop();
      return;
    }
    try {
      const ctx = (context = new AudioContext());
      await ctx.resume();
      if (ctx !== context) return;
      play.textContent = 'Stop';
      list[i][2].forEach((n, k) => {
        const t = ctx.currentTime + 0.6 * k;
        [n, n - 12].forEach((note, j) => {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain();
          osc.type = i === 2 ? 'triangle' : 'sine';
          osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.095 / (j + 1), t + 0.052);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.71);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 1.75);
        });
      });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        animation = view
          .querySelector('.xp-lp')
          .animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 3000, iterations: 2 });
      timer = setTimeout(stop, 6000);
    } catch {
      stop();
      status.textContent = 'Audio is unavailable in this browser.';
    }
  };
  next.onclick = () => select((i + 1) % list.length);
  view.querySelectorAll('button').forEach((b, j) => (b.onclick = () => select(j)));
  // A sample must stop when the visitor leaves the visible window.
  const parent = view.closest('[data-window]');
  const speaker = document.querySelector('#speaker');
  const sound = new MutationObserver(() => {
    if (speaker.getAttribute('aria-pressed') === 'false') stop();
  });
  if (speaker) sound.observe(speaker, { attributes: true, attributeFilter: ['aria-pressed'] });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
    },
    { signal },
  );
  const observe = new MutationObserver(() => {
    if (parent.hidden || parent.classList.contains('mx-back') || document.querySelector('#mac').inert) stop();
  });
  observe.observe(parent, { attributes: true, attributeFilter: ['hidden', 'class'] });
  observe.observe(document.querySelector('#mac'), { attributes: true, attributeFilter: ['inert'] });
  signal.addEventListener(
    'abort',
    () => {
      observe.disconnect();
      sound.disconnect();
      stop();
    },
    { once: true },
  );
  select(0);
}

function network({ setup, view, tools, status, cue }) {
  const cities = [
    ['Geneva', 82, 259],
    ['Lausanne', 209, 210],
    ['Bern', 365, 115],
    ['Luzern', 489, 183],
    ['Zürich', 558, 63],
    ['Montreux', 295, 270],
  ];
  const links = [
    [0, 1],
    [1, 2],
    [1, 5],
    [2, 4],
    [2, 3],
    [3, 4],
    [5, 3],
  ];
  setup('Connect Geneva to Zürich', '<button>Undo</button><button>Reset</button>');
  const route = [0];
  const [undo, reset] = tools.children;
  function update() {
    const here = route.at(-1);
    const allowed = (j) =>
      here !== 4 && !route.includes(j) && links.some((l) => l.includes(here) && l.includes(j));
    const done = here === 4;
    view.innerHTML =
      figure(
        links
          .map(([a, b]) => line(cities[a][1], cities[a][2], cities[b][1], cities[b][2], '#b3b8a8', 4))
          .join('') +
          route
            .slice(1)
            .map((j, k) =>
              line(cities[route[k]][1], cities[route[k]][2], cities[j][1], cities[j][2], '#b3291c', 7),
            )
            .join(''),
      ) +
      cities
        .map(
          ([city, x, y], j) =>
            `<button style="left:${x / 6.4}%;top:${y / 3.28}%" aria-pressed="${route.includes(j)}" ${allowed(j) ? '' : 'disabled'}>${city}</button>`,
        )
        .join('');
    view.querySelectorAll('button').forEach(
      (b, j) =>
        (b.onclick = () => {
          route.push(j);
          update();
          cue();
        }),
    );
    undo.disabled = reset.disabled = route.length === 1;
    status.textContent = done
      ? 'Connected in ' + (route.length - 1) + ' legs.'
      : cities.some((_, j) => allowed(j))
        ? 'Choose the next stop along a line.'
        : 'Dead end. Undo the last leg.';
  }
  reset.onclick = () => {
    route.length = 1;
    update();
  };
  undo.onclick = () => {
    route.pop();
    update();
  };
  update();
}

function paths({ setup, view, status, tools, cue }) {
  setup('Shortest path', '<button>Clear obstacles</button>');
  let walls = new Set([4, 13, 22, 31, 40, 29, 38, 47, 24, 25, 26, 32]);
  view.innerHTML = series(54, (i) => '<button aria-label="Tile ' + (i + 1) + '"></button>');
  const tiles = [...view.children];
  function update() {
    const queue = [0],
      prev = new Map([[0, null]]);
    for (const i of queue) {
      for (const j of [i + 1, i + 9, i - 1, i - 9]) {
        if (j < 0 || j >= 54 || prev.has(j) || walls.has(j) || Math.abs((j % 9) - (i % 9)) > 1) continue;
        prev.set(j, i);
        queue.push(j);
      }
    }
    const route = new Set();
    if (prev.has(53)) for (let k = 53; k !== null; k = prev.get(k)) route.add(k);
    tiles.forEach((tile, i) => {
      tile.disabled = i === 0 || i === 53;
      tile.textContent = i === 0 ? 'A' : i === 53 ? 'B' : '';
      tile.classList.toggle('is-path', route.has(i));
      tile.setAttribute(
        'aria-label',
        tile.textContent ||
          'Row ' + (Math.floor(i / 9) + 1) + ' column ' + ((i % 9) + 1) + (route.has(i) ? ', on the path' : ''),
      );
      tile.setAttribute('aria-pressed', String(walls.has(i)));
    });
    status.textContent =
      (route.size ? route.size - 1 + ' steps' : 'No route') + ' · Tap a tile to add or remove a wall.';
  }
  tiles.forEach(
    (tile, i) =>
      (tile.onclick = () => {
        if (!walls.delete(i)) walls.add(i);
        cue();
        update();
      }),
  );
  tools.firstChild.onclick = () => {
    walls.clear();
    update();
  };
  update();
}

function beacon({ setup, view, tools, status, cue }) {
  setup('Find the island beacon', '<button>New island</button>');
  const name = (i) => 'ABCDEFG'[i % 7] + (Math.floor(i / 7) + 1);
  const grid = () => {
    view.innerHTML = series(35, (i) => '<button aria-label="Check ' + name(i) + '">' + name(i) + '</button>');
  };
  function round() {
    grid();
    const goal = Math.floor(Math.random() * 35);
    let n = 0;
    status.textContent = 'Choose a coordinate. Use the distance to narrow your search.';
    const tiles = [...view.children];
    tiles.forEach(
      (b, i) =>
        (b.onclick = () => {
          const d = Math.abs((i % 7) - (goal % 7)) + Math.abs(Math.floor(i / 7) - Math.floor(goal / 7));
          b.textContent = d || '✦';
          b.disabled = true;
          n++;
          cue();
          b.title = name(i) + ' · ' + d + ' steps';
          b.setAttribute('aria-label', b.title);
          if (!d) {
            tiles.forEach((t) => (t.disabled = true));
            b.classList.add('xp-found');
          }
          status.textContent = d
            ? name(i) + ' · ' + d + ' grid step' + (d === 1 ? '' : 's') + ' away, counting across and down.'
            : 'Found at ' + name(i) + ' in ' + n + ' tries.';
        }),
    );
  }
  tools.firstChild.onclick = round;
  round();
}

function scatter({ setup, view, tools, status, $ }) {
  setup('Budget and ratings', range('Budget limit', 76));
  const rows = Array.from({ length: 62 }, (_, i) => ({
    budget: 5 + ((i * 47) % 145),
    rating: Math.min(9.3, 5.6 + (i % 7) * 0.37 + Math.sin(i * 0.9) * 1.45),
  }));
  const input = $('input');
  function draw() {
    const limit = 5 + Math.round(1.45 * input.value);
    const included = rows.filter((r) => r.budget <= limit);
    view.innerHTML = figure(
      series(4, (i) => line(48, 38 + 73 * i, 597, 38 + 73 * i, '#875a431d') + label(21, 44 + 73 * i, 10 - 2 * i)) +
        rows
          .map((r) =>
            dot(
              49 + r.budget * 3.6,
              38 + (10 - r.rating) * 36.5,
              6,
              r.budget <= limit ? '#bf4d2dcb' : '#34201421',
            ),
          )
          .join('') +
        label(57, 313, '$0') +
        label(317, 313, '$75m') +
        label(570, 313, '$150m') +
        line(49 + limit * 3.6, 15, 49 + limit * 3.6, 279, '#78341a', 1.5),
    );
    status.textContent =
      '$' +
      limit +
      'm or less · ' +
      included.length +
      ' films · ' +
      (included.reduce((sum, d) => sum + d.rating, 0) / included.length).toFixed(1) +
      '/10 average';
  }
  input.oninput = draw;
  draw();
}

function radar({ setup, view, tabs, status }) {
  setup('Player profiles');
  const attrs = ['Pace', 'Passing', 'Defending', 'Stamina', 'Shooting', 'Dribbling'];
  const stats = [
    [94, 62, 35, 77, 91, 83],
    [75, 94, 61, 89, 74, 81],
    [70, 78, 91, 81, 53, 66],
  ];
  const point = (i, v) => [320 + Math.sin((i * Math.PI) / 3) * v, 164 - Math.cos((i * Math.PI) / 3) * v];
  const polygon = (values, fill, stroke) =>
    '<polygon points="' +
    values.map((v, i) => point(i, v * 1.18).join(',')).join(' ') +
    '" stroke="' +
    stroke +
    '" fill="' +
    fill +
    '"/>';
  tabs(['Striker', 'Midfield', 'Defence'], (i) => {
    const scores = stats[i];
    view.innerHTML = figure(
      series(4, (j) => polygon(Array(6).fill(25 + j * 25), 'none', '#ffffff3a')) +
        series(6, (j) => line(320, 164, ...point(j, 118), '#ffffff29')) +
        polygon(scores, '#90fcac45', '#a0ffba') +
        series(
          6,
          (j) =>
            dot(...point(j, scores[j] * 1.18), 5, '#a0ffba') +
            label(...point(j, 148), attrs[j] + ' ' + scores[j], 18),
        ),
    );
    status.textContent = 'Six attributes scored out of 100';
  });
}

function classifier({ setup, tools, view, status }) {
  setup('A toy classifier', range('Ear height', 81) + range('Muzzle length', 25));
  const [ear, snout] = tools.querySelectorAll('input');
  function draw() {
    const e = ear.value / 100,
      s = snout.value / 100;
    const score = Math.round(100 / (1 + Math.exp(-4 * (e - s))));
    const side = (sign) =>
      `<g transform="translate(320 0)scale(${sign} 1)"><path fill="#ba734d" d="M20 111 L100 ${113 - 98 * e} Q${146 - 38 * e} 118 84 170Z"/><path fill="#f3bf9e" d="M51 113 L94 ${114 - 73 * e} 93 150Z"/></g>`;
    view.innerHTML = figure(
      side(-1) +
        side(1) +
        '<ellipse cx="320" cy="173" rx="105" ry="87" fill="#e4a56e"/>' +
        [-1, 1]
          .map(
            (side) =>
              dot(320 + side * 44, 155, 10, '#362b2c') +
              dot(317 + side * 44, 152, 3, 'white') +
              dot(320 + side * 18, 201 + 27 * s, 26 + s * 27, '#f9dfbf'),
          )
          .join('') +
        dot(320, 188 + 40 * s, 10 + 8 * s, '#362b2c'),
    );
    status.textContent = 'Illustrative score · Cat ' + score + '% · Dog ' + (100 - score) + '%';
  }
  ear.oninput = snout.oninput = draw;
  draw();
}
