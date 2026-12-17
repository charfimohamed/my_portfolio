// Reuse the real windows in Mission Control. No scene copies, layout resizes
// or extra renderers. The transparent hit areas also act as keyboard targets.
export function switcher(root, windows, reduced, focusApp) {
  const layer = document.createElement('div');
  layer.className = 'ms-overview';
  layer.setAttribute('role', 'dialog');
  layer.hidden = true;
  root.append(layer);
  let keys,
    current,
    saved,
    flights = [];
  const dock = (key) => root.querySelector('[data-app="' + key + '"]');
  const label = (key) => dock(key).getAttribute('aria-label');
  function close(chosen) {
    if (layer.hidden) return;
    root.classList.remove('ms-open', 'ms-tiles');
    layer.hidden = true;
    layer.replaceChildren();
    for (const { node, effect } of flights) {
      const from = getComputedStyle(node).transform;
      effect.cancel();
      if (!reduced.matches)
        node.animate([{ transform: from }, { transform: 'none' }], {
          duration: 220,
          easing: 'cubic-bezier(.22,.77,.27,1)',
        });
    }
    flights = [];
    if (!chosen) saved?.focus({ preventScroll: true });
    else {
      focusApp(chosen);
      const picked = windows.apps[chosen];
      if (chosen !== 'terminal') {
        picked.tabIndex = -1;
        picked.focus({ preventScroll: true });
      }
    }
  }
  function select(i) {
    current = (i + keys.length) % keys.length;
    [...layer.children].forEach((button, n) => button.setAttribute('aria-pressed', n === current));
    layer.children[current].focus({ preventScroll: true });
  }
  function show(tiles) {
    if (!layer.hidden) return close();
    keys = tiles ? windows.visibleKeys() : windows.openKeys();
    if (!keys.length) return;
    saved = document.activeElement;
    root.classList.add('ms-open');
    root.classList.toggle('ms-tiles', tiles);
    layer.hidden = false;
    layer.setAttribute('aria-label', tiles ? 'Mission Control' : 'Switch apps');
    const w = root.clientWidth,
      h = root.clientHeight;
    const cols = Math.min(
      keys.length,
      Math.max(1, Math.round(Math.sqrt(keys.length * Math.max(0.6, (w / h) * 0.68)))),
    );
    const rows = Math.ceil(keys.length / cols);
    const cw = (w - 22) / cols,
      ch = (h - 40) / rows;
    const boxes = keys.map((k) => {
      const node = windows.apps[k];
      if (tiles) node.getAnimations().forEach((a) => a.finish());
      return node.getBoundingClientRect();
    });
    keys.forEach((k, i) => {
      const button = document.createElement('button');
      const name = document.createElement('span');
      name.textContent = label(k);
      const icon = dock(k).querySelector('img').cloneNode();
      button.onclick = () => close(k);
      button.onpointermove = () => {
        if (i !== current) select(i);
      };
      if (tiles) {
        const node = windows.apps[k],
          box = boxes[i];
        const row = Math.floor(i / cols),
          count = Math.min(cols, keys.length - row * cols);
        const x = w / 2 + cw * ((i % cols) - (count - 1) / 2);
        const y = (row + 0.5) * ch + 10;
        const scale = Math.min(1, (cw - 24) / box.width, (ch - 48) / box.height);
        const dx = x - box.x - box.width / 2,
          dy = y - box.y - box.height / 2;
        const transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')';
        const effect = node.animate([{ transform: 'none' }, { transform }], {
          duration: reduced.matches ? 0 : 255,
          easing: 'cubic-bezier(.19,.83,.28,1)',
          fill: 'forwards',
        });
        flights.push({ node, effect });
        Object.assign(button.style, {
          width: box.width * scale + 'px',
          height: box.height * scale + 'px',
          left: x + 'px',
          top: y + 'px',
        });
        name.prepend(icon);
        button.append(name);
      } else button.append(icon, name);
      layer.append(button);
    });
    select(tiles || !windows.front() ? 0 : 1);
  }
  layer.onclick = (e) => {
    if (e.target === layer) close();
  };
  function keyboard(e) {
    if (layer.hidden) return false;
    e.preventDefault();
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter' || e.key === ' ') close(keys[current]);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey))
      select(current - 1);
    else if (['Tab', 'ArrowRight', 'ArrowDown'].includes(e.key) || e.code === 'Backquote')
      select(current + 1);
    return true;
  }
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Control' && !layer.hidden && !root.classList.contains('ms-tiles')) close(keys[current]);
  });
  for (const type of ['blur', 'resize']) window.addEventListener(type, () => close());
  return { show, close, keyboard };
}
