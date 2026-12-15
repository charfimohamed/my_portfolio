const labels = ['Lounge', 'Kitchen', 'Bedroom'];
export function mount({ panel, signal, state, cue, reduced }) {
  const on = [state.lit, true, false];
  panel.innerHTML = `<div class="au-space"><div class="au-scene"><canvas aria-label="Apartment with three interactive lights"></canvas></div>
  <div class="au-footer"><div class="au-switches">${labels.map((name) => `<button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17c0-4-5-4-5-9a7 7 0 1 1 14 0c0 5-5 5-5 9M10 20h4M11 23h2" fill="none" stroke="currentColor"/></svg>${name}</button>`).join('')}</div>
  <div class="au-hint">Apartment demo</div></div></div>`;
  const area = panel.querySelector('.au-scene');
  const keys = [...panel.querySelectorAll('button')];
  let redraw;
  const sync = () => {
    keys.forEach((key, i) => key.setAttribute('aria-pressed', String(on[i])));
    state.lit = on[0];
    redraw?.();
  };
  const toggle = (i) => {
    on[i] = !on[i];
    sync();
    cue();
  };
  keys.forEach((key, i) => (key.onclick = () => toggle(i)));
  sync();
  const hint = panel.querySelector('.au-hint');
  function fallback() {
    if (signal.aborted) return;
    hint.textContent = 'Apartment demo';
    area.innerHTML = `<div class="au-plan">${labels.map((label, i) => `<button aria-label="Toggle ${label.toLowerCase()}">${label}</button>`).join('')}</div>`;
    const rooms = [...area.querySelectorAll('button')];
    rooms.forEach((b, i) => (b.onclick = () => toggle(i)));
    redraw = () => rooms.forEach((r, i) => r.setAttribute('aria-pressed', String(on[i])));
    sync();
  }
  if (!document.body.classList.contains('webgl')) return fallback();
  import('./demo-apartment.js')
    .then(({ apartment }) => {
      if (signal.aborted) return;
      hint.textContent = 'Drag to rotate · Simulated lights';
      redraw = apartment({ area, on, signal, toggle, reduced, fallback });
      sync();
    })
    .catch(fallback);
}
