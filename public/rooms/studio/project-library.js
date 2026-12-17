import { shelves } from '/four/content.js';
import { cover } from '../covers.js';

const groups = ['All', ...Object.keys(shelves)];
const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function projectLibrary({ host, icon, look, navigate, refresh, state }) {
  const button = document.createElement('button');
  button.className = 'sc-look sc-browse';
  button.setAttribute('aria-controls', 'project-library');
  look.after(button);
  const panel = document.createElement('section');
  panel.id = 'project-library';
  panel.className = 'sc-library';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'All projects');
  host.append(panel);
  const cards = [];
  let category = 'All',
    tabs,
    picker,
    query,
    results,
    count,
    empty,
    returnTo;

  function filter() {
    const text = normalize(query.value);
    const words = text.split(/\s+/);
    let n = 0;
    for (const card of cards) {
      const match =
        (category === 'All' || card.group === category) && words.every((w) => card.terms.includes(w));
      card.button.hidden = !match;
      if (match) n++;
    }
    for (const group of results.children) group.hidden = !group.querySelector('button:not([hidden])');
    // A search is one continuous grid, even across categories with a single hit.
    results.classList.toggle('sc-matches', !!text);
    count.textContent = n + (n === 1 ? ' project' : ' projects');
    empty.hidden = n > 0;
    results.hidden = !n;
    results.scrollTop = 0;
    returnTo = null;
  }

  function select(group) {
    category = picker.value = group;
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.textContent === group));
    filter();
  }

  function init() {
    panel.innerHTML = `<div class="sc-filter">
      <div class="sc-sections" role="group" aria-label="Filter by category">
        ${groups.map((name) => '<button>' + name + '</button>').join('')}
      </div>
      <select aria-label="Filter by category">${groups.map((name) => '<option>' + name + '</option>').join('')}</select>
      <span role="status"></span>
      <label>${icon('search')}<input type="search" aria-label="Filter projects" placeholder="Search projects" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
    </div>
    <div class="sc-groups"></div>
    <div class="sc-no-results" hidden>
      ${icon('search')}<strong>No projects found</strong><button>Clear filters</button>
    </div>`;
    query = panel.querySelector('input');
    tabs = panel.querySelectorAll('.sc-sections button');
    picker = panel.querySelector('select');
    count = panel.querySelector('[role=status]');
    results = panel.querySelector('.sc-groups');
    empty = panel.querySelector('.sc-no-results');
    for (const [group, items] of Object.entries(shelves)) {
      const section = document.createElement('div');
      section.className = 'sc-group';
      section.innerHTML = '<h3>' + group + '</h3>';
      for (const item of items) {
        const card = document.createElement('button');
        card.dataset.project = item.id;
        card.innerHTML = '<img draggable="false" alt=""><strong></strong><small></small>';
        card.firstElementChild.src = cover(item);
        card.querySelector('strong').textContent = item.title;
        card.lastElementChild.textContent = item.company;
        card.onclick = () => {
          returnTo = card;
          navigate('projects/' + item.id);
          button.focus({ preventScroll: true });
        };
        section.append(card);
        cards.push({
          button: card,
          group,
          terms: normalize([group, item.id, item.title, item.company, item.note].join(' ')),
        });
      }
      results.append(section);
    }
    tabs.forEach((tab, i) => {
      tab.onclick = () => select(groups[i]);
      tab.onkeydown = (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const next = (i + (e.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
        tabs[next].focus();
        select(groups[next]);
      };
    });
    picker.onchange = () => select(picker.value);
    empty.querySelector('button').onclick = () => {
      query.value = '';
      select('All');
      query.focus();
    };
    query.oninput = filter;
    query.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && query.value) {
        e.preventDefault();
        query.value = '';
        return filter();
      }
      if (!['Enter', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const first = results.querySelector('button:not([hidden])');
      if (e.key === 'Enter') first?.click();
      else first?.focus();
    };
    results.onkeydown = move;
    select('All');
  }

  function move(e) {
    if (!e.key.startsWith('Arrow') && !['Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const visible = [...results.querySelectorAll('button:not([hidden])')];
    const i = visible.indexOf(e.target);
    if (i < 0) return;
    const sign = ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1;
    let target = visible[i + sign];
    if (e.key === 'Home') target = visible[0];
    if (e.key === 'End') target = visible.at(-1);
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      // Match the closest column on the adjacent row, including partial rows
      // and the first card after a group heading.
      const current = e.target.getBoundingClientRect();
      const rows = visible
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => (rect.top - current.top) * sign > 2);
      const row = sign > 0 ? rows[0] : rows.at(-1);
      const distance = ({ rect }) => Math.abs(rect.left - current.left);
      target = rows
        .filter(({ rect }) => rect.top === row.rect.top)
        .sort((a, b) => distance(a) - distance(b))[0]?.el;
    }
    if (target) target.focus();
    else if (sign < 0) query.focus();
  }

  function sync() {
    panel.hidden = !state.browse;
    host.parentElement.classList.toggle('sc-browsing', state.browse);
    button.hidden = state.wide;
    button.title = state.browse ? 'Back to project' : 'Browse all projects';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(state.browse));
    button.classList.toggle('sc-single', look.hidden);
    button.innerHTML = state.browse
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg><span>Back</span>'
      : icon('grid') + '<span>All projects</span>';
  }
  button.onclick = () => {
    state.browse = !state.browse;
    if (state.browse) {
      if (!query) init();
      cards.forEach((card, i) => card.button.setAttribute('aria-current', String(i === state.index)));
    }
    refresh();
    if (!state.browse) button.focus({ preventScroll: true });
    else if (returnTo) returnTo.focus({ preventScroll: true });
    else if (matchMedia('(pointer:fine)').matches) query.focus({ preventScroll: true });
  };
  return { sync, close: () => button.click() };
}
