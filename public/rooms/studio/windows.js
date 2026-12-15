const sceneApps = { education: 'Education', experience: 'Experience', projects: 'Projects' };
const names = {
  ...sceneApps,
  finder: 'Finder',
  about: 'Notes',
  contact: 'Mail',
  resume: 'Preview',
  settings: 'Settings',
  terminal: 'Terminal',
};
const titles = {
  ...sceneApps,
  about: 'About me',
  contact: 'New Message',
  resume: 'Résumé.pdf',
  settings: 'Desktop Settings',
  terminal: 'Terminal',
};

// Maintain a separate stack from the browser history. Switching windows
// never destroys an open document, a draft, or the selected entry in a 3D app.
export function windowManager(root, reduced, changed) {
  const stack = [];
  let parked = [];
  const guide = document.createElement('div');
  guide.className = 'mx-snap';
  guide.hidden = true;
  root.append(guide);
  const canTile = () => root.clientWidth >= 900 && root.clientHeight >= 435;
  const finder = root.querySelector('.mc-window');
  const apps = { finder };
  const front = () => stack.at(-1);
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
    frame.innerHTML = '<div class="mx-title" data-drag><b>' + title + '</b></div><div class="mx-content"></div>';
    frame.firstElementChild.prepend(finder.querySelector('.mc-lights').cloneNode(true));
    const grip = document.createElement('span');
    grip.className = 'mx-grip';
    grip.setAttribute('aria-hidden', 'true');
    frame.append(grip);
    root.insertBefore(frame, root.querySelector('#mac-dock'));
    apps[key] = frame;
  }
  const content = (key) => apps[key].querySelector('.mx-content');
  function refresh() {
    for (const [key, node] of Object.entries(apps)) {
      node.style.zIndex = String(2 + stack.indexOf(key));
      node.classList.toggle('mx-back', key !== front());
      handle(key).setAttribute('aria-expanded', String(stack.includes(key)));
      handle(key).toggleAttribute('data-running', !!node.dataset.minimized || stack.includes(key));
    }
    root.classList.toggle('mc-home', !front());
    appBar.textContent = names[front()] || 'Finder';
  }
  function motion(node, frames, duration = 220) {
    if (!reduced.matches) return node.animate(frames, { duration, easing: 'cubic-bezier(.2,.77,.24,1)' });
  }
  function cancel(node) {
    node.getAnimations().forEach((a) => a.cancel());
  }
  function toIcon(key, source) {
    const app = apps[key],
      icon = (source || handle(key)).getBoundingClientRect(),
      rect = app.getBoundingClientRect();
    return {
      transform:
        'translate(' +
        (icon.x + icon.width / 2 - rect.x - rect.width / 2) +
        'px,' +
        (icon.y + icon.height / 2 - rect.y - rect.height / 2) +
        'px) scale(.08)',
      opacity: 0,
    };
  }
  function remove(key) {
    const i = stack.indexOf(key);
    if (i !== -1) stack.splice(i, 1);
  }
  function show(key, animate = true, source = null) {
    const node = apps[key];
    if (!node) return;
    const hidden = !stack.includes(key);
    cancel(node);
    node.hidden = false;
    const origin =
      animate && hidden && !reduced.matches && (source || node.dataset.minimized || !front())
        ? toIcon(key, source)
        : null;
    parked = parked.filter((k) => k !== key);
    delete node.dataset.minimized;
    remove(key);
    stack.push(key);
    refresh();
    if (animate && hidden) {
      motion(
        node,
        [origin || { opacity: 0, transform: 'scale(.93) translateY(12px)' }, { opacity: 1, transform: 'none' }],
        origin ? 310 : 210,
      );
    }
  }
  function close(minimize = false) {
    const key = front(),
      node = apps[key];
    if (!node) return;
    cancel(node);
    if (minimize) node.dataset.minimized = 'true';
    remove(key);
    refresh();
    node.style.zIndex = String(2 + stack.length);
    const anim = motion(
      node,
      [{ opacity: 1, transform: 'none' }, minimize ? toIcon(key) : { opacity: 0, transform: 'scale(.96)' }],
      minimize ? 315 : 125,
    );

    const finish = () => {
      node.hidden = true;
      if (!minimize) {
        clearSize(node);
        unpin(node);
      }
    };
    if (anim) anim.onfinish = finish;
    else finish();
    changed(front(), true);
  }
  function unpin(node) {
    node.classList.remove('mc-max');
    delete node.dataset.tile;
  }
  const pinned = (node) => !!node.dataset.tile || node.classList.contains('mc-max');
  function zoom() {
    const node = apps[front()];
    if (node) tile(pinned(node) ? '' : 'max');
  }
  function tile(side) {
    const node = apps[front()];
    if (!node || (side && side !== 'max' && !canTile())) return;
    const from = node.getBoundingClientRect();
    cancel(node);
    unpin(node);
    if (side === 'max') node.classList.add('mc-max');
    else if (side) node.dataset.tile = side;
    const to = node.getBoundingClientRect();
    const dx = from.left - to.left + (from.width - to.width) / 2;
    const dy = from.top - to.top + (from.height - to.height) / 2;
    motion(node, [
      {
        transform:
          'translate(' +
          dx +
          'px,' +
          dy +
          'px) scale(' +
          from.width / to.width +
          ',' +
          from.height / to.height +
          ')',
      },
      { transform: 'none' },
    ]);
  }
  function clearSize(node) {
    node.style.translate = '';
    node.style.removeProperty('--manual-width');
    node.style.removeProperty('--manual-height');
  }
  function toggleDesktop() {
    if (front()) desktop();
    else if (parked.length) {
      for (const key of parked) show(key, false);
    } else return;
    changed(front(), true);
  }
  function desktop() {
    if (stack.length) parked = stack.slice();
    for (const key of stack) {
      const node = apps[key];
      cancel(node);
      node.hidden = true;
      node.dataset.minimized = 'true';
    }
    stack.length = 0;
    refresh();
  }
  function reset() {
    parked = [];
    stack.length = 0;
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
    for (const app of Object.values(apps)) {
      clearSize(app);
      if (!canTile()) delete app.dataset.tile;
    }
  }).observe(root);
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
      if (node && e.button === 0 && e.target.matches('.mx-grip')) {
        const rect = node.getBoundingClientRect();
        drag = { node, left: rect.left, top: rect.top, resize: true, grip: e.target };
        drag.grip.setPointerCapture(e.pointerId);
        return;
      }
      if (
        !node ||
        e.button !== 0 ||
        !e.target.closest('[data-drag]') ||
        e.target.closest('a,button,input,textarea')
      )
        return;
      const box = node.getBoundingClientRect();
      drag = {
        node,
        x: e.clientX - box.left,
        y: e.clientY - box.top,
        grip: e.target.closest('[data-drag]'),
        startX: e.clientX,
        startY: e.clientY,
        width: box.width,
      };
      drag.grip.setPointerCapture(e.pointerId);
    },
    true,
  );
  root.addEventListener('pointermove', (e) => {
    if (!drag?.grip.hasPointerCapture(e.pointerId)) return;
    const { node } = drag;
    if (drag.resize) {
      const { top, left } = drag;
      const w = Math.min(root.clientWidth - left - 5, Math.max(355, e.clientX - left + 6));
      const h = Math.min(root.clientHeight - top - 6, Math.max(268, e.clientY - top + 6));
      node.style.setProperty('--manual-width', w + 'px');
      node.style.setProperty('--manual-height', h + 'px');
      node.style.translate = left - node.offsetLeft + 'px ' + (top - node.offsetTop) + 'px';
      return;
    }
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return;
    drag.moved = true;
    if (pinned(node)) {
      cancel(node);
      unpin(node);
      drag.x = (drag.x / drag.width) * node.offsetWidth;
    }
    const bar = root.querySelector('.mc-bar').offsetHeight;
    const edge =
      canTile() &&
      (e.clientX <= 10
        ? 'left'
        : e.clientX >= root.clientWidth - 10
          ? 'right'
          : e.clientY <= bar + 3
            ? 'max'
            : '');
    guide.hidden = !edge;
    if (edge) guide.dataset.tile = edge;
    const left = Math.max(0, Math.min(root.clientWidth - node.offsetWidth, e.clientX - drag.x));
    const top = Math.max(
      bar,
      Math.min(
        root.clientHeight - Math.min(node.offsetHeight, root.clientWidth < 700 ? root.clientHeight : 154) - 65,
        e.clientY - drag.y,
      ),
    );
    node.style.translate = left - node.offsetLeft + 'px ' + (top - node.offsetTop) + 'px';
  });
  function endDrag(e) {
    if (!drag || e.target !== drag.grip) return;
    if (e.type === 'pointerup' && !guide.hidden && drag.node === apps[front()]) tile(guide.dataset.tile);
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
  return { topScene, desktop, toggleDesktop, canTile, tile, apps, show, zoom, close, front, reset, content };
}
