// Invented names, holdings and document content. These examples run in memory.
const funds = [
  {
    name: 'Mont Blanc I',
    type: 'Growth',
    values: [3.21, 3.36, 3.38, 3.31, 3.52, 3.79, 3.78, 3.88, 4.14, 4.03, 4.16, 4.32],
  },
  {
    name: 'Léman II',
    type: 'Infrastructure',
    values: [2.63, 2.67, 2.64, 2.71, 2.78, 2.86, 2.95, 2.98, 3.12, 3.32, 3.26, 3.39],
  },
  {
    name: 'Riviera III',
    type: 'Venture',
    values: [1.94, 2.04, 2.18, 2.42, 2.36, 2.44, 2.41, 2.43, 2.45, 2.61, 2.57, 2.49],
  },
];
const total = funds[0].values.map((_, i) => funds.reduce((n, f) => n + f.values[i], 0));
const money = (n) => 'CHF ' + n.toFixed(2) + 'm';
const percent = (v, base) => ((v / base - 1) * 100).toFixed(1) + '%';
const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const renderers = {
  'investor-platform': portfolio,
  'data-room': room,
  crm: pipeline,
  website: publisher,
  reporting: report,
};
export function mount({ panel, cue, id }) {
  panel.innerHTML = `<div class="ma-page">
 <div class="ma-heading"><span>Private capital</span><small>Demo · Fictional data</small></div>
 <div class="ma-body"></div></div>`;
  const root = panel.querySelector('.ma-body');
  const find = (s) => root.querySelector(s);
  renderers[id](root, find, cue);
}

function portfolio(root, $, cue) {
  const overview = { name: 'All funds', values: total };
  const list = [overview, ...funds];
  root.innerHTML = `<div class="ma-account"><div class="ma-current"></div>
 <div class="dm-switch">${[3, 6, 12].map((n) => '<button data-period="' + n + '">' + (n === 12 ? '1Y' : n + 'M') + '</button>').join('')}</div></div>
 <div class="ma-plot"></div>
 <div class="ma-holdings">${list.map((fund, i) => `<button><span>${fund.name}</span><small>${fund.type || 'Portfolio'}</small><b>${money(fund.values.at(-1))}</b></button>`).join('')}</div>`;
  let period = 12,
    index = 0;
  function draw() {
    const item = list[index],
      series = item.values.slice(-period);
    const min = Math.min(...series),
      max = Math.max(...series);
    const points = series.map((v, i) => [(i * 960) / (period - 1), 209 - (176 * (v - min)) / (max - min || 1)]);
    const path = 'M' + points.map((p) => p.join(',')).join(' L');
    const names = month.slice(-period);
    $('.ma-plot').innerHTML =
      `<svg viewBox="0 0 960 245" preserveAspectRatio="none" role="img" aria-label="Monthly value of ${item.name} from ${money(series[0])} to ${money(series.at(-1))}">
    <defs><linearGradient id="ma-field" x2="0" y2="1"><stop stop-color="#458974" stop-opacity=".31"/><stop offset="1" stop-color="#458974" stop-opacity=".01"/></linearGradient></defs>
    <path d="M0 35h960M0 95h960M0 155h960M0 215h960" stroke="#102b2316" stroke-dasharray="3 5"/>
    <path d="${path} L960 243H0Z" fill="url(#ma-field)"/>
    <path d="${path}" stroke="#205a4b" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
   </svg><i></i><div class="ma-dates">${names.map((m) => '<span>' + m + '</span>').join('')}</div>`;
    const line = $('.ma-plot i');
    function inspect(i) {
      const value = series[i];
      line.style.left = (100 * i) / (period - 1) + '%';
      $('.ma-current').innerHTML =
        '<small>' +
        names[i] +
        ' · ' +
        item.name +
        '</small><div>' +
        money(value) +
        '</div><span>' +
        percent(value, series[0]) +
        ' since ' +
        names[0] +
        '</span>';
    }
    const chart = $('.ma-plot');
    chart.onpointermove = (e) => {
      const r = chart.getBoundingClientRect();
      inspect(Math.max(0, Math.min(period - 1, Math.round(((e.clientX - r.left) / r.width) * (period - 1)))));
    };
    chart.onpointerleave = () => inspect(period - 1);
    inspect(period - 1);
    root
      .querySelectorAll('[data-period]')
      .forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.period === period)));
    root
      .querySelectorAll('.ma-holdings button')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  }
  root.querySelectorAll('[data-period]').forEach(
    (b) =>
      (b.onclick = () => {
        period = +b.dataset.period;
        draw();
        cue();
      }),
  );
  root.querySelectorAll('.ma-holdings button').forEach(
    (b, i) =>
      (b.onclick = () => {
        index = i;
        draw();
        cue();
      }),
  );
  draw();
}

function room(root, $, cue) {
  const allowed = [true, false, true];
  root.innerHTML = `<div class="ma-split"><div class="ma-list">
 <h4>Documents</h4>
 ${funds.map((f) => '<button>' + f.name + '<small>December statement</small></button>').join('')}
 <label class="ma-permit"><input type="checkbox"> Allow investor access</label>
 </div>
 <div class="ma-preview"><small>Investor view</small><div class="ma-pageview" aria-live="polite"></div></div></div>`;
  let i = 0;
  function show() {
    const fund = funds[i];
    root.querySelectorAll('.ma-list button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    $('input').checked = allowed[i];
    $('.ma-pageview').innerHTML = allowed[i]
      ? `<small>Statement · December</small>
   <h4>${fund.name}</h4>
   <div class="ma-summary">${[9, 10, 11].map((j) => '<p>' + month[j] + '<b>' + money(fund.values[j]) + '</b></p>').join('')}</div>
   <p>The fund ended the quarter at ${money(fund.values[11])}.</p>`
      : '<h4>Access restricted</h4><p>The investor cannot open this document.</p>';
  }
  root.querySelectorAll('.ma-list button').forEach(
    (b, j) =>
      (b.onclick = () => {
        i = j;
        show();
        cue();
      }),
  );
  $('input').onchange = (e) => {
    allowed[i] = e.target.checked;
    show();
    cue();
  };
  show();
}

function pipeline(root, $, cue) {
  const companies = ['Blue Cedar', 'Granite Works', 'Arden Solar', 'Finch Labs'];
  const steps = ['New lead', 'In review', 'Due diligence', 'Closed'];
  root.innerHTML = `<h4>Deal pipeline</h4>
 <div class="ma-table">${companies
   .map(
     (name, i) => `<div class="ma-row"><b>${name}</b>
 <select aria-label="Stage for ${name}">${steps.map((s, j) => '<option ' + (j === i ? 'selected' : '') + '>' + s + '</option>').join('')}</select>
 <select aria-label="Follow-up owner for ${name}">${['Sam', 'Alex', 'Sasha'].map((s, j) => '<option ' + (j === i % 3 ? 'selected' : '') + '>' + s + '</option>').join('')}</select>
 <button aria-pressed="false">Follow up</button></div>`,
   )
   .join('')}</div>
 <p class="ma-summary" aria-live="polite"></p>`;
  function update() {
    const open = Array.from(root.querySelectorAll('.ma-row select:first-of-type')).filter(
      (b) => b.value !== 'Closed',
    ).length;
    const pending = root.querySelectorAll('.ma-row button[aria-pressed=true]').length;
    $('.ma-summary').textContent =
      open + ' open · ' + pending + ' follow-up' + (pending === 1 ? '' : 's') + ' flagged';
  }
  root.querySelectorAll('.ma-row button').forEach(
    (b) =>
      (b.onclick = () => {
        const yes = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(yes));
        b.textContent = yes ? '✓ Flagged' : 'Follow up';
        update();
        cue();
      }),
  );
  root.querySelectorAll('select').forEach(
    (select) =>
      (select.onchange = () => {
        update();
        cue();
      }),
  );
  update();
}

function publisher(root, $, cue) {
  root.innerHTML = `<div class="ma-split"><div class="ma-edit">
 <h4>News editor</h4>
 <label>Headline<input maxlength="60" value="An office by the lake"></label>
 <label>Introduction<textarea rows="5" maxlength="200">The team has moved into a new space overlooking the water in Geneva.</textarea></label>
 </div>
 <div class="ma-preview"><small>Website preview</small><div class="ma-pageview"><div class="ma-land"></div><small>Company news</small><h4></h4><p></p></div></div></div>`;
  function update() {
    $('.ma-pageview h4').textContent = $('input').value || 'Headline';
    $('.ma-pageview p').textContent = $('textarea').value;
  }
  $('input').oninput = $('textarea').oninput = update;
  update();
}

function report(root, $, cue) {
  const questions = ['Which fund grew fastest?', 'How much is in venture?', 'How did the year end?'];
  root.innerHTML = `<div class="ma-split"><div class="ma-list"><h4>Ask the portfolio</h4>
 ${questions.map((q) => '<button>' + q + '</button>').join('')}
 <small>Preset questions · Local calculations</small></div>
 <div class="ma-preview"><small>Draft report</small><div class="ma-pageview" aria-live="polite"></div></div></div>`;
  const winner = funds.slice().sort((a, b) => b.values[11] / b.values[0] - a.values[11] / a.values[0])[0];
  const venture = funds.find((f) => f.type === 'Venture');
  const answers = [
    [winner.name, percent(winner.values[11], winner.values[0]) + ' growth in value between January and December.'],
    [
      money(venture.values[11]),
      venture.name +
        ' accounted for ' +
        ((100 * venture.values[11]) / total[11]).toFixed(1) +
        '% of total assets in December.',
    ],
    [
      money(total[11]),
      'The combined value of the three holdings rose by ' + percent(total[11], total[0]) + ' from January.',
    ],
  ];
  function choose(i) {
    const [title, body] = answers[i];
    root.querySelectorAll('.ma-list button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    $('.ma-pageview').innerHTML = `<small>${questions[i]}</small><h4>${title}</h4><p>${body}</p>
   <div class="ma-summary">${funds.map((f) => '<p>' + f.name + '<b>' + money(f.values[11]) + '</b></p>').join('')}</div>
   <small>Source · Fictional December statements</small>`;
  }
  root.querySelectorAll('.ma-list button').forEach(
    (b, i) =>
      (b.onclick = () => {
        choose(i);
        cue();
      }),
  );
  choose(0);
}
