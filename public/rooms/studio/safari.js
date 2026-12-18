import { shelves } from '/four/content.js';
import { cover } from '../covers.js';

const artwork = {
  back: 'M15.5 4 7.5 12l8 8',
  forward: 'm8.5 4 8 8-8 8',
  home: 'M2 11 12 2.5 22 11M5 9v11a1 1 0 0 0 1 1h4v-7h4v7h4a1 1 0 0 0 1-1V9',
  tabs: 'M8 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2M5 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  share:
    'M8 9H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-2M12 15V2M7.5 6.5 12 2l4.5 4.5',
  new: 'M12 3v18M3 12h18',
  close: 'm6 6 12 12M18 6 6 18',
  video: 'M6 4Q6 2 8 3l13 8q1.6 1 0 2L8 21q-2 1-2-1Z',
  live: 'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0ZM12 2q-9 10 0 20 9-10 0-20ZM2 12h20',
  external: 'M5 19 19 5M5 5h14v14',
  check: 'M4 12l5.5 5.5L20 6',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
  fit: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
};
const glyph = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="${name === 'video' ? 'currentColor' : 'none'}" d="${artwork[name]}"/></svg>`;
const tool = (name, label, symbol = name) =>
  `<button data-sf="${name}" aria-label="${label}" title="${label}">${glyph(symbol)}</button>`;

const duration = {
  aura: '1:07',
  bot: '1:25',
  'journey-planner': '6:42',
  robot: '1:23',
  tchu: '2:28',
  arcade: '3:35',
  fingerprint: '1:14',
};
const related = {
  Personal: 'More personal projects',
  MAYA: 'More at MAYA',
  Data: 'More data projects',
  Play: 'Games & music',
  Research: 'More research',
};
const groups = Object.keys(shelves);
const projects = Object.values(shelves).flat();
const groupOf = (item) => groups.find((key) => shelves[key].includes(item));
const project = (id) => projects.find((item) => item.id === id);
const pathFor = (item) => 'projects/' + item.id;
const videos = projects.filter((item) => duration[item.id]);
const filters = {
  All: () => true,
  Videos: (item) => videos.includes(item),
  'Live demos': (item) => item.site?.[0] === 'Live demo',
  GitHub: (item) => item.link?.[0] === 'GitHub',
};
const image = (item) => `<img draggable="false" alt="" src="${cover(item)}">`;
const outbound = ([label, url]) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label === 'Watch demo' ? 'YouTube' : label}${glyph('external')}</a>`;

function card(item) {
  const time = duration[item.id];
  const badge = item.site
    ? `<span class="sf-badge">${time ? glyph('video') + time : glyph('live') + 'Live'}</span>`
    : '';
  return `<button class="sf-card" data-project="${item.id}" aria-label="${item.title}">
    <span class="sf-cover">${image(item)}${badge}</span><strong>${item.title}</strong><small>${item.company}</small>
  </button>`;
}
function playButton(item) {
  const time = duration[item.id];
  return `<button class="sf-play" data-play="${item.id}">${time ? glyph('video') + 'Watch demo' : glyph('live') + 'Open live demo'}${time ? `<small>${time}</small>` : ''}</button>`;
}
function feature(index) {
  const item = videos[index];
  return `<div class="sf-banner">
    ${image(item)}
    <div class="sf-heading">
      <span>${item.company}</span>
      <h2><button data-visit="${item.id}">${item.title}</button></h2>
      ${playButton(item)}
    </div>
    <div class="sf-pager">${tool('prev', 'Previous video', 'back')}
      ${videos.map((p, i) => `<button data-feature="${i}" aria-label="Feature ${p.title}" aria-pressed="${i === index}"></button>`).join('')}
      ${tool('next', 'Next video', 'forward')}
    </div>
  </div>`;
}
function library(page) {
  const query = page.query.trim().toLowerCase();
  const items = projects.filter(
    (item) =>
      filters[page.filter](item) &&
      [item.title, item.company, item.note, groupOf(item), item.link?.[0], item.site?.[0]]
        .join(' ')
        .toLowerCase()
        .includes(query),
  );
  return `<div class="sf-library">
    ${query || page.filter !== 'All' ? '' : feature(page.feature)}
    <div class="sf-section">
      <h3 aria-live="polite">${query ? 'Search results' : page.filter === 'All' ? 'All projects' : page.filter} <span>${items.length}</span></h3>
      <div class="sf-filters" role="group" aria-label="Filter projects">${Object.keys(filters)
        .map(
          (name) => `<button data-filter="${name}" aria-pressed="${name === page.filter}">${name}</button>`,
        )
        .join('')}</div>
    </div>
    ${
      items.length
        ? `<div class="sf-grid">${items.map(card).join('')}</div>`
        : `<div class="sf-empty">${glyph('search')}No matching projects<button data-sf="clear">Clear search</button></div>`
    }
  </div>`;
}
function detail(item) {
  const group = groupOf(item);
  return `<div class="sf-detail">
    <div class="sf-article">
      <div class="sf-art">${image(item)}${item.site ? playButton(item) : ''}</div>
      <div class="sf-info">
        <span>${item.company}</span>
        <h2>${item.title}</h2>
        <p>${item.note}</p>
        <div class="sf-links">${[item.link, item.site].filter(Boolean).map(outbound).join('')}</div>
      </div>
    </div>
    <div class="sf-section"><h3>${related[group]}</h3></div>
    <div class="sf-grid">${shelves[group]
      .filter((other) => other !== item)
      .map(card)
      .join('')}</div>
  </div>`;
}

// Each tab keeps only its lightweight page state. Video players and WebGL
// objects belong to the visible page and never keep running in another tab.
function entry(path) {
  const [, id, category] = path.split('/');
  const group = id === 'category' && groups.find((key) => key.toLowerCase() === category);
  return { path, item: project(id), query: group || '', filter: 'All', feature: 0, scroll: 0 };
}
const tabFor = (path = 'projects') => ({ entries: [entry(path)], index: 0 });
const current = (tab) => tab.entries[tab.index];

export function projectBrowser({ frame, navigate, reduced, world }) {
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
  host.innerHTML = `<div class="sf-strip" hidden></div><div class="sf-player" hidden></div><div class="sf-content"></div>`;
  const button = (name) => title.querySelector('[data-sf="' + name + '"]');
  const search = title.querySelector('input');
  const strip = host.querySelector('.sf-strip');
  const viewport = host.querySelector('.sf-content');
  const player = host.querySelector('.sf-player');
  let tab = tabFor(),
    tabs = [tab],
    overview = false,
    dispose,
    copyTimer;
  const page = () => current(tab);
  const save = () => {
    if (!overview && player.hidden) page().scroll = viewport.scrollTop;
  };

  function toolbar() {
    button('back').disabled = !overview && player.hidden && tab.index === 0;
    button('forward').disabled = overview || !player.hidden || tab.index === tab.entries.length - 1;
    const tabsButton = button('tabs');
    tabsButton.setAttribute('aria-pressed', String(overview));
    tabsButton.title = overview ? 'Hide tab overview' : 'Show all tabs';
    tabsButton.setAttribute('aria-label', tabsButton.title);
    search.placeholder =
      document.activeElement === search || overview
        ? 'Search projects'
        : !player.hidden
          ? new URL(page().item.site[1]).hostname.replace('www.', '')
          : page().item?.title || 'Search projects';
    const query = overview ? '' : page().query;
    if (search.value !== query) search.value = query;
  }

  function tabButtons() {
    return tabs
      .map((t, i) => {
        const item = current(t).item;
        return `<div class="sf-slot">
        <button class="sf-tab" data-tab="${i}" aria-pressed="${t === tab}">${item ? image(item) : overview ? image(videos[current(t).feature]) : glyph('home')}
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
    viewport.scrollTop = state.scroll;
    if (world.enabled && shelves.Personal.includes(state.item)) {
      const art = viewport.querySelector('.sf-art');
      import('./objects.js')
        .then(({ mountObject }) => {
          if (art.isConnected && world.enabled) dispose = mountObject(art, state.item, reduced);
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

  // The original dashboards have fixed-width charts. Scale the entire site
  // to fit, with an actual-size option for reading labels on small screens.
  const resize = new ResizeObserver(fitSite);
  function fitSite() {
    const site = player.querySelector('.sf-site');
    if (!site || !site.clientWidth) return;
    const zoom = player.querySelector('[data-sf=zoom]');
    const actual = site.classList.contains('sf-actual');
    const scale = Math.min(1, site.clientWidth / Number(site.dataset.width));
    zoom.hidden = scale === 1;
    zoom.title = actual ? 'Fit to window' : 'Actual size';
    zoom.setAttribute('aria-label', zoom.title);
    zoom.innerHTML = glyph(actual ? 'fit' : 'zoom');
    site.style.setProperty('--fit', actual ? '1' : String(scale));
  }
  // Use only the published demo hosts from the project catalog. Keep an
  // independent outbound link available even when a player is blocked.
  function play(item) {
    if (!item.site) return;
    if (page().item !== item) visit(pathFor(item));
    const url = new URL(item.site[1]);
    let src;
    if (url.origin === 'https://www.youtube.com') {
      const id = url.searchParams.get('v');
      if (!/^[\w-]{11}$/.test(id)) return;
      src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&autoplay=1';
    } else if (url.origin === 'https://charfimohamed.github.io') src = url.href;
    else return;
    save();
    const embed = document.createElement('iframe');
    embed.title = item.title + ' demo';
    embed.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    embed.allowFullscreen = true;
    embed.referrerPolicy = 'strict-origin-when-cross-origin';
    embed.setAttribute(
      'sandbox',
      'allow-scripts allow-forms allow-same-origin allow-presentation allow-popups',
    );
    embed.src = src;
    const video = videos.includes(item);
    player.toggleAttribute('data-video', video);
    player.innerHTML = `<div class="sf-player-bar"><button data-sf="done">${glyph('back')} Done</button><strong>${item.title}</strong>${video ? '' : tool('zoom', 'Actual size')}${outbound(item.site)}</div>`;
    player.hidden = false;
    viewport.scrollTop = 0;
    if (video) player.append(embed);
    else {
      const site = document.createElement('div');
      site.className = 'sf-site';
      site.dataset.width = item.id === 'football' ? '1400' : '860';
      player.append(site);
      fitSite();
      site.append(embed);
      resize.observe(site);
    }
    toolbar();
    player.querySelector('button').focus({ preventScroll: true });
  }
  function stop() {
    if (player.hidden) return;
    resize.disconnect();
    player.replaceChildren();
    player.hidden = true;
    viewport.scrollTop = page().scroll;
    toolbar();
  }
  function done() {
    stop();
    viewport.querySelector('.sf-play')?.focus({ preventScroll: true });
  }
  function back() {
    if (!player.hidden) done();
    else if (overview) showTabs();
    else if (page().query || page().filter !== 'All') visit('projects');
    else if (page().item) {
      if (!step(-1)) visit('projects');
    } else return false;
    return true;
  }
  async function copy(path = page().path) {
    const target = button('share');
    const url = new URL(location.href);
    url.hash = path;
    try {
      await navigator.clipboard.writeText(url.href);
      target.innerHTML = glyph('check');
      target.title = 'Link copied';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        target.innerHTML = glyph('share');
        target.title = 'Copy link';
      }, 1400);
    } catch {
      search.value = url.href;
      search.select();
    }
  }
  function filter(value) {
    if (overview || page().item || page().path !== 'projects') {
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
  function changeFeature(index) {
    const banner = viewport.querySelector('.sf-banner');
    const focused = document.activeElement.dataset.sf;
    page().feature = (index + videos.length) % videos.length;
    banner.outerHTML = feature(page().feature);
    const selector = ['next', 'prev'].includes(focused)
      ? '[data-sf=' + focused + ']'
      : '[data-feature="' + page().feature + '"]';
    viewport.querySelector(selector).focus({ preventScroll: true });
  }

  const actions = {
    back: () => {
      if (overview || !player.hidden) back();
      else step(-1);
    },
    forward: () => step(1),
    home: () => visit('projects'),
    clear: () => visit('projects'),
    new: () => visit('projects', true),
    tabs: showTabs,
    share: copy,
    done,
    zoom: () => {
      player.querySelector('.sf-site').classList.toggle('sf-actual');
      fitSite();
    },
    prev: () => changeFeature(page().feature - 1),
    next: () => changeFeature(page().feature + 1),
  };
  frame.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    const data = target.dataset;
    if (data.sf) actions[data.sf]();
    else if (data.project || data.visit)
      visit('projects/' + (data.project || data.visit), e.metaKey || e.ctrlKey);
    else if (data.play) play(project(data.play));
    else if (data.feature) changeFeature(Number(data.feature));
    else if (data.filter) {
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
    if (!player.hidden || overview || !e.key.startsWith('Arrow')) return;
    const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
    const direction = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    if (page().item && horizontal && !e.target.closest('.sf-card')) {
      const group = shelves[groupOf(page().item)];
      e.preventDefault();
      visit(pathFor(group[(group.indexOf(page().item) + direction + group.length) % group.length]));
      return;
    }
    if (e.target.closest('.sf-banner') && horizontal) {
      e.preventDefault();
      changeFeature(page().feature + direction);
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
      ...(selected.site
        ? [[selected.site[0] === 'Live demo' ? 'Open Live Demo' : 'Watch Demo', 'sf-play']]
        : []),
      [],
      ['Copy Link', 'sf-link'],
    ];
  }
  function command(name) {
    if (name === 'find') return search.select();
    if (name === 'open' || name === 'separate') return visit(pathFor(selected), name === 'separate');
    if (name === 'link') return copy(pathFor(selected));
    if (name === 'play') return play(selected);
    actions[name]?.();
  }
  return { open, back, keydown, stop, reset, context, command };
}
