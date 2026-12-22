import { recall, store } from './visit.js';
import { appIcons } from './app-icons.js';

// Use the same artwork as Finder and the Dock on both the physical and full-screen desktop.
export function desktopFiles(labels) {
  return [...Object.keys(appIcons), 'resume']
    .map((key) => {
      const src = key === 'resume' ? '/rooms/studio/resume-1.svg' : appIcons[key];
      return `<button data-launch="${key}" aria-pressed="false" title="Double-click to open ${labels[key]}">
      <span class="df-icon"><img draggable="false" alt="" src="${src}"></span>
      <span class="df-name">${labels[key]}</span>
    </button>`;
    })
    .join('');
}

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
export function mountFiles(area, open) {
  const buttons = Array.from(area.querySelectorAll('button'));
  const rect = document.createElement('span');
  rect.className = 'df-selection';
  rect.hidden = true;
  area.append(rect);
  const selected = new Set();
  const positions = new Map();
  const saved = recall('positions');
  for (const item of buttons) {
    const point = saved?.[item.dataset.launch];
    if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) positions.set(item, point);
  }
  function rememberPositions() {
    store('positions', Object.fromEntries(
      Array.from(positions, ([button, { x, y }]) => [button.dataset.launch, { x, y }]),
    ));
  }
  let pointer,
    moved = false,
    size = 68,
    primary;
  const set = (item, on) => {
    if (on) {
      selected.add(item);
      primary = item;
    } else {
      selected.delete(item);
      if (primary === item) primary = Array.from(selected).at(-1);
    }
    if (item.getAttribute('aria-pressed') !== String(on)) item.setAttribute('aria-pressed', String(on));
  };
  function select(item) {
    for (const b of buttons) set(b, b === item);
  }
  function layout() {
    const width = area.clientWidth,
      height = area.clientHeight;
    if (!width || !height) return;
    const w = buttons[0].offsetWidth,
      h = buttons[0].offsetHeight;
    const rows = Math.max(1, Math.floor((height + 6) / (h + 6)));
    buttons.forEach((item, i) => {
      const pos = positions.get(item);
      const x = pos ? pos.x * (width - w) : width - w - Math.floor(i / rows) * (w + 6);
      const y = pos
        ? pos.y * (height - h)
        : (i % rows) * Math.min(h + 15, (height - h) / Math.max(1, Math.min(rows, buttons.length) - 1));
      item.style.left = Math.round(clamp(x, 0, width - w)) + 'px';
      item.style.top = Math.round(clamp(y, 0, height - h)) + 'px';
    });
  }
  const cleanUp = () => {
    positions.clear();
    rememberPositions();
    layout();
  };
  const setSize = (px) => {
    size = clamp(px, 48, 88);
    area.style.setProperty('--file-size', size + 'px');
    layout();
  };
  const observer = new ResizeObserver(layout);
  observer.observe(area);
  observer.observe(buttons[0]);

  area.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pointer) return;
    moved = false;
    const item = e.target.closest('button');
    const multiple = e.metaKey || e.shiftKey || e.ctrlKey;
    if (item && multiple) set(item, !selected.has(item));
    else if (!item || !selected.has(item)) select(item);
    const bounds = area.getBoundingClientRect();
    pointer = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      item,
      multiple,
      bounds,
      width: bounds.width - buttons[0].offsetWidth,
      height: bounds.height - buttons[0].offsetHeight,
      boxes: item ? null : buttons.map((b) => b.getBoundingClientRect()),
      group: [...selected].map((b) => ({ b, x: b.offsetLeft, y: b.offsetTop })),
    };
    (item || area).setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointermove', (e) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const { x, y, item, group, bounds } = pointer;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (!moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 4)) return;
    moved = true;
    if (!item) {
      const left = Math.min(x, e.clientX),
        top = Math.min(y, e.clientY);
      rect.hidden = false;
      rect.style.translate = left - bounds.x + 'px ' + (top - bounds.y) + 'px';
      rect.style.width = Math.abs(dx) + 'px';
      rect.style.height = Math.abs(dy) + 'px';
      pointer.boxes.forEach((r, i) => {
        set(
          buttons[i],
          left < r.right && left + Math.abs(dx) > r.left && top < r.bottom && top + Math.abs(dy) > r.top,
        );
      });
    } else if (group.length) {
      const { width: w, height: h } = pointer;
      const shiftX = clamp(dx, -Math.min(...group.map((a) => a.x)), w - Math.max(...group.map((a) => a.x)));
      const shiftY = clamp(dy, -Math.min(...group.map((a) => a.y)), h - Math.max(...group.map((a) => a.y)));
      // Commit coordinates once on release. During the drag, translate
      // the selected icons together without reading or changing layout.
      pointer.shift = { x: shiftX, y: shiftY };
      for (const { b } of group) b.style.translate = shiftX + 'px ' + shiftY + 'px';
    }
  });
  area.addEventListener('lostpointercapture', (e) => {
    if (pointer?.id !== e.pointerId) return;
    rect.hidden = true;
    if (pointer.shift) {
      const { group, shift, width, height } = pointer;
      for (const { b, x, y } of group) {
        b.style.translate = '';
        positions.set(b, { x: (x + shift.x) / Math.max(width, 1), y: (y + shift.y) / Math.max(height, 1) });
      }
      rememberPositions();
      layout();
    }
    pointer = null;
  });
  area.addEventListener('click', (e) => {
    const item = e.target.closest('button');
    if (!item || e.metaKey || e.shiftKey || e.ctrlKey || (e.detail && moved)) return;
    select(item);
    if (!e.detail || e.pointerType === 'touch' || e.detail >= 2) open(item);
  });
  function step(dir) {
    const n = buttons.indexOf(primary);
    const i = n < 0 ? (dir > 0 ? 0 : buttons.length - 1) : (n + dir + buttons.length) % buttons.length;
    select(buttons[i]);
    primary.focus({ preventScroll: true });
  }
  return {
    select,
    cleanUp,
    setSize,
    getSize: () => size,
    didDrag: () => moved,
    step,
    selectAll: () => buttons.forEach((b) => set(b, true)),
    current: () => primary,
  };
}
