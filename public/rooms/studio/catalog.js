import { demoLabel, projectDemos } from './demos.js';
import { projectLibrary } from './project-library.js';
import { shelves } from '/four/content.js';
import { cover } from '../covers.js';
import { roomNames } from '/scripts/room/works.js';

const groups = Object.keys(shelves);
const degrees = ['Master’s', 'Bachelor’s', 'Exchange'];
const stops = ['MAYA', 'AMLD', 'PMI', 'DNEXT', 'EPFL', 'ST2i'];
const wrap = (n, length) => (n + length) % length;

export function createCatalog({ windows, collections, navigate, icon, reduced, world, voice }) {
  const apps = {};
  for (const key of roomNames) {
    const host = windows.content(key);
    const projects = key === 'projects';
    const education = key === 'education';
    const title = host.previousElementSibling;
    const look = document.createElement('button');
    look.className = 'sc-look';
    look.innerHTML = icon('eye');
    title.append(look);
    const items = collections[key];
    host.innerHTML = `<div class="sc-world"></div>
      <div class="sc-layer">
        <div class="sc-body"><div class="sc-copy" aria-live="polite" aria-atomic="true">
          <div class="sc-meta"></div><h2></h2><p></p><div class="sc-links"></div>
        </div></div>
        <div class="sc-index">
          ${projects ? '<div class="sc-collections" role="group" aria-label="Project category">' + groups.map((g) => '<button data-shelf="' + g + '">' + g + '</button>').join('') + '</div>' : ''}
          <div class="sc-choices" role="group" aria-label="${projects ? 'Projects' : education ? 'Studies' : 'Employers'}"></div>
        </div>
      </div>
      ${projects ? '<button class="mg-light" hidden></button><button class="mg-inspect" hidden>Back to projects</button>' : ''}`;
    const $ = (s) => host.querySelector(s);
    const viewport = $('.sc-world'),
      layer = $('.sc-layer'),
      choices = $('.sc-choices'),
      copy = $('.sc-copy'),
      lamp = $('.mg-light'),
      back = $('.mg-inspect');
    const state = {
      view: key,
      tour: true,
      browse: false,
      demo: false,
      count: items.length,
      index: 0,
      shift: roomNames.indexOf(key) - 1,
      lit: true,
      wide: false,
      expanded: false,
      aura: false,
      travel: 0,
      flight: null,
    };
    let group = -1,
      viewed,
      timer,
      free = false;
    const active = () => (projects ? shelves[groups[group]] : items);
    const pathFor = (i) => key + '/' + (projects ? active()[i].id : i + 1);
    const chooseGroup = (g) => navigate('projects/category/' + groups[g].toLowerCase());
    const categories = [...host.querySelectorAll('[data-shelf]')];
    categories.forEach((b, i) => (b.onclick = () => chooseGroup(i)));

    function renderChoices() {
      categories.forEach((b, i) => b.setAttribute('aria-pressed', String(group === i)));
      choices.replaceChildren(
        ...active().map((item, i) => {
          const btn = document.createElement('button');
          btn.dataset.file = item.id || i + 1;
          if (projects) {
            btn.title = item.title;
            btn.setAttribute('aria-label', item.title);
            btn.innerHTML =
              '<img draggable="false" alt="" src="' + cover(item) + '"><span>' + item.title + '</span>';
          } else {
            btn.innerHTML =
              '<span>' + (education ? degrees[i] : stops[i]) + '</span><small>' + item.when + '</small>';
            btn.title = item.title;
            btn.setAttribute('aria-label', (education ? degrees[i] + ' · ' : '') + item.title + ', ' + item.when);
          }
          btn.onclick = () => navigate(pathFor(i));
          return btn;
        }),
      );
    }

    function describe(item) {
      const job = key === 'experience';
      const [role, city] = item.company.split(' · ');
      $('.sc-meta').textContent = job ? item.title + ' · ' + city : item.company;
      $('h2').textContent = job ? role : item.title;
      $('p').textContent = item.note;
      const links = $('.sc-links');
      links.replaceChildren();
      for (const [text, href] of [item.link, item.site].filter(Boolean)) {
        const demo = href === '#lab';
        if (demo && !world.enabled) continue;
        const link = document.createElement('a');
        link.textContent = demo ? 'Try the lamp' : text;
        link.href = demo ? '#projects/aura/lamp' : href;
        if (href.startsWith('#')) {
          link.onclick = (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            navigate(link.hash.slice(1));
          };
          link.insertAdjacentHTML('beforeend', icon('arrow'));
        } else {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.insertAdjacentHTML(
            'beforeend',
            '<svg viewBox="0 0 16 16" aria-hidden="true"><use href="#external"/></svg>',
          );
        }
        links.append(link);
      }
      if (projects && demoLabel(item.id)) {
        const trial = document.createElement('a');
        trial.href = '#projects/' + item.id + '/demo';
        trial.className = 'sc-demo';
        trial.innerHTML = demoLabel(item.id) + icon('arrow');
        trial.onclick = (e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          navigate(trial.hash.slice(1));
        };
        links.prepend(trial);
      }
      $('.sc-body').scrollTop = 0;
      if (!reduced.matches) {
        copy.getAnimations().forEach((a) => a.cancel());
        copy.animate(
          [
            { opacity: 0, translate: '0 8px' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 320, easing: 'ease-out' },
        );
      }
    }

    const library = projects && projectLibrary({ host, icon, look, navigate, refresh, state });
    const demos = projects && projectDemos({ host, title, navigate, voice, state, reduced });
    function refresh() {
      if (!world.enabled) {
        // A static scene must still show the selected school or employer.
        const frame = projects || !state.index ? '' : '-' + (state.index + 1);
        viewport.style.backgroundImage = 'url(/rooms/studio/' + key + frame + '.jpg)';
        if (state.aura) state.wide = state.expanded = state.aura = false;
        free = false;
        state.flight = null;
      }
      if (world.enabled) viewport.style.removeProperty('background-image');
      state.wide = free;
      look.hidden = !world.enabled || state.aura || state.browse || state.demo;
      look.title = free ? 'Show details' : 'Look around';
      look.setAttribute('aria-label', look.title);
      look.setAttribute('aria-pressed', String(free));
      layer.inert = free || state.aura || state.browse || state.demo;
      layer.classList.toggle('sc-away', layer.inert);
      if (projects) {
        library.sync();
        if (state.demo) title.querySelector('.sc-browse').hidden = true;
        demos.show(state.demo ? viewed : null);
        lamp.hidden = back.hidden = !state.aura;
        lamp.setAttribute('aria-label', state.lit ? 'Turn off the table lamp' : 'Turn on the table lamp');
        lamp.setAttribute('aria-pressed', String(state.lit));
      }
    }
    look.onclick = () => {
      free = !free;
      world.lookAround?.(0, 0);
      refresh();
    };
    if (projects) {
      lamp.onclick = () => {
        state.lit = !state.lit;
        voice.cue(state.lit ? 'open' : 'close');
        refresh();
      };
      back.onclick = () => navigate('projects/aura');
    }

    function open(path) {
      state.browse = false;
      world.preload?.(key);
      const [, id, part] = path.split('/');
      layer.classList.remove('sc-target');
      const nextGroup = projects
        ? Math.max(
            0,
            groups.findIndex((g) =>
              id === 'category' ? g.toLowerCase() === part : shelves[g].some((p) => p.id === id),
            ),
          )
        : 0;
      if (nextGroup !== group) {
        group = nextGroup;
        renderChoices();
      }
      const list = active();
      const next = Math.max(
        0,
        list.findIndex((p, i) => (projects ? p.id === id : String(i + 1) === id)),
      );
      const item = list[next];
      state.index = items.indexOf(item);
      state.expanded = state.aura = world.enabled && item.id === 'aura' && part === 'lamp';
      state.demo = projects && part === 'demo' && id === item.id && !!demoLabel(id);
      if (viewed !== item || state.demo || state.aura) free = false;
      state.flight = null;
      if (!viewed) state.travel = state.index;
      if (viewed !== item) {
        describe(item);
        [...choices.children].forEach((b, i) => b.setAttribute('aria-pressed', String(next === i)));
        viewed = item;
      }
      world.lookAround?.(0, 0);
      refresh();
    }
    function underPointer(e) {
      if (
        e.target.closest('a,button,.sc-copy') ||
        !world.enabled ||
        !viewport.querySelector('canvas:not(.sc-still)')
      )
        return false;
      const box = host.getBoundingClientRect();
      return world.hit(
        state,
        (2 * (e.clientX - box.left)) / box.width - 1,
        1 - (2 * (e.clientY - box.top)) / box.height,
      );
    }
    layer.onpointermove = (e) => layer.classList.toggle('sc-target', underPointer(e));
    layer.onpointerleave = () => layer.classList.remove('sc-target');
    layer.onclick = (e) => {
      if (!underPointer(e)) return;
      layer.classList.remove('sc-target');
      if (viewed.id === 'aura') navigate('projects/aura/lamp');
      else navigate(pathFor(wrap(active().indexOf(viewed) + 1, active().length)));
    };
    function update(now) {
      const dt = Math.min(90, now - (timer ?? now));
      timer = now;
      state.travel +=
        (state.index - state.travel) * (reduced.matches ? 1 : 1 - Math.exp(-dt * (projects ? 0.004 : 0.0055)));
    }
    function escape() {
      if (state.demo) demos.back.click();
      else if (state.browse) library.close();
      else if (state.aura) back.click();
      else if (free) look.click();
      else return false;
      return true;
    }
    function keydown(e) {
      const k = e.key;
      if (state.demo || state.browse || !k.startsWith('Arrow')) return;
      e.preventDefault();
      if (state.aura) return;
      const step = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1;
      const vertical = k === 'ArrowDown' || k === 'ArrowUp';
      if (projects && (vertical || e.target.closest('[data-shelf]'))) {
        const g = wrap(group + step, groups.length);
        chooseGroup(g);
        if (e.target.closest('[data-shelf]')) categories[g].focus({ preventScroll: true });
      } else {
        const i = wrap(active().indexOf(viewed) + step, active().length);
        navigate(pathFor(i));
        if (e.target.closest('[data-file]')) choices.children[i].focus({ preventScroll: true });
      }
    }
    function reset() {
      viewed = timer = state.flight = null;
      free = state.demo = state.browse = state.aura = state.wide = state.expanded = false;
      state.lit = true;
      refresh();
    }
    apps[key] = {
      host,
      viewport,
      state,
      lamp,
      open,
      step: (dir) => navigate(pathFor(wrap(active().indexOf(viewed) + dir, active().length))),
      update,
      escape,
      keydown,
      reset,
      refresh: () => {
        if (viewed) describe(viewed);
        refresh();
      },
    };
    refresh();
  }
  return {
    apps,
    open: (key, path) => apps[key].open(path),
    keydown: (e, key) => apps[key]?.keydown(e),
    back: (key) => apps[key]?.escape(),
    reset: () => Object.values(apps).forEach((app) => app.reset()),
    refresh: () => Object.values(apps).forEach((app) => app.refresh()),
  };
}
