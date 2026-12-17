import { printBadge } from './badge-print.js';
import { roles } from './career.js';
import { projectLibrary } from './project-library.js';
import { shelves } from '/four/content.js';
import { cover } from '../covers.js';
import { roomNames } from '/scripts/room/works.js';

const groups = Object.keys(shelves);
const degrees = ['Master’s', 'Exchange', 'Bachelor’s'];
const stops = ['MAYA', 'AMLD', 'PMI', 'DNEXT', 'EPFL', 'ST2i'];
const wrap = (n, length) => (n + length) % length;

export function createCatalog({ windows, collections, navigate, icon, reduced, world }) {
  const apps = {};
  for (const key of roomNames) {
    const host = windows.content(key);
    const projects = key === 'projects';
    const education = key === 'education';
    const job = key === 'experience';
    const title = host.previousElementSibling;
    const look = document.createElement('button');
    look.className = 'sc-look';
    look.innerHTML = icon('eye');
    title.append(look);
    const items = collections[key];
    host.innerHTML = `<div class="sc-world"></div>
      <div class="sc-layer">
        <div class="sc-body"><div class="sc-copy" aria-live="polite" aria-atomic="true">
          <div class="sc-meta"></div><h2></h2>
          ${job ? '<div class="sc-position"></div>' : ''}<p></p>
          <div class="sc-links">${job ? '<button class="sc-flip" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4C5 2-1 10 4 17m5 3c10 2 16-6 11-13M4 11v6h6m4-10h6v6"/></svg><span>Flip badge</span></button>' : ''}</div>
        </div></div>
        <div class="sc-index">
          ${projects ? '<div class="sc-collections" role="group" aria-label="Project category">' + groups.map((g) => '<button data-shelf="' + g + '">' + g + '</button>').join('') + '</div>' : ''}
          <div class="sc-choices" role="group" aria-label="${projects ? 'Projects' : education ? 'Studies' : 'Employers'}"></div>
        </div>
      </div>`;
    const $ = (s) => host.querySelector(s);
    const viewport = $('.sc-world'),
      layer = $('.sc-layer'),
      choices = $('.sc-choices'),
      copy = $('.sc-copy');
    const state = {
      view: key,
      tour: true,
      browse: false,
      reverse: false,
      drag: 0,
      dragging: false,
      count: items.length,
      index: 0,
      shift: roomNames.indexOf(key) - 1,
      wide: false,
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
            btn.setAttribute(
              'aria-label',
              (education ? degrees[i] + ' · ' : '') + item.title + ', ' + item.when,
            );
          }
          btn.onclick = () => {
            if (state.flight && item === viewed) endFlight();
            else navigate(pathFor(i));
          };
          return btn;
        }),
      );
    }

    function describe(item) {
      const [role, city] = item.company.split(' · ');
      const entry = job && roles[state.index];
      $('.sc-meta').textContent = job ? city + '  ·  ' + entry.period : item.company;
      $('h2').textContent = item.title;
      if (job) {
        $('.sc-position').textContent = role;
        $('.sc-flip').setAttribute('aria-pressed', String(state.reverse));
        $('.sc-flip span').textContent = state.reverse ? 'Flip back' : 'Flip badge';
      }
      $('p').textContent = job && state.reverse ? entry.detail : item.note;
      const links = $('.sc-links');
      links.querySelectorAll('a').forEach((a) => a.remove());
      const related = job && state.reverse && entry.more;
      for (const [text, href] of [related || item.link, item.site].filter(Boolean)) {
        const link = document.createElement('a');
        link.textContent = text;
        link.href = href;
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
    function drawPrint() {
      const card = viewport.querySelector('.sc-print');
      if (!card) return;
      card.dataset.side = state.reverse ? 'back' : 'front';
      card.setAttribute('aria-label', items[state.index].title);
      printBadge(card.getContext('2d'), state.index, items[state.index], state.reverse);
    }
    function refresh() {
      if (!world.enabled) {
        if (job) {
          if (!viewport.querySelector('.sc-print')) {
            const card = document.createElement('canvas');
            card.width = 800;
            card.height = 1160;
            card.className = 'sc-print';
            viewport.append(card);
          }
          drawPrint();
        } else if (education) {
          const frame = state.index ? '-' + (state.index + 1) : '';
          viewport.style.setProperty('--campus', 'url(/rooms/studio/education' + frame + '.jpg)');
          viewport.style.setProperty('--portrait', 'url(/rooms/studio/education' + frame + '-phone.jpg)');
        } else if (viewed) {
          viewport.style.backgroundImage = 'url("' + cover(viewed) + '")';
        }
        free = false;
        endFlight();
      }
      if (world.enabled) {
        viewport.style.removeProperty('background-image');
        viewport.querySelector('.sc-print')?.remove();
      }
      state.wide = free;
      look.hidden = !world.enabled || state.browse;
      look.title = free ? 'Show details' : job ? 'Inspect badge' : 'Look around';
      look.setAttribute('aria-label', look.title);
      look.setAttribute('aria-pressed', String(free));
      if (job) layer.classList.toggle('sc-inspecting', free);
      layer.inert = (free && !job) || state.browse;
      layer.classList.toggle('sc-away', layer.inert);
      if (projects) library.sync();
    }
    look.onclick = () => {
      if (state.flight) endFlight();
      free = !free;
      world.lookAround?.(0, 0);
      refresh();
    };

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
      const previous = state.index;
      state.index = items.indexOf(item);
      if (viewed !== item) free = false;
      if (!viewed) state.travel = state.index;
      if (education && viewed && viewed !== item) {
        const flying = state.flight;
        const from = flying ? flying.from : previous;
        const crossBorder = (from === 1) !== (state.index === 1);
        if (world.enabled && !reduced.matches && (crossBorder || flying)) {
          // Reversing a trip mid-flight retraces the same arc without
          // resetting the camera or queuing trips behind repeated taps.
          state.flight = flying || { from, to: state.index, elapsed: 0 };
          if (crossBorder) state.flight.to = state.index;
          else state.flight.from = state.index;
          state.flight.direction = crossBorder ? 1 : -1;
          state.flight.last = performance.now();
        }
      }
      if (viewed !== item) {
        state.reverse = false;
        drag = null;
        state.dragging = false;
        state.drag = 0;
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
    let drag, moved;
    if (job) {
      $('.sc-flip').onclick = () => {
        state.reverse = !state.reverse;
        describe(viewed);
        if (!world.enabled) drawPrint();
      };
      layer.onpointerdown = (e) => {
        moved = false;
        if (!e.isPrimary || e.button !== 0 || !underPointer(e)) return;
        e.stopPropagation();
        state.dragging = true;
        drag = { x: e.clientX, startingSide: state.reverse };
        layer.setPointerCapture(e.pointerId);
      };
      layer.onpointerup = () => {
        if (!drag) return;
        const flip = Math.abs(state.drag) > 1.15 && state.reverse === drag.startingSide;
        if (flip) $('.sc-flip').click();
        drag = null;
        state.dragging = false;
        state.drag = 0;
      };
      layer.onpointercancel = () => {
        drag = null;
        state.dragging = false;
        state.drag = 0;
      };
    }
    layer.onpointermove = (e) => {
      if (drag) {
        const delta = e.clientX - drag.x;
        if (Math.abs(delta) > 4) moved = true;
        state.drag = Math.max(
          -2.9,
          Math.min(2.9, (delta * 9) / Math.min(host.clientWidth, host.clientHeight)),
        );
        return;
      }
      layer.classList.toggle('sc-target', underPointer(e));
    };
    layer.onpointerleave = () => layer.classList.remove('sc-target');
    layer.onclick = (e) => {
      if (job && moved) return;
      if (state.flight && e.target === layer) return endFlight();
      if (job && !world.enabled && e.target === layer) {
        const r = viewport.querySelector('.sc-print')?.getBoundingClientRect();
        if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
          $('.sc-flip').click();
        return;
      }
      if (!underPointer(e)) return;
      if (job) return $('.sc-flip').click();
      layer.classList.remove('sc-target');
      navigate(pathFor(wrap(active().indexOf(viewed) + 1, active().length)));
    };
    function update(now) {
      const dt = Math.min(90, now - (timer ?? now));
      timer = now;
      if (state.flight) {
        const f = state.flight;
        const duration = 3800;
        const coast = 600;
        const delta = Math.max(0, Math.min(now - f.last, 100));
        f.last = now;
        f.elapsed += delta * f.direction;
        if (reduced.matches || f.elapsed >= duration || f.elapsed < 0) {
          endFlight();
          return;
        }
        const edge = Math.min(f.elapsed, duration - f.elapsed);
        state.travel = f.elapsed < duration / 2 ? f.from : f.to;
        f.globe = edge >= coast;
        f.progress = (f.elapsed - coast) / (duration - coast * 2);
        const rise = Math.min(edge / coast, 1);
        state.lift = rise * rise;
        const cloud = Math.max(0, 1 - Math.abs(edge - coast) / 295);
        viewport.style.setProperty('--cloud', cloud * cloud * (3 - 2 * cloud));
        layer.classList.toggle('sc-flying', edge > 90);
        return;
      }
      state.travel +=
        (state.index - state.travel) *
        (reduced.matches ? 1 : 1 - Math.exp(-dt * (projects ? 0.004 : 0.0055)));
    }
    function endFlight() {
      state.flight = null;
      state.lift = 0;
      state.travel = state.index;
      viewport.style.removeProperty('--cloud');
      layer.classList.remove('sc-flying');
    }
    function escape() {
      if (job && state.reverse && !free) {
        $('.sc-flip').click();
        return true;
      }
      if (state.flight) {
        endFlight();
        return true;
      }
      if (state.browse) library.close();
      else if (free) look.click();
      else return false;
      return true;
    }
    function keydown(e) {
      const k = e.key;
      if (job && k === ' ' && !e.repeat && !e.target.closest('button, a')) {
        e.preventDefault();
        $('.sc-flip').click();
        return;
      }
      if (state.browse || !k.startsWith('Arrow')) return;
      e.preventDefault();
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
      viewed = timer = null;
      endFlight();
      free = state.browse = state.wide = false;
      refresh();
    }
    apps[key] = {
      host,
      viewport,
      state,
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
