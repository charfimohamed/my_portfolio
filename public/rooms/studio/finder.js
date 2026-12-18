import { appIcons } from './app-icons.js';
import { cover } from '../covers.js';

const places = {
  recents: 'Recents',
  applications: 'Applications',
  desktop: 'Desktop',
  documents: 'Documents',
};
const symbols = {
  recents: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  desktop: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20"/>',
  applications: '<path d="M10 3l10 17M14 3 7.4 14M5.8 17l-1.7 3M2 14h11M17 14h5" stroke-width="2.6"/>',
  documents: '<path d="M5 2h9l5 5v15H5ZM14 2v5h5M9 12h6M9 16h6"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  forward: '<path d="m9 5 7 7-7 7"/>',
  pane: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M14 4v16"/>',
};
const picture = (id, item) =>
  item.project
    ? cover(item.project)
    : id === 'projects'
      ? cover({ id: 'aura' })
      : id === 'resume'
        ? item.icon
        : '/rooms/studio/' + id + '.jpg';
const symbol = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + symbols[name] + '</svg>';
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function finderLayout(icon, tools) {
  return `
    <aside class="mc-side" aria-label="Finder sidebar">
      <div class="mc-sub">Favorites</div>
      ${Object.entries(places)
        .map(([id, name]) => '<button data-location="' + id + '">' + symbol(id) + name + '</button>')
        .join('')}
      <div class="mc-sub">Shortcuts</div>
      <button data-action="about">${icon('person')}About me</button>
      <button data-action="resume">${icon('file')}Résumé</button>
      <button data-action="contact">${icon('mail')}Contact</button>
    </aside>
    <div class="mc-toolbar" data-drag>
      ${tools('side', 'Toggle sidebar', 'sidebar')}
      <span class="fn-group fn-history">
        <button data-visit="back" title="Back" aria-label="Back">${symbol('back')}</button>
        <button data-visit="forward" title="Forward" aria-label="Forward">${symbol('forward')}</button>
      </span>
      <b>Applications</b><span class="mc-space"></span>
      <span class="fn-group fn-view">
        ${tools('grid', 'Show icons', 'grid')}${tools('list', 'Show list', 'list')}
      </span>
      ${tools('preview', 'Quick Look (Space)', 'eye')}
      <button class="fn-inspect" aria-label="Preview pane" aria-pressed="true" title="Hide preview pane">${symbol('pane')}</button>
      <button class="fn-find" aria-label="Search Finder" title="Search Finder">${icon('search')}</button>
      <label class="fn-query">${icon('search')}
        <input type="search" placeholder="Search" aria-label="Search this Mac" autocomplete="off">
        <button title="Done" aria-label="Done searching">${icon('close')}</button>
      </label>
    </div>
    <div class="mc-grid" aria-label="Finder items">
      <div class="mc-head">
        <button data-sort="title">Name</button><button data-sort="kind">Kind</button>
      </div>
      <div class="fn-items"></div>
      <div class="fn-empty" hidden></div>
    </div>
    <aside class="fn-info" aria-label="Preview">
      <button class="fn-picture"><img loading="lazy" alt="" draggable="false"></button>
      <div class="fn-description">
        <strong></strong>
        <span></span>
        <p></p>
        <button class="fn-open">Open</button>
      </div>
    </aside>
    <div class="mc-status">
      <span class="mc-tip" role="status"></span>
      <input type="range" min="42" max="100" value="70" aria-label="Finder icon size">
    </div>`;
}

export function mountFinder(win, projects, label, open) {
  const $ = (s) => win.querySelector(s);
  const grid = $('.mc-grid'),
    rows = $('.fn-items'),
    input = $('.fn-query input');
  const entries = new Map();
  const descriptions = {
    education: 'Two degrees at EPFL and a year in Denmark.',
    experience: 'From teaching Java at EPFL to building investor tools at MAYA.',
    projects: projects.length + ' projects, including the apps I built for myself.',
  };
  const apps = Object.keys(appIcons);
  for (const key of apps) entries.set(key, { title: label[key], kind: 'Application', icon: appIcons[key] });
  entries.set('resume', { title: label.resume, kind: 'PDF document', icon: '/rooms/studio/resume-1.svg' });
  const documents = ['resume'];
  for (const project of projects) {
    const key = 'projects/' + project.id;
    entries.set(key, { title: project.title, kind: 'Project', project });
    documents.push(key);
  }
  const sources = { applications: apps, desktop: [...apps, 'resume'], documents, recents: [] };
  let history = ['applications'],
    cursor = 0,
    key = null,
    items = [],
    sort = 'title',
    order = 1;
  const place = () => history[cursor];
  const selectedRow = () => rows.querySelector('[aria-pressed=true]');
  const list = () => win.classList.contains('mc-list');
  const compact = () => win.clientWidth < 635;
  const inspect = $('.fn-inspect');
  const info = $('.fn-info');
  function updateInfo() {
    const id = key || items[0];
    win.classList.toggle('fn-show-info', !!id && inspect.getAttribute('aria-pressed') === 'true');
    if (!id || info.dataset.id === id) return;
    info.dataset.id = id;
    info.scrollTop = 0;
    const item = entries.get(id);
    $('.fn-picture img').src = picture(id, item);
    $('.fn-description strong').textContent = item.title;
    $('.fn-description span').textContent = item.project?.company || item.kind;
    $('.fn-description p').textContent = item.project?.note || descriptions[id] || '';
    $('.fn-picture').setAttribute('aria-label', 'Quick Look “' + item.title + '”');
    $('.fn-open').setAttribute('aria-label', 'Open ' + item.title);
  }
  inspect.onclick = () => {
    const enabled = inspect.getAttribute('aria-pressed') !== 'true';
    inspect.setAttribute('aria-pressed', String(enabled));
    inspect.title = enabled ? 'Hide preview pane' : 'Show preview pane';
    updateInfo();
    selectedRow()?.scrollIntoView({ block: 'nearest' });
  };
  $('.fn-picture').onclick = () => {
    select(info.dataset.id);
    $('[data-action=preview]').click();
  };
  $('.fn-open').onclick = () => {
    select(info.dataset.id);
    open();
  };
  function select(id, focus = false) {
    key = id;
    selectedRow()?.setAttribute('aria-pressed', 'false');
    if (key) {
      const row = rows.children[items.indexOf(key)];
      if (!row) return select(null);
      row.setAttribute('aria-pressed', 'true');
      if (focus) row.focus({ preventScroll: true });
      row.scrollIntoView({ block: 'nearest' });
    }
    const total = items.length + (items.length === 1 ? ' item' : ' items');
    $('.mc-tip').textContent = key ? '1 of ' + total + ' selected' : total;
    $('[data-action=preview]').disabled = !key;
    updateInfo();
  }
  function row(id) {
    const item = entries.get(id);
    const button = document.createElement('button');
    button.className = 'mc-item';
    button.dataset.room = id;
    button.setAttribute('aria-pressed', 'false');
    button.title = item.title;
    button.innerHTML =
      '<img class="mc-app-icon" alt="" draggable="false"><span class="mc-label"></span><span class="mc-kind"></span>';
    const img = button.firstElementChild;
    if (item.project) img.classList.add('fn-cover');
    img.src = item.icon || cover(item.project);
    button.children[1].textContent = item.title;
    button.children[2].textContent = item.kind;
    return button;
  }
  function render(keep = false) {
    const query = fold(input.value.trim());
    const words = query.split(/\s+/);
    items = query
      ? Array.from(entries.keys()).filter((id) => {
          const item = entries.get(id);
          const haystack = fold(
            [id, item.title, item.kind, item.project?.company, item.project?.note].join(' '),
          );
          return words.every((term) => haystack.includes(term));
        })
      : sources[place()].slice();
    const recent = !query && place() === 'recents';
    win.classList.toggle('fn-apps', !query && place() === 'applications');
    if (!recent || sort) {
      const field = sort || 'title';
      items.sort((a, b) => {
        const x = entries.get(a),
          y = entries.get(b);
        return order * (x[field].localeCompare(y[field]) || x.title.localeCompare(y.title));
      });
    }
    win.querySelectorAll('[data-sort]').forEach((b) => {
      const active = b.dataset.sort === (sort || (!recent && 'title'));
      if (active) b.dataset.order = order > 0 ? 'ascending' : 'descending';
      else delete b.dataset.order;
      b.setAttribute('aria-label', active ? b.textContent + ', ' + b.dataset.order : b.textContent);
    });
    win.querySelectorAll('[data-location]').forEach((b) => {
      if (b.dataset.location === place() && !query) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $('.mc-toolbar b').textContent = query ? 'This Mac' : places[place()];
    $('[data-visit=back]').disabled = !cursor && !query;
    $('[data-visit=forward]').disabled = cursor === history.length - 1;
    rows.replaceChildren(...items.map(row));
    $('.fn-empty').hidden = !!items.length;
    $('.fn-empty').textContent = query ? 'No matching items' : 'No recent items';
    if (!keep) grid.scrollTop = 0;
    select(keep && items.includes(key) ? key : null);
  }
  function view(isList) {
    win.classList.toggle('mc-list', isList);
    $('[data-action=grid]').setAttribute('aria-pressed', String(!isList));
    $('[data-action=list]').setAttribute('aria-pressed', String(isList));
    if (key) selectedRow().scrollIntoView({ block: 'nearest' });
  }
  function done() {
    input.value = '';
    win.classList.remove('fn-searching', 'fn-browse');
    input.blur();
  }
  function visit(i) {
    if (i < 0 || i >= history.length) return;
    done();
    cursor = i;
    sort = place() === 'recents' ? null : 'title';
    order = 1;
    render();
  }
  function go(id) {
    if (!Object.hasOwn(places, id)) return;
    if (id === place()) return visit(cursor);
    history.splice(cursor + 1, Infinity, id);
    visit(cursor + 1);
  }
  const back = () => visit(input.value ? cursor : cursor - 1);
  const forward = () => visit(cursor + 1);
  function sidebar() {
    if (compact()) {
      if (win.classList.contains('fn-searching')) visit(cursor);
      win.classList.toggle('fn-browse');
    } else win.classList.toggle('mc-no-side');
  }
  function search() {
    win.classList.remove('fn-browse');
    win.classList.add('fn-searching');
    input.focus();
    input.select();
  }
  function step(direction, focus) {
    if (!items.length) return;
    const cols = list() || !focus ? 1 : getComputedStyle(rows).gridTemplateColumns.split(' ').length;
    const delta = { ArrowDown: cols, ArrowRight: 1, ArrowUp: -cols, ArrowLeft: -1 }[direction];
    const next = key ? items.indexOf(key) + delta : delta < 0 ? items.length - 1 : 0;
    select(items[Math.max(0, Math.min(items.length - 1, next))], focus);
  }
  $('.fn-find').onclick = search;
  $('.fn-query button').onclick = () => visit(cursor);
  input.oninput = () => render();
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && items.length) {
      e.preventDefault();
      select(items[0]);
      open();
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      step(e.key, true);
    }
  };
  $('[data-visit=back]').onclick = back;
  $('[data-visit=forward]').onclick = forward;
  $('.mc-side').onclick = (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.location) go(button.dataset.location);
    else win.classList.remove('fn-browse');
  };
  $('.mc-head').onclick = (e) => {
    const field = e.target.dataset.sort;
    if (!field) return;
    order = sort === field ? -order : 1;
    sort = field;
    render(true);
  };
  $('.mc-status input').oninput = (e) => win.style.setProperty('--fn-icon-size', e.target.value + 'px');
  win.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.mc-side,[data-action=side]')) win.classList.remove('fn-browse');
  });
  function reset() {
    history = ['applications'];
    win.classList.remove('mc-no-side');
    view(false);
    visit(0);
  }
  reset();
  return {
    go,
    back,
    forward,
    search,
    list,
    view,
    step,
    sidebar,
    reset,
    select,
    selected: () => key,
    source: () => selectedRow()?.firstElementChild,
    clear: () => select(null),
    entry: (id) => entries.get(id),
    escape() {
      if (win.classList.contains('fn-browse')) win.classList.remove('fn-browse');
      else if (key) select(null);
      else if (win.classList.contains('fn-searching')) visit(cursor);
      else return false;
      return true;
    },
    record(path) {
      const id = entries.has(path) ? path : path.split('/')[0];
      if (!entries.has(id) || id === sources.recents[0]) return;
      sources.recents = [id, ...sources.recents.filter((k) => k !== id)];
      if (place() === 'recents' && !input.value) render(true);
    },
    preview(dialog, id) {
      const item = entries.get(id);
      const img = dialog.querySelector(':scope > img');
      const titleIcon = dialog.querySelector('.mc-preview-title img');
      dialog.querySelector('b').textContent = item.title;
      titleIcon.hidden = id === 'resume';
      titleIcon.src = item.project ? appIcons.projects : item.icon;
      img.src = picture(id, item);
      img.alt = id === 'resume' ? 'First page of Mohamed’s résumé' : item.title;
      img.classList.toggle('df-pdf', id === 'resume');
      const info = dialog.querySelector('.fn-details');
      info.hidden = !item.project;
      info.textContent = item.project?.note || '';
    },
  };
}
