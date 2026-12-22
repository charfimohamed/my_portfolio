import { icon } from './iphone-art.js';
import { labels } from './iphone-home.js';

// Keep the last few app surfaces off the page. Video has already been
// disposed by the player, so a card cannot play sound or create an iframe.
export function appSwitcher(host, navigate, reduced, mail) {
  const cards = new Map();
  const appOf = (path) => path?.split('/')[0];
  function capture(prev, next, trail) {
    const key = appOf(prev);
    if (!Object.hasOwn(labels, key) || key === appOf(next)) return;
    const surface = document.createElement('div');
    surface.className = 'ip-snapshot';
    surface.inert = true;
    const top = host.querySelector('.ip-scroll')?.scrollTop || 0;
    surface.append(...host.childNodes);
    cards.delete(key);
    cards.set(key, { path: prev, top, surface, trail: trail.slice() });
    if (cards.size > 6) cards.delete(cards.keys().next().value);
  }
  function recent(current) {
    const apps = [...cards.values()].reverse();
    return apps.find((card) => appOf(card.path) !== appOf(current))?.path;
  }
  function display() {
    const deck = document.createElement('div');
    deck.className = 'ip-deck';
    deck.setAttribute('role', 'group');
    deck.setAttribute('aria-label', 'App Switcher');
    host.replaceChildren(deck);
    deck.onclick = (e) => {
      if (e.target === deck) navigate('home');
    };
    if (!cards.size) {
      deck.innerHTML = '<button class="ip-none-open" data-ip="home">No open apps</button>';
      return;
    }
    for (const [key, entry] of [...cards].reverse()) {
      const box = document.createElement('div');
      box.className = 'ip-recent';
      box.dataset.recent = key;
      box.innerHTML = `<span>${icon(key)}${labels[key]}</span><div class="ip-recent-frame"></div>
        <button type="button" data-ip="${entry.path}" aria-label="Resume ${labels[key]}"></button>`;
      box.querySelector('.ip-recent-frame').append(entry.surface);
      deck.append(box);
      const scroller = entry.surface.querySelector('.ip-scroll');
      if (scroller) scroller.scrollTop = entry.top;
      const dismiss = () => {
        if (!cards.delete(key)) return;
        if (key === 'mail') mail.clear();
        const finish = () => {
          box.remove();
          if (!cards.size && deck.isConnected) navigate('home');
        };
        if (reduced.matches) return finish();
        box.animate([{ translate: box.style.translate || '0 0' }, { translate: '0 -110cqh' }], {
          duration: 200,
          easing: 'ease-in',
          fill: 'forwards',
        }).onfinish = finish;
      };
      let touch;
      box.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        touch = { x: e.clientX, y: e.clientY, left: deck.scrollLeft };
        e.target.setPointerCapture(e.pointerId);
      };
      box.onpointermove = (e) => {
        if (!touch) return;
        const dx = e.clientX - touch.x,
          dy = e.clientY - touch.y;
        if (!touch.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) {
          touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        }
        if (touch.axis === 'y' && !reduced.matches) box.style.translate = '0 ' + Math.min(0, dy) + 'px';
        if (touch.axis === 'x' && e.pointerType === 'mouse') {
          deck.style.scrollSnapType = 'none';
          deck.scrollLeft = touch.left - dx;
        }
      };
      box.onpointerup = (e) => {
        if (!touch?.axis) return;
        const { axis, y } = touch;
        touch = null;
        e.preventDefault();
        box.addEventListener('click', suppress, { once: true, capture: true });
        function suppress(click) {
          click.preventDefault();
          click.stopPropagation();
        }
        setTimeout(() => box.removeEventListener('click', suppress, true), 80);
        deck.style.scrollSnapType = '';
        if (axis === 'y' && y - e.clientY > 60) return dismiss();
        if (box.style.translate && !reduced.matches)
          box.animate([{ translate: box.style.translate }, { translate: '0 0' }], { duration: 175 });
        box.style.translate = '';
      };
      box.onpointercancel = () => {
        touch = null;
        box.style.translate = '';
        deck.style.scrollSnapType = '';
      };
      box.onkeydown = (e) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          dismiss();
        }
      };
    }
  }
  return { capture, display, recent, clear: () => cards.clear(), card: (path) => cards.get(appOf(path)) };
}
