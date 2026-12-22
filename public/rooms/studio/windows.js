const sceneApps = { education: 'Education', experience: 'Experience' };
const names = {
  ...sceneApps,
  projects: 'Projects',
  finder: 'Finder',
  about: 'Notes',
  contact: 'Mail',
  resume: 'Preview',
  settings: 'Settings',
  terminal: 'Terminal',
};
const titles = {
  ...sceneApps,
  projects: 'Projects',
  about: 'About me',
  contact: 'New Message',
  resume: 'Résumé.pdf',
  settings: 'Desktop Settings',
  terminal: 'Terminal',
};

// Maintain a separate stack from the browser history. Switching windows
// never destroys an open document, a draft, or the selected entry in a 3D app.
export function windowManager(root, reduced, changed, onLayout) {
  const stack = [];
  const recent = [];
  let parked = [];
  const openKeys = () => recent.slice();
  const visibleKeys = () => stack.slice().reverse();
  const guide = document.createElement('div');
  guide.className = 'mx-snap';
  guide.hidden = true;
  root.append(guide);
  const canTile = () => root.clientWidth >= 900 && root.clientHeight >= 435;
  const canSplit = () => canTile() && root.clientHeight >= 716;
  const finder = root.querySelector('.mc-window');
  const apps = { finder };
  const front = () => stack.at(-1);
  const isFull = () => !!apps[front()]?.classList.contains('mx-full');
  const handle = (k) => root.querySelector('[data-app="' + k + '"]');
  const appBar = root.querySelector('[data-menu=Finder]');
  finder.dataset.window = 'finder';
  for (const [key, title] of Object.entries(titles)) {
    const frame = document.createElement('div');
    frame.className = 'mx-window';
    frame.dataset.window = key;
    if (Object.hasOwn(sceneApps, key)) frame.classList.add('mx-immersive');
    frame.setAttribute('role', 'group');
    frame.setAttribute('aria-label', names[key] + ' window');
    frame.hidden = true;
    frame.innerHTML =
      '<div class="mx-title" data-drag><b>' + title + '</b></div><div class="mx-content"></div>';
    frame.firstElementChild.prepend(finder.querySelector('.mc-lights').cloneNode(true));
    root.insertBefore(frame, root.querySelector('#mac-dock'));
    apps[key] = frame;
  }
  const content = (key) => apps[key].querySelector('.mx-content');
  const bar = root.querySelector('.mc-bar');
  const menu = document.createElement('div');
  menu.className = 'mx-tiling';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Window layout');
  menu.hidden = true;
  root.append(menu);
  for (const node of Object.values(apps)) {
    for (const edge of ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se']) {
      const grip = document.createElement('span');
      grip.className = 'mx-grip';
      grip.dataset.edge = edge;
      grip.setAttribute('aria-hidden', 'true');
      node.append(grip);
    }
  }
  function refresh() {
    hideMenu();
    for (const [key, node] of Object.entries(apps)) {
      const index = stack.indexOf(key);
      const dock = handle(key);
      node.style.zIndex = String(2 + index);
      node.classList.toggle('mx-back', key !== front());
      dock.setAttribute('aria-expanded', String(index !== -1));
      dock.toggleAttribute('data-running', recent.includes(key));
    }
    root.classList.toggle('mc-home', !front());
    root.classList.toggle('mx-focused', isFull());
    appBar.textContent = names[front()] || 'Finder';
    onLayout();
  }
  function motion(node, frames, duration = 230, easing = 'cubic-bezier(.2,.77,.24,1)') {
    if (!reduced.matches) return node.animate(frames, { duration, easing });
  }
  function cancel(node) {
    node.getAnimations().forEach((a) => {
      a.onfinish = null;
      a.cancel();
    });
    node.classList.remove('mx-leaving');
  }
  function vanish(node, animation, finish) {
    const done = () => {
      node.classList.remove('mx-leaving');
      node.hidden = true;
      finish?.();
    };
    if (!animation) return done();
    node.classList.add('mx-leaving');
    animation.onfinish = done;
  }
  const rest = { transform: 'none', opacity: 1 };
  function iconRect(key) {
    const target = handle(key);
    return (target.querySelector('.dock-tile') || target).getBoundingClientRect();
  }
  function fromIcon(node, icon) {
    const rect = node.getBoundingClientRect();
    const x = icon.x + icon.width / 2 - rect.x - rect.width / 2;
    const y = icon.y + icon.height / 2 - rect.y - rect.height / 2;
    return { transform: 'translate(' + x + 'px,' + y + 'px) scale(.08)', opacity: 0 };
  }
  // Project the existing window into a taper. Its lower edge reaches the
  // Dock first. The compositor moves one surface, including any WebGL scene,
  // without snapshots, duplicated DOM or resizing the scene during the flight.
  function dockFlight(key, restore) {
    if (reduced.matches) return;
    const node = apps[key],
      box = node.getBoundingClientRect(),
      icon = iconRect(key);
    if (!box.height || !box.width || !icon.width || !icon.height) return;
    const dx = icon.x + icon.width / 2 - box.x - box.width / 2;
    const dy = icon.y + icon.height / 2 - box.y - box.height / 2;
    const ease = (n) => {
      const t = Math.min(1, Math.max(0, n));
      return t * t * (3 - 2 * t);
    };
    const frames = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const upper = ease((t - 0.15) / 0.85),
        lower = ease(t / 0.85);
      const w1 = 1 - upper * (1 - icon.width / box.width),
        w2 = 1 - lower * (1 - icon.width / box.width);
      // Homogeneous coordinates for the two edges of this trapezoid.
      const p = (w1 - w2) / (w1 + w2),
        h = box.height;
      const x1 = upper * dx * (1 - p),
        x2 = lower * dx * (1 + p);
      const y1 = (upper * (dy + (h - icon.height) / 2) - h / 2) * (1 - p);
      const y2 = (lower * (dy - (h - icon.height) / 2) + h / 2) * (1 + p);
      const m = [
        w1 * (1 - p),
        0,
        0,
        0,
        (x2 - x1) / h,
        (y2 - y1) / h,
        0,
        (2 * p) / h,
        0,
        0,
        1,
        0,
        (x1 + x2) / 2,
        (y1 + y2) / 2,
        0,
        1,
      ];
      frames.push({ transform: 'matrix3d(' + m.join(',') + ')', opacity: 1 - ease((t - 0.78) / 0.22) });
    }
    return motion(node, restore ? frames.reverse() : frames, restore ? 305 : 335, 'linear');
  }

  function remove(array, key) {
    const i = array.indexOf(key);
    if (i !== -1) array.splice(i, 1);
  }
  function show(key, animate = true, source = null) {
    const node = apps[key];
    if (!node) return;
    const opening = !stack.includes(key),
      minimized = !!node.dataset.minimized;
    // Switching focus must let Mission Control finish its return flight.
    if (opening) cancel(node);
    node.hidden = false;
    remove(parked, key);
    delete node.dataset.minimized;
    remove(recent, key);
    recent.unshift(key);
    remove(stack, key);
    stack.push(key);
    refresh();
    if (!animate || !opening || reduced.matches) return;
    if (minimized) return dockFlight(key, true);
    const target = source?.getBoundingClientRect();
    const icon = target?.width ? target : stack.length === 1 ? iconRect(key) : null;
    if (icon) motion(node, [fromIcon(node, icon), rest], 285, 'cubic-bezier(.18,.85,.26,1.04)');
    else motion(node, [{ opacity: 0, transform: 'scale(.95) translateY(10px)' }, rest], 180);
  }
  function closeKey(key, minimize = false) {
    if (!recent.includes(key)) return;
    const node = apps[key],
      visible = stack.includes(key),
      active = key === front();
    if (minimize && !visible) return;
    cancel(node);
    remove(parked, key);
    remove(stack, key);
    if (minimize) node.dataset.minimized = 'true';
    else {
      remove(recent, key);
      delete node.dataset.minimized;
    }
    if (active && front()) {
      remove(recent, front());
      recent.unshift(front());
    }
    refresh();
    if (active) node.style.zIndex = String(2 + stack.length);
    const animation = !visible
      ? null
      : minimize
        ? dockFlight(key, false)
        : motion(node, [rest, { opacity: 0, transform: 'scale(.96)' }], 135, 'ease-out');
    vanish(node, animation, () => {
      if (!minimize) {
        unpin(node);
        clearSize(node);
      }
    });
    if (active) changed(front(), true);
  }
  const close = (minimize = false) => closeKey(front(), minimize);
  const pinned = (node) => !!node.dataset.tile || node.classList.contains('mc-max');
  function setFull(node, enabled) {
    node.classList.toggle('mx-full', enabled);
    const button = node.querySelector('.mc-lights [data-action=zoom]');
    button.setAttribute('aria-label', enabled ? 'Exit Full Screen' : 'Enter Full Screen');
    root.classList.toggle('mx-focused', isFull());
  }
  // The green light expands just this app. Keep its original tile, size
  // and position intact, including while it is minimized or another app is active.
  function fullscreen() {
    const node = apps[front()];
    if (!node) return;
    hideMenu();
    const from = node.getBoundingClientRect();
    cancel(node);
    setFull(node, !isFull());
    onLayout();
    const to = node.getBoundingClientRect();
    motion(node, [{ transform: between(from, to) }, rest], 315, 'cubic-bezier(.22,.82,.2,1)');
  }
  function unpin(node) {
    if (node.classList.contains('mx-full')) setFull(node, false);
    node.classList.remove('mc-max');
    delete node.dataset.tile;
  }
  function zoom() {
    if (isFull()) return fullscreen();
    if (front()) tile(pinned(apps[front()]) ? '' : 'max');
  }
  function between(a, b) {
    const x = a.left - b.left + (a.width - b.width) / 2;
    const y = a.top - b.top + (a.height - b.height) / 2;
    return 'translate(' + x + 'px,' + y + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')';
  }
  function tile(side) {
    const node = apps[front()];
    if (!node || (side && side !== 'max' && !canTile())) return;
    if (/^(top|bottom)/.test(side) && !canSplit()) return;
    hideMenu();
    const from = node.getBoundingClientRect();
    cancel(node);
    unpin(node);
    if (side === 'max') node.classList.add('mc-max');
    else if (side === 'center') {
      const box = node.getBoundingClientRect();
      position(node, (root.clientWidth - box.width) / 2, (root.clientHeight - box.height) / 2 - 25);
    } else if (side) node.dataset.tile = side;
    onLayout();
    const to = node.getBoundingClientRect();
    motion(node, [{ transform: between(from, to) }, rest]);
  }
  function clearSize(node) {
    node.style.translate = '';
    node.classList.remove('mx-placed');
    node.style.removeProperty('--manual-left');
    node.style.removeProperty('--manual-top');
    node.style.removeProperty('--manual-width');
    node.style.removeProperty('--manual-height');
  }
  function park(node, restore = false) {
    if (reduced.matches || root.clientWidth < 700) return;
    const rect = node.getBoundingClientRect();
    const x = rect.left + rect.width / 2 < root.clientWidth / 2 ? -rect.right : root.clientWidth - rect.left;
    const out = { transform: 'translateX(' + x + 'px) scale(.91)', opacity: 0 };
    return motion(node, restore ? [out, rest] : [rest, out], 245);
  }
  function toggleDesktop() {
    if (front()) desktop();
    else if (parked.length) {
      for (const key of parked.slice()) {
        show(key, false);
        park(apps[key], true);
      }
    } else return;
    changed(front(), true);
  }
  function desktop() {
    if (!stack.length) return;
    parked = stack.splice(0);
    for (const key of parked) {
      const node = apps[key];
      cancel(node);
      node.dataset.minimized = 'true';
      vanish(node, park(node));
    }
    refresh();
  }
  // The most recently focused app comes first. Persist only committed
  // geometry, never pointer deltas, animation transforms or window contents.
  const axes = ['left', 'top', 'width', 'height'];
  function snapshot() {
    return recent.map((key) => {
      const node = apps[key];
      const rect = axes.map((axis) => parseFloat(node.style.getPropertyValue('--manual-' + axis)));
      return {
        key,
        minimized: !stack.includes(key),
        parked: parked.includes(key),
        tile: node.dataset.tile,
        max: node.classList.contains('mc-max'),
        full: node.classList.contains('mx-full'),
        rect: node.classList.contains('mx-placed') ? rect : undefined,
      };
    });
  }

  function restore(entries) {
    for (const { key, minimized, parked: away, tile, max, full, rect } of entries.slice().reverse()) {
      const node = apps[key];
      recent.unshift(key);
      if (minimized) {
        if (away) parked.push(key);
        node.dataset.minimized = 'true';
      } else {
        stack.push(key);
        node.hidden = false;
      }
      if (Array.isArray(rect) && root.clientWidth >= 700) {
        const [left, top, width, height] = rect;
        if (Number.isFinite(left) && Number.isFinite(top)) position(node, left, top);
        if (Number.isFinite(width) && width >= 420) node.style.setProperty('--manual-width', width + 'px');
        if (Number.isFinite(height) && height >= 276) node.style.setProperty('--manual-height', height + 'px');
      }
      if (canTile()) {
        const split = typeof tile === 'string' && /^(top|bottom)(-(left|right))?$/.test(tile);
        if (['left', 'right'].includes(tile) || (canSplit() && split)) node.dataset.tile = tile;
        else if (max) node.classList.add('mc-max');
      }
      if (full) setFull(node, true);
    }
    refresh();
  }
  function reset() {
    parked = [];
    stack.length = recent.length = 0;
    for (const node of Object.values(apps)) {
      cancel(node);
      node.hidden = true;
      clearSize(node);
      unpin(node);
      delete node.dataset.minimized;
    }
    refresh();
  }
  new ResizeObserver(() => {
    hideMenu();
    for (const app of Object.values(apps)) {
      if (!canTile() || (!canSplit() && /^(top|bottom)/.test(app.dataset.tile))) delete app.dataset.tile;
    }
  }).observe(root);

  // Keep the palette outside each window's clipped content and under
  // desktop overlays. Its short exit grace bridges the green button gap.
  let timer;
  const available = () =>
    root.classList.contains('mc-live') &&
    !root.inert &&
    !root.classList.contains('ms-open') &&
    !document.body.dataset.mode &&
    !root.querySelector('.mc-menu:not([hidden]),.mc-overlay:not([hidden])');
  function hideMenu() {
    clearTimeout(timer);
    menu.hidden = true;
  }
  function leaveMenu() {
    clearTimeout(timer);
    timer = setTimeout(hideMenu, 190);
  }
  function openMenu(button) {
    if (!available() || drag || !button.matches(':hover')) return;
    const node = button.closest('[data-window]');
    if (node !== apps[front()]) return;
    const split = canSplit();
    const choices = [
      ['left', 'Left Half'],
      ['right', 'Right Half'],
      ...(split
        ? [
            ['top', 'Top Half'],
            ['bottom', 'Bottom Half'],
            ['top-left', 'Top Left Quarter'],
            ['top-right', 'Top Right Quarter'],
            ['bottom-left', 'Bottom Left Quarter'],
            ['bottom-right', 'Bottom Right Quarter'],
          ]
        : []),
    ];
    const layout =
      '<b>Move &amp; Resize</b><div>' +
      choices
        .map(
          ([id, title]) =>
            '<button data-place="' +
            id +
            '" aria-label="' +
            title +
            '" title="' +
            title +
            '"><i></i></button>',
        )
        .join('') +
      '</div><hr><button data-place="max">Fill</button><button data-place="center">Center</button>' +
      (pinned(node) ? '<button data-place="">Return to Previous Size</button>' : '');
    menu.innerHTML =
      (canTile() ? layout + '<hr>' : '') +
      '<button data-place="full">' + button.getAttribute('aria-label') + '</button>';
    const rect = button.getBoundingClientRect();
    menu.hidden = false;
    menu.style.left = Math.max(6, Math.min(rect.left - 18, root.clientWidth - menu.offsetWidth - 6)) + 'px';
    menu.style.top = Math.min(rect.bottom + 8, root.clientHeight - menu.offsetHeight - 6) + 'px';
    motion(menu, [{ opacity: 0, transform: 'translateY(-4px) scale(.97)' }, rest], 140);
  }
  for (const node of Object.values(apps)) {
    const button = node.querySelector('[data-action=zoom]');
    button.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hideMenu();
      timer = setTimeout(() => openMenu(button), 440);
    });
    button.addEventListener('pointerleave', leaveMenu);
  }
  menu.onpointerenter = () => clearTimeout(timer);
  menu.onpointerleave = leaveMenu;
  menu.onclick = (event) => {
    const button = event.target.closest('[data-place]');
    if (button?.dataset.place === 'full') fullscreen();
    else if (button) tile(button.dataset.place);
  };
  for (const type of ['pointerdown', 'contextmenu', 'focusin'])
    document.addEventListener(
      type,
      (e) => {
        if (!menu.contains(e.target)) hideMenu();
      },
      true,
    );
  window.addEventListener('blur', hideMenu);
  document.addEventListener(
    'keydown',
    (e) => {
      if (!menu.hidden) {
        hideMenu();
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || !front() || !canTile() || !available())
        return;
      if (e.target.closest('input,textarea,[contenteditable]')) return;
      const side = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'max', ArrowDown: '' }[e.key];
      if (side === undefined) return;
      e.preventDefault();
      e.stopPropagation();
      tile(side);
    },
    true,
  );

  function position(node, x, y) {
    node.classList.add('mx-placed');
    node.style.setProperty('--manual-left', x + 'px');
    node.style.setProperty('--manual-top', y + 'px');
  }
  let drag;
  function activate(e) {
    const node = e.target.closest('[data-window]');
    if (!node || node.hidden) return;
    const key = node.dataset.window;
    if (front() !== key && stack.includes(key)) {
      show(key, false);
      changed(key, false);
    }
  }
  root.addEventListener('focusin', activate);
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || drag) return;
      activate(e);
      const node = e.target.closest('[data-window]');
      const grip = e.target.closest('[data-drag],.mx-grip');
      if (
        !node ||
        !grip ||
        e.button !== 0 ||
        e.target.closest('button,input,textarea,select,a,[contenteditable]')
      )
        return;
      const box = node.getBoundingClientRect();
      drag = {
        node,
        grip,
        box,
        moving: node.getAnimations().length > 0,
        edge: grip.dataset.edge,
        x: e.clientX - box.left,
        y: e.clientY - box.top,
        startX: e.clientX,
        startY: e.clientY,
        bar: bar.offsetHeight,
        width: root.clientWidth,
        height: root.clientHeight,
        canTile: canTile(),
        canSplit: canSplit(),
      };
      grip.setPointerCapture(e.pointerId);
    },
    true,
  );

  function snap(x, y) {
    const { width, height, bar, canTile, canSplit } = drag;
    if (!canTile) return '';
    const left = x <= 9,
      right = x >= width - 9,
      top = y <= bar + 2;
    if (canSplit) {
      const v = y <= bar + 36 ? 'top' : y >= height - 50 ? 'bottom' : '';
      const h = x <= 50 ? 'left' : x >= width - 50 ? 'right' : '';
      if (v && h && (left || right || top || y >= height - 9)) return v + '-' + h;
    }
    return left ? 'left' : right ? 'right' : top ? 'max' : '';
  }
  function resize(x, y) {
    const { box, edge, width, height, bar } = drag;
    let { left, top, right, bottom } = box;
    const minW = Math.min(box.width, 420);
    const minH = Math.min(box.height, 276);
    if (edge.includes('w')) left = Math.max(0, Math.min(right - minW, left + x));
    if (edge.includes('e')) right = Math.min(width, Math.max(left + minW, right + x));
    if (edge.includes('n')) top = Math.max(bar, Math.min(bottom - minH, top + y));
    if (edge.includes('s')) bottom = Math.min(height, Math.max(top + minH, bottom + y));
    return { left, top, width: right - left, height: bottom - top };
  }
  function place(box) {
    const { node } = drag;
    node.style.setProperty('--manual-width', box.width + 'px');
    node.style.setProperty('--manual-height', box.height + 'px');
    position(node, box.left, box.top);
  }
  function move(e) {
    const { node, edge, startX, startY } = drag;
    const dx = e.clientX - startX,
      dy = e.clientY - startY;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < (edge ? 1 : 4)) return;
      drag.moved = true;
      // A click on a moving title bar shouldn't teleport the window under
      // the pointer. Interrupt the animation only if an actual drag begins.
      if (pinned(node) || node.classList.contains('mx-full') || drag.moving) {
        const fraction = drag.x / drag.box.width;
        const scaleY = drag.box.height / node.offsetHeight;
        cancel(node);
        unpin(node);
        drag.box = node.getBoundingClientRect();
        drag.x = fraction * drag.box.width;
        drag.y /= scaleY || 1;
      }
    }
    if (edge) {
      const rect = resize(dx, dy);
      // Keep the 3D framebuffer stable while the pointer is down. Commit
      // a single resize at release, with the opposite edge held in place.
      if (node.classList.contains('mx-immersive')) {
        drag.rect = rect;
        node.style.transform = between(rect, drag.box);
      } else place(rect);
      return;
    }
    const zone = snap(e.clientX, e.clientY);
    if (!zone) guide.hidden = true;
    else if (guide.hidden || guide.dataset.tile !== zone) {
      guide.hidden = false;
      guide.dataset.tile = zone;
      motion(guide, [{ transform: 'scale(.97)', opacity: 0 }, rest], 170);
    }
    // Only move the composited surface during a drag. Store the position
    // on release so the browser can clamp it to later viewport sizes.
    drag.left = Math.max(0, Math.min(drag.width - drag.box.width, e.clientX - drag.x));
    drag.top = Math.max(drag.bar, Math.min(drag.height - drag.box.height, e.clientY - drag.y));
    node.style.translate = drag.left - drag.box.left + 'px ' + (drag.top - drag.box.top) + 'px';
  }
  root.addEventListener('pointermove', (e) => {
    if (!drag?.grip.hasPointerCapture(e.pointerId)) return;
    drag.event = e;
    if (!drag.frame)
      drag.frame = requestAnimationFrame(() => {
        drag.frame = null;
        move(drag.event);
      });
  });
  function endDrag(e) {
    if (!drag || e.target !== drag.grip) return;
    if (drag.frame) {
      cancelAnimationFrame(drag.frame);
      move(drag.event);
    }
    if (drag.rect) {
      drag.node.style.removeProperty('transform');
      place(drag.rect);
    } else if (drag.left !== undefined) {
      drag.node.style.translate = '';
      position(drag.node, drag.left, drag.top);
    }
    if (e.type === 'pointerup' && !guide.hidden && drag.node === apps[front()]) tile(guide.dataset.tile);
    if (drag.moved) onLayout();
    guide.hidden = true;
    drag = null;
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(type, endDrag, true);
  root.addEventListener('dblclick', (e) => {
    if (e.target.closest('[data-drag]') && !e.target.closest('button,a,input')) zoom();
  });
  reset();
  const topScene = () => stack.findLast((key) => Object.hasOwn(sceneApps, key));
  return {
    topScene,
    snapshot,
    restore,
    desktop,
    toggleDesktop,
    canTile,
    canSplit,
    tile,
    apps,
    show,
    zoom,
    fullscreen,
    isFull,
    close,
    closeKey,
    openKeys,
    visibleKeys,
    front,
    reset,
    content,
  };
}
