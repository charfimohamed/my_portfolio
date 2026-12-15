import { shelves } from '/four/content.js';
import { cover } from '../covers.js';

export function projectLibrary({ host, icon, look, navigate, refresh, state }) {
  const button = document.createElement('button');
  button.className = 'sc-look sc-browse';
  button.innerHTML = icon('grid');
  look.after(button);
  const panel = document.createElement('section');
  panel.className = 'sc-library';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'All projects');
  host.append(panel);
  const all = [];
  let query, results, count;
  function filter() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    let n = 0;
    for (const card of all) {
      card.button.hidden = !words.every((w) => card.terms.includes(w));
      if (!card.button.hidden) n++;
    }
    for (const group of results.children) group.hidden = !group.querySelector('button:not([hidden])');
    count.textContent = n ? n + ' project' + (n === 1 ? '' : 's') : 'No matches';
    results.scrollTop = 0;
  }
  function init() {
    panel.innerHTML = `<div class="sc-filter"><span aria-live="polite"></span><label>${icon('search')}<input type="search" aria-label="Filter projects" placeholder="Search" autocomplete="off"></label></div>
      <div class="sc-groups"></div>`;
    query = panel.querySelector('input');
    count = panel.querySelector('span');
    results = panel.lastElementChild;
    for (const [group, items] of Object.entries(shelves)) {
      const section = document.createElement('div');
      section.className = 'sc-group';
      section.innerHTML = '<h3>' + group + '</h3>';
      for (const item of items) {
        const card = document.createElement('button');
        card.dataset.project = item.id;
        card.innerHTML = '<img draggable="false" alt="" src="' + cover(item) + '"><strong></strong>';
        card.lastElementChild.textContent = item.title;
        card.title = item.company;
        card.onclick = () => {
          navigate('projects/' + item.id);
          button.focus({ preventScroll: true });
        };
        section.append(card);
        all.push({
          button: card,
          terms: [group, item.id, item.title, item.company, item.note].join(' ').toLowerCase(),
        });
      }
      results.append(section);
    }
    query.oninput = filter;
    query.onkeydown = (e) => {
      if (!['Enter', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const first = results.querySelector('button:not([hidden])');
      if (e.key === 'Enter') first?.click();
      else first?.focus();
    };
    results.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const cards = all.map((c) => c.button).filter((b) => !b.hidden);
      const i = cards.indexOf(e.target);
      if (i < 0) return;
      const sign = ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 : 1;
      let target = cards[i + sign];
      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        const pos = e.target.getBoundingClientRect();
        const candidates = cards.filter((c) => (c.getBoundingClientRect().top - pos.top) * sign > 2);
        const row = (sign > 0 ? candidates[0] : candidates.at(-1))?.getBoundingClientRect();
        const score = (c) =>
          Math.abs(c.getBoundingClientRect().top - row.top) * 10 +
          Math.abs(c.getBoundingClientRect().left - pos.left);
        target = row ? candidates.sort((a, b) => score(a) - score(b))[0] : null;
      }
      if (target) target.focus();
      else if (sign < 0) query.focus();
    };
  }
  function sync() {
    panel.hidden = !state.browse;
    host.parentElement.classList.toggle('sc-browsing', state.browse);
    button.hidden = state.aura || state.wide;
    button.title = state.browse ? 'Back to project' : 'Browse all projects';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(state.browse));
    button.classList.toggle('sc-single', look.hidden);
  }
  button.onclick = () => {
    state.browse = !state.browse;
    if (state.browse) {
      if (!query) init();
      query.value = '';
      filter();
      all.forEach((card, i) => card.button.setAttribute('aria-current', String(i === state.index)));
    }
    refresh();
    if (state.browse) {
      if (matchMedia('(pointer:fine)').matches) query.focus({ preventScroll: true });
    } else button.focus({ preventScroll: true });
  };
  return { sync, close: () => button.click() };
}
