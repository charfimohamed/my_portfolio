import { shelves } from '/four/content.js';
import {
  project,
  videos,
  groupOf,
  library,
  detail,
  glyph,
  tool,
  image,
  prefs,
  persist,
  runtime,
  saveLabel,
} from './safari-library.js';
import { mountPlayer } from './safari-player.js';
const pathFor = (item) => 'projects/' + item.id;
// Each tab keeps only its lightweight page state. Video players and WebGL
// objects belong to the visible page and never keep running in another tab.
function entry(path) {
  const [, id, category] = path.split('/');
  const group = id === 'category' && Object.keys(shelves).find((key) => key.toLowerCase() === category);
  return { path, item: project(id), query: '', filter: group || 'All', scroll: 0 };
}
const tabFor = (path = 'projects') => ({ entries: [entry(path)], index: 0 });
const current = (tab) => tab.entries[tab.index];

export function projectBrowser({ frame, navigate, reduced, world, voice }) {
  const title = frame.querySelector('.mx-title');
  const host = frame.querySelector('.mx-content');
  title.querySelector('b').remove();
  title.insertAdjacentHTML(
    'beforeend',
    `
    <div class="sf-tools">${tool('back', 'Back')}${tool('forward', 'Forward')}${tool('home', 'All projects')}</div>
    <label class="sf-address">${glyph('search')}<input type="search" aria-label="Search projects" autocomplete="off" spellcheck="false" placeholder="Search projects"></label>
    <div class="sf-tools">${tool('share', 'Copy link')}${tool('new', 'New tab')}${tool('tabs', 'Show all tabs')}</div>`,
  );
  host.innerHTML = `<div class="sf-strip" hidden></div><div class="sf-content"></div>`;
  const button = (name) => title.querySelector('[data-sf="' + name + '"]');
  const search = title.querySelector('input');
  const strip = host.querySelector('.sf-strip');
  const viewport = host.querySelector('.sf-content');
  let playback;
  let tab = tabFor(),
    tabs = [tab],
    overview = false,
    dispose;
  const copyTimers = new WeakMap();
  const page = () => current(tab);
  const save = () => {
    if (!overview) page().scroll = viewport.scrollTop;
  };

  function toolbar() {
    button('back').disabled = !overview && !playback && tab.index === 0;
    button('forward').disabled = overview || tab.index === tab.entries.length - 1;
    const tabsButton = button('tabs');
    tabsButton.setAttribute('aria-pressed', String(overview));
    tabsButton.title = overview ? 'Hide tab overview' : 'Show all tabs';
    tabsButton.setAttribute('aria-label', tabsButton.title);
    search.placeholder =
      document.activeElement === search || overview
        ? 'Search projects'
        : page().item?.title || 'Search projects';
    const query = overview ? '' : page().query;
    if (search.value !== query) search.value = query;
  }

  function tabButtons() {
    return tabs
      .map((t, i) => {
        const item = current(t).item;
        return `<div class="sf-slot">
        <button class="sf-tab" data-tab="${i}" aria-pressed="${t === tab}">${item ? image(item) : overview ? image(videos[0]) : glyph('home')}
          <span>${item?.title || 'Start Page'}</span></button>
        ${tabs.length > 1 ? `<button data-close="${i}" aria-label="Close tab ${i + 1}">${glyph('close')}</button>` : ''}
      </div>`;
      })
      .join('');
  }

  function renderStrip() {
    strip.hidden = tabs.length === 1 || overview;
    strip.innerHTML = strip.hidden ? '' : tabButtons();
    const selected = strip.querySelector('[aria-pressed=true]');
    if (selected) strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
  }
  function render() {
    dirty = false;
    stop();
    dispose?.();
    dispose = undefined;
    const state = page();
    toolbar();
    renderStrip();
    if (overview) {
      viewport.innerHTML = `<div class="sf-overview"><div class="sf-section"><h3>Tabs <span>${tabs.length}</span></h3><button data-sf="new">${glyph('new')} New tab</button></div>
        <div class="sf-grid">${tabButtons()}</div></div>`;
      viewport.scrollTop = 0;
      return;
    }
    viewport.innerHTML = state.item ? detail(state.item) : library(state);
    if (!state.item) {
      layout(prefs.list);
      const active = viewport.querySelector('.sf-side [aria-pressed=true]');
      const sidebar = active.closest('nav');
      if (sidebar.scrollWidth > sidebar.clientWidth)
        sidebar.scrollLeft = active.offsetLeft - (sidebar.clientWidth - active.offsetWidth) / 2;
      else if (active.offsetTop + active.offsetHeight > sidebar.clientHeight)
        sidebar.scrollTop = active.offsetTop - 8;
    }
    viewport.scrollTop = state.scroll;
    mountArt();
  }
  function mountArt() {
    const state = page();
    if (!dispose && world.enabled && shelves.Personal.includes(state.item)) {
      const art = viewport.querySelector('.sf-art');
      import('./objects.js')
        .then(({ mountObject }) => {
          if (art.isConnected && world.enabled && !playback && !dispose)
            dispose = mountObject(art, state.item, reduced);
        })
        .catch(() => {}); // Keep the illustrated cover if WebGL is unavailable.
    }
  }

  function commit() {
    overview = false;
    navigate(page().path);
    render();
  }
  function push(path) {
    save();
    tab.index++;
    tab.entries.splice(tab.index, Infinity, entry(path));
  }
  function visit(path, newTab = false) {
    if (newTab) {
      save();
      tab = tabFor(path);
      tabs.push(tab);
    } else if (page().path !== path) push(path);
    else tab.entries[tab.index] = entry(path);
    commit();
  }
  function step(delta) {
    if (!tab.entries[tab.index + delta]) return false;
    save();
    tab.index += delta;
    commit();
    return true;
  }
  function showTabs() {
    save();
    overview = !overview;
    render();
  }
  function closeTab(index) {
    if (tabs.length === 1) return;
    save();
    const removed = tabs.splice(index, 1)[0];
    if (tab !== removed && !overview) return renderStrip();
    if (tab === removed) {
      tab = tabs[Math.min(index, tabs.length - 1)];
      navigate(page().path);
    }
    render();
  }
  function open(path, fromHistory) {
    // Within Projects, commit() sets the state before updating the desktop URL.
    if (page().path === path && viewport.firstChild) return;
    if (page().path !== path) {
      const delta = fromHistory && [-1, 1].find((d) => tab.entries[tab.index + d]?.path === path);
      if (delta) {
        save();
        tab.index += delta;
      } else push(path);
    }
    overview = false;
    render();
  }

  function layout(list) {
    prefs.list = list;
    viewport.querySelector('.sf-library').classList.toggle('sf-list', list);
    for (const b of viewport.querySelectorAll('.sf-layout button'))
      b.setAttribute('aria-pressed', String((b.dataset.sf === 'list') === list));
  }

  function toggleSaved(id, target) {
    const saved = prefs.saved;
    if (saved.includes(id)) saved.splice(saved.indexOf(id), 1);
    else saved.unshift(id);
    persist();
    if (page().filter === 'Saved') {
      save();
      render();
      return;
    }
    const on = saved.includes(id);
    target.setAttribute('aria-pressed', String(on));
    target.title = on ? 'Remove from Watch later' : 'Watch later';
    target.setAttribute('aria-label', target.title);
    target.innerHTML = target.matches('.sf-quick') ? glyph(on ? 'check' : 'clock') : saveLabel(project(id));
  }

  function theater() {
    const pane = viewport.querySelector('.sf-detail');
    const toggle = pane?.querySelector('[data-sf=theater]');
    if (!toggle) return;
    const active = pane.classList.toggle('sf-theater');
    toggle.innerHTML = glyph(active ? 'compact' : 'theater');
    toggle.title = active ? 'Default view (T)' : 'Theater mode (T)';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-pressed', String(active));
    viewport.scrollTop = 0;
  }

  function play(item) {
    if (!videos.includes(item)) return;
    // Claim the soundtrack before navigate() can play its navigation cue.
    voice.setWatching(true);
    try {
      const wide = !!viewport.querySelector('.sf-theater');
      const fromFeed = page().item !== item;
      if (fromFeed) visit(pathFor(item));
      if (playback) return;
      const player = viewport.querySelector('.sf-player');
      const art = viewport.querySelector('.sf-art');
      viewport.scrollTop = 0;
      art.hidden = true;
      player.hidden = false;
      const playerHandle = mountPlayer(player, item);
      playback = { ...playerHandle, player, art, fromFeed };
      if (wide && fromFeed) theater();
      toolbar();
      const focus = player.firstElementChild;
      focus.focus({ preventScroll: true });
    } finally {
      if (!playback) voice.setWatching(false);
    }
  }
  function stop() {
    if (!playback) return;
    const { player, art, dispose: destroy } = playback;
    playback = undefined;
    destroy();
    player.replaceChildren();
    player.hidden = true;
    art.hidden = false;
    mountArt();
    // Next-up navigation can mount a replacement in the very same event.
    queueMicrotask(() => {
      if (!playback) voice.setWatching(false);
    });
    toolbar();
  }
  function done() {
    stop();
    viewport.querySelector('.sf-play')?.focus({ preventScroll: true });
  }
  function back() {
    if (viewport.querySelector('.sf-theater')) theater();
    else if (playback && !playback.fromFeed) done();
    else if (overview) showTabs();
    else if (page().query || page().filter !== 'All') visit('projects');
    else if (page().item) {
      if (!step(-1)) visit('projects');
    } else return false;
    return true;
  }
  async function copy(path = page().path, target = button('share')) {
    const url = new URL(location.href);
    url.hash = path;
    try {
      await navigator.clipboard.writeText(url.href);
      const old = target.dataset.sf === 'copy' ? glyph('share') + '<span>Share</span>' : glyph('share');
      target.innerHTML = glyph('check') + (target.dataset.sf === 'copy' ? '<span>Copied</span>' : '');
      target.title = 'Link copied';
      clearTimeout(copyTimers.get(target));
      copyTimers.set(
        target,
        setTimeout(() => {
          target.innerHTML = old;
          target.title = 'Copy link';
        }, 1400),
      );
    } catch {
      search.value = url.href;
      search.select();
    }
  }
  function filter(value) {
    if (
      overview ||
      page().item ||
      (page().path !== 'projects' && !page().path.startsWith('projects/category/'))
    ) {
      push('projects');
      overview = false;
      navigate('projects');
    }
    page().query = value;
    page().scroll = 0;
    render();
  }
  search.onfocus = () => {
    search.placeholder = 'Search projects';
  };
  search.onblur = toolbar;
  search.oninput = () => filter(search.value);
  search.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (search.value) filter('');
      search.blur();
    } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
      const match = viewport.querySelector('.sf-library .sf-card');
      if (!match) return;
      e.preventDefault();
      if (e.key === 'Enter') {
        search.blur();
        match.click();
      } else match.focus();
    }
  };
  const actions = {
    back: () => {
      if (overview || playback) back();
      else step(-1);
    },
    forward: () => step(1),
    home: () => visit('projects'),
    clear: () => visit('projects'),
    new: () => visit('projects', true),
    tabs: showTabs,
    share: copy,
    done,
    theater,
    copy: () => copy(page().path, viewport.querySelector('[data-sf=copy]')),
    grid: () => {
      layout(false);
      persist();
    },
    list: () => {
      layout(true);
      persist();
    },
  };
  frame.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    const data = target.dataset;
    if (data.sf) actions[data.sf]();
    else if (data.save) toggleSaved(data.save, target);
    else if (data.project) {
      const item = project(data.project);
      const newTab = e.ctrlKey || e.metaKey;
      const start = target.matches('.sf-suggestion') || e.target.closest('.sf-cover');
      if (!newTab && start && runtime(item)) play(item);
      else visit(pathFor(item), newTab);
    } else if (data.play) play(project(data.play));
    else if (data.filter) {
      const path = ['MAYA', 'EPFL'].includes(data.filter)
        ? 'projects/category/' + data.filter.toLowerCase()
        : 'projects';
      if (page().path !== path) {
        const query = page().query;
        push(path);
        page().query = query;
        navigate(path);
      }
      page().filter = data.filter;
      page().scroll = 0;
      render();
      viewport.querySelector('[aria-pressed=true][data-filter]').focus({ preventScroll: true });
    } else if (data.tab) {
      save();
      if (tab === tabs[Number(data.tab)] && !overview) return;
      tab = tabs[Number(data.tab)];
      commit();
    } else if (data.close) closeTab(Number(data.close));
  });
  frame.addEventListener('auxclick', (e) => {
    const card = e.target.closest('[data-project]');
    if (e.button === 1 && card) visit('projects/' + card.dataset.project, true);
  });
  function keydown(e) {
    if (overview || e.target.closest('input,textarea,[contenteditable=true]')) return;
    if (e.key.toLowerCase() === 't' && page().item && runtime(page().item)) {
      e.preventDefault();
      theater();
      return;
    }
    if (playback) return playback.keydown?.(e);
    if (!e.key.startsWith('Arrow')) return;
    const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
    const direction = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    if (page().item && horizontal && !e.target.closest('.sf-card')) {
      const group = shelves[groupOf(page().item)];
      e.preventDefault();
      visit(pathFor(group[(group.indexOf(page().item) + direction + group.length) % group.length]));
      return;
    }
    const grid = viewport.querySelector('.sf-grid');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('.sf-card')];
    const index = cards.indexOf(document.activeElement);
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const next = index < 0 ? 0 : index + (horizontal ? 1 : columns) * direction;
    e.preventDefault();
    cards[next]?.focus();
  }

  // A movie watched on the nearby iPhone can update this library while
  // the Mac is suspended. Reconcile it once on return, never mid-playback.
  let dirty = false;
  window.addEventListener('studio-library', () => {
    if (document.body.dataset.mode === 'phone') dirty = true;
  });
  function refresh() {
    if (!dirty || !viewport.firstChild || playback) return;
    save();
    render();
  }
  const root = frame.closest('#mac');
  const visibility = new MutationObserver(() => {
    if (frame.hidden || frame.classList.contains('mx-back') || root.classList.contains('ms-open')) stop();
  });
  visibility.observe(frame, { attributeFilter: ['class', 'hidden'] });
  visibility.observe(root, { attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);
  function reset() {
    stop();
    dispose?.();
    dispose = undefined;
    tab = tabFor();
    tabs = [tab];
    overview = false;
    viewport.replaceChildren();
    strip.replaceChildren();
    strip.hidden = true;
    toolbar();
  }
  let selected;
  function context(id) {
    selected = project(id);
    return [
      ['Open', 'sf-open'],
      ['Open in New Tab', 'sf-separate'],
      ...(runtime(selected) ? [['Watch Demo', 'sf-play']] : []),
      [],
      ['Copy Link', 'sf-link'],
    ];
  }
  function command(name) {
    if (name === 'find') {
      search.focus();
      return search.select();
    }
    if (name === 'open' || name === 'separate') return visit(pathFor(selected), name === 'separate');
    if (name === 'link') return copy(pathFor(selected));
    if (name === 'play') return play(selected);
    actions[name]?.();
  }
  return { open, back, keydown, stop, reset, context, command, refresh };
}
