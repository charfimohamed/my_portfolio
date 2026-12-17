import { cover } from '../covers.js';

const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Build the index once. Only the highlighted result needs a full-size preview.
export function spotlight(root, collections, label, navigate, openKeys) {
  const dialog = root.querySelector('.mc-search');
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.mc-results');
  const inspector = document.createElement('div');
  inspector.className = 'ms-inspector';
  dialog.append(inspector);
  const index = [];
  const aliases = {
    finder: 'Finder Applications',
    projects: 'Safari videos live demos',
    resume: 'CV Preview curriculum vitae',
    settings: 'System Settings wallpaper',
    developer: '3D model inspect wireframe',
    about: 'Notes biography Mohamed Charfi',
    contact: 'Mail email',
  };
  function add(key, title, kind, path, item, n) {
    const text = [title, key, aliases[key], item?.id, item?.company, item?.note, item?.when].join(' ');
    index.push({ key, title, kind, path, item, n, name: normalize(title), text: normalize(text) });
  }
  for (const key of [
    'projects',
    'experience',
    'education',
    'about',
    'contact',
    'resume',
    'finder',
    'settings',
    'terminal',
    'developer',
  ])
    add(key, key === 'finder' ? 'Finder' : label[key], key === 'resume' ? 'PDF' : 'Application', key);
  for (const [key, items] of Object.entries(collections)) {
    items.forEach((entry, i) =>
      add(key, entry.title, label[key], key + '/' + (key === 'projects' ? entry.id : i + 1), entry, i),
    );
  }
  let hits = [],
    selected = 0;
  function art(key) {
    return root
      .querySelector(
        key === 'developer' ? '.mc-bar [data-action=developer] svg' : '[data-app=' + key + '] img',
      )
      .cloneNode(true);
  }
  function show(n) {
    if (!hits.length) return;
    const rows = results.children;
    rows[selected]?.classList.remove('mc-hit');
    selected = (n + rows.length) % rows.length;
    const row = rows[selected];
    row.classList.add('mc-hit');
    input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({ block: 'nearest' });
    const { item, key, title, kind, n: number, path } = hits[selected];
    const detail = document.createElement('button');
    detail.type = 'button';
    detail.title = 'Open ' + title;
    detail.onclick = () => navigate(path);
    const image = item ? new Image() : art(key);
    if (item) {
      image.src =
        key === 'projects'
          ? cover(item)
          : '/rooms/studio/' + key + (number ? '-' + (number + 1) : '') + '.jpg';
      image.className = 'ms-cover';
      image.alt = '';
    }
    const name = document.createElement('strong');
    name.textContent = title;
    const meta = document.createElement('span');
    meta.textContent = item
      ? [item.company, item.when].filter(Boolean).join(' · ')
      : key === 'resume'
        ? 'PDF document · 2 pages'
        : kind;
    detail.append(image, name, meta);
    if (item?.note) {
      const note = document.createElement('p');
      note.textContent = item.note;
      detail.append(note);
    }
    inspector.replaceChildren(detail);
  }
  function search() {
    const phrase = normalize(input.value.trim());
    const words = phrase.split(/\s+/);
    const recent = openKeys();
    const score = (entry) => {
      if (!phrase) return recent.includes(entry.key) ? 100 - recent.indexOf(entry.key) : 0;
      if (entry.name === phrase) return 10;
      if (entry.name.startsWith(phrase)) return 8;
      if (entry.name.includes(phrase)) return 6;
      if (words.every((word) => entry.name.includes(word))) return 4;
      return entry.item ? 1 : 2;
    };
    hits = index
      .filter((e) => (!e.item || phrase) && words.every((w) => e.text.includes(w)))
      .sort((a, b) => score(b) - score(a));
    selected = 0;
    input.removeAttribute('aria-activedescendant');
    results.replaceChildren(
      ...hits.map((entry, i) => {
        const row = document.createElement('button');
        row.id = 'ms-result-' + i;
        const text = document.createElement('span');
        text.textContent = entry.title;
        const kind = document.createElement('small');
        kind.textContent = entry.kind;
        row.append(art(entry.key), text, kind);
        row.onclick = () => navigate(entry.path);
        row.onfocus = () => show(i);
        return row;
      }),
    );
    dialog.classList.toggle('ms-empty', !hits.length);
    if (!hits.length) {
      inspector.replaceChildren();
      results.textContent = 'No results for “' + input.value.trim() + '”';
    } else show(0);
  }
  input.oninput = search;
  return (direction) => show(selected + direction);
}
