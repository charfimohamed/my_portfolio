import { glyph } from './iphone-art.js';

// The résumé has months, not days. Never place a milestone on an invented appointment date.
const milestones = [
  ['2026-02', 'MSc in Data Science', 'education'],
  ['2025-09', 'Joined MAYA', 'experience'],
  ['2025-02', 'Internship at PMI', 'experience'],
  ['2024-09', 'Started ArgueMate', 'projects/debate'],
  ['2024-07', 'Joined DNEXT', 'experience'],
  ['2024-02', 'Swiss journey planner', 'projects/journey-planner'],
  ['2023-09', 'Satellite road mapping', 'projects/road-mapping'],
  ['2023-07', 'BSc in Communication Systems', 'education'],
  ['2022-08', 'Exchange at DTU', 'education'],
];
const month = new Intl.DateTimeFormat('en-GB', { month: 'long' });
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', month: 'long', day: 'numeric' });
const distance = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const shortMonth = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });

function calendar(navbar) {
  return (
    navbar('Calendar', 'home', '<button class="ip-today">Today</button>') +
    `<div class="ip-scroll ip-calendar">
      <div class="ip-month">
        <h2 aria-live="polite"></h2>
        <button data-month="-1" aria-label="Previous month">${glyph('back')}</button>
        <button data-month="1" aria-label="Next month">${glyph('right')}</button>
      </div>
      <div class="ip-week" aria-hidden="true">${[...'MTWTFSS'].map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="ip-days" role="group" aria-label="Choose a date"></div>
      <div class="ip-selected" aria-live="polite"></div>
      <h3>Milestones</h3>
      ${milestones
        .map(
          ([stamp, name, path]) => `
        <div class="ip-milestone">
          <button data-jump="${stamp}">${shortMonth.format(new Date(stamp + '-01T12:00'))}</button>
          <button data-ip="${path}"><span>${name}</span>${glyph('right')}</button>
        </div>`,
        )
        .join('')}
    </div>`
  );
}

function wireCalendar(root) {
  const app = root.querySelector('.ip-calendar');
  const grid = app.querySelector('.ip-days');
  const heading = app.querySelector('h2');
  const selected = app.querySelector('.ip-selected');
  let cursor = new Date();

  function select(day) {
    cursor.setDate(day);
    for (const cell of grid.children) {
      const active = Number(cell.dataset.day) === day;
      cell.setAttribute('aria-pressed', active);
      cell.tabIndex = active ? 0 : -1;
    }
    const difference = Math.round(
      (new Date(cursor).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / 86400000,
    );
    const relative = distance.format(difference, 'day');
    selected.innerHTML = `<strong>${fullDate.format(cursor)}</strong><span>${relative}</span>`;
  }

  function show(date, direction = 0) {
    cursor = date;
    const y = date.getFullYear(),
      m = date.getMonth();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const today = new Date().toDateString();
    heading.innerHTML = `${month.format(date)} <span>${y}</span>`;
    grid.innerHTML = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
      const d = new Date(y, m, i + 1);
      return `<button data-day="${i + 1}" aria-label="${fullDate.format(d)} ${y}"
        ${d.toDateString() === today ? 'aria-current="date"' : ''}
        ${i === 0 ? 'style="grid-column-start:' + (offset + 1) + '"' : ''}
        ${d.getDay() % 6 === 0 ? 'class="ip-weekend"' : ''}><span>${i + 1}</span></button>`;
    }).join('');
    select(date.getDate());
    for (const button of app.querySelectorAll('[data-jump]')) {
      button.parentElement.classList.toggle(
        'ip-highlight',
        button.dataset.jump === y + '-' + String(m + 1).padStart(2, '0'),
      );
    }
    app.scrollTop = 0;
    if (direction && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      grid.animate(
        [
          { transform: `translateX(${direction * 18}%)`, opacity: 0.15 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 245, easing: 'ease-out' },
      );
  }
  function step(delta) {
    const y = cursor.getFullYear(),
      m = cursor.getMonth() + delta;
    show(new Date(y, m, Math.min(cursor.getDate(), new Date(y, m + 1, 0).getDate())), delta);
  }
  root.querySelector('.ip-today').onclick = () => show(new Date());
  app.onclick = (e) => {
    const item = e.target.closest('button')?.dataset;
    if (item?.month) step(Number(item.month));
    if (item?.day) select(Number(item.day));
    if (item?.jump) show(new Date(item.jump + '-01T12:00'));
  };
  grid.onkeydown = (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!delta) return;
    e.preventDefault();
    const next = new Date(cursor);
    next.setDate(next.getDate() + delta);
    if (next.getMonth() === cursor.getMonth()) select(next.getDate());
    else show(next, Math.sign(delta));
    grid.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  };
  // Let the left screen edge handle Back and leave vertical panning to native scrolling.
  let swipe;
  grid.onpointerdown = (e) => {
    if (e.button === 0 && e.isPrimary && e.clientX - root.getBoundingClientRect().left >= 24)
      swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  grid.onpointercancel = () => {
    swipe = null;
  };
  grid.onpointerup = (e) => {
    if (e.pointerId !== swipe?.id) return;
    const dx = e.clientX - swipe.x;
    if (Math.abs(dx) > Math.max(42, Math.abs(e.clientY - swipe.y))) {
      e.preventDefault();
      step(dx < 0 ? 1 : -1);
    }
    swipe = null;
  };
  show(cursor);
}

const operators = { '/': '÷', '*': '×', '-': '−', '+': '+' };
const keys = ['AC', '±', '%', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='];
const labels = {
  '/': 'Divide',
  '*': 'Multiply',
  '-': 'Subtract',
  '+': 'Add',
  '%': 'Percent',
  '±': 'Change sign',
  '.': 'Decimal point',
  '=': 'Equals',
};
const erase =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11q2 0 2 2v10q0 2-2 2H9l-7-7zM11 9l6 6m0-6-6 6"/></svg>';

function calculator(navbar) {
  return (
    navbar('Calculator', 'home', `<button aria-label="Delete digit" data-calc="Backspace">${erase}</button>`) +
    `<div class="ip-calc">
      <div class="ip-readout"><div></div><output aria-live="polite"></output></div>
      <div class="ip-keys">${keys
        .map(
          (key) => `<button data-calc="${key}"
        aria-label="${labels[key] || key}">${operators[key] || key}</button>`,
        )
        .join('')}</div>
    </div>`
  );
}

// Respect operator precedence without evaluating user text as JavaScript.
function evaluate(tokens) {
  let sum = 0,
    term = Number(tokens[0]);
  for (let i = 1; i < tokens.length; i += 2) {
    const n = Number(tokens[i + 1]);
    switch (tokens[i]) {
      case '*':
        term *= n;
        break;
      case '/':
        term /= n;
        break;
      case '+':
      case '-':
        sum += term;
        term = tokens[i] === '-' ? -n : n;
    }
  }
  const value = sum + term;
  return Number.isFinite(value) ? String(Number(value.toPrecision(12))) : 'Error';
}
const format = (str) =>
  str.replace(/^-/, '−').replace(/^(−?\d+)(?=\.|$)/, (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
function wireCalculator(root) {
  const display = root.querySelector('.ip-readout');
  const trail = display.firstElementChild,
    output = display.lastElementChild;
  const buttons = root.querySelectorAll('[data-calc]');
  let stack = [],
    entry = '0',
    finished = false,
    repeat = [];
  function reset() {
    stack = [];
    entry = '0';
    trail.textContent = '';
    finished = false;
    repeat = [];
  }
  function draw() {
    const text = format(entry || stack.at(-2) || '0');
    output.textContent = text;
    output.style.setProperty('--digits', Math.max(text.length, 6));
    if (!finished) trail.textContent = stack.map((t) => operators[t] || format(t)).join(' ');
    for (const button of buttons)
      button.classList.toggle('ip-current', !entry && button.dataset.calc === stack.at(-1));
  }
  function press(key) {
    if (key === 'AC' || (entry === 'Error' && !/[0-9.]/.test(key))) {
      reset();
      return draw();
    }
    if ((finished || entry === 'Error') && /[0-9.]/.test(key)) reset();
    if (key === '=') {
      if (finished && !repeat.length) return;
      const tokens = finished ? [entry, ...repeat] : [...stack, entry || stack.at(-2)];
      if (tokens.length < 3) return;
      trail.textContent = tokens.map((t) => operators[t] || format(t)).join(' ') + ' =';
      repeat = tokens.slice(-2);
      entry = evaluate(tokens);
      stack = [];
      finished = true;
    } else {
      finished = false;
      if (operators[key]) {
        if (entry) stack.push(entry, key);
        else stack[stack.length - 1] = key;
        entry = '';
      } else if (key === 'Backspace') {
        if (!entry) {
          stack.pop();
          entry = stack.pop() || '0';
        } else entry = entry.includes('e') ? '0' : entry.slice(0, -1).replace(/^-$/, '') || '0';
      } else if (key === '%') {
        const base = ['+', '-'].includes(stack.at(-1)) ? Number(evaluate(stack.slice(0, -1))) : 1;
        entry = evaluate([String(base), '*', entry || '0', '/', '100']);
      } else if (key === '±') {
        entry = entry.startsWith('-') ? entry.slice(1) : '-' + (entry || '0');
      } else if (key === '.') {
        if (!entry.includes('.') && !entry.includes('e')) entry = (entry || '0') + '.';
      } else if (/^\d$/.test(key) && entry.replace(/\D/g, '').length < 12) {
        entry = entry.includes('e') ? key : entry.replace(/^(-?)0$/, '$1') + key;
      }
    }
    draw();
  }
  for (const button of buttons) button.onclick = () => press(button.dataset.calc);
  draw();
}

export function utilityPage(key, navbar) {
  return key === 'calendar' ? calendar(navbar) : calculator(navbar);
}
export function wireUtility(root, key) {
  if (key === 'calendar') wireCalendar(root);
  else wireCalculator(root);
}
export function utilityKey(root, e) {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (root.querySelector('.ip-calendar')) {
    const direction = { PageUp: -1, PageDown: 1 }[e.key];
    if (!direction) return;
    e.preventDefault();
    root.querySelector(`[data-month="${direction}"]`).click();
    return;
  }
  if (e.key === 'Enter' && e.target.closest('button')) return;
  const key = { Enter: '=', Delete: 'AC', c: 'AC', ',': '.', x: '*' }[e.key] || e.key;
  if (!keys.includes(key) && key !== 'Backspace') return;
  e.preventDefault();
  root.querySelector(`[data-calc="${key}"]`)?.click();
}
