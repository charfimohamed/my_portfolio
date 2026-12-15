// All three apps share the iMac's WebGL context. Preserve the last
// rendered frame behind new windows when ownership changes.
export function sceneWindows({ windows, world, catalog }) {
  const apps = catalog.apps;
  const lamp = apps.projects.lamp;
  let mounted,
    active = false;
  function refresh() {
    catalog.refresh();
    active = true;
  }
  refresh();
  function snapshot(app, now, energy) {
    const source = app.viewport.querySelector('canvas');
    if (!source || !app.host.clientWidth || !world.enabled) return;
    world.render(app.state, now, 0, energy, true);
    if (source.style.visibility === 'hidden') return;
    const image = document.createElement('canvas');
    image.className = 'sc-still';
    image.width = app.host.clientWidth;
    image.height = app.host.clientHeight;
    image.getContext('2d').drawImage(source, 0, 0, image.width, image.height);
    app.viewport.prepend(image);
  }
  function draw(now, energy) {
    const key = windows.topScene();
    const next = apps[key];
    if (
      next?.state.demo ||
      next?.state.browse ||
      !world.enabled ||
      !next?.host.clientWidth ||
      !next.host.clientHeight
    )
      return;
    if (mounted !== next) {
      if (mounted) snapshot(mounted, now, energy);
      mounted = next;
      mounted.viewport.querySelector('.sc-still')?.remove();
      world.mount(mounted.viewport, lamp);
      active = true;
    }
    const foreground = windows.front() === key;
    if (!foreground && !active && !next.state.flight) return;
    active = foreground;
    next.update?.(now);
    world.render(next.state, now, 0, energy);
  }
  function release() {
    if (mounted) world.mount?.();
    mounted = null;
    for (const app of Object.values(apps)) app.viewport.querySelector('.sc-still')?.remove();
  }
  const resize = new ResizeObserver((entries) => {
    if (mounted?.host.clientWidth && entries.some((entry) => entry.target === mounted.host)) {
      world.resize?.();
      active = true;
    }
  });
  for (const app of Object.values(apps)) {
    const surface = app.host;
    resize.observe(surface);
    let drag;
    surface.onpointerdown = (e) => {
      if (!e.isPrimary || app.state.demo || app.state.browse || e.target.closest('button,a,.sc-copy,.sc-index'))
        return;
      if (e.pointerType !== 'mouse' || app.state.wide) drag = { x: e.clientX, y: e.clientY };
    };
    surface.onpointermove = (e) => {
      if (app.state.demo || app.state.browse || (mounted !== app && world.enabled) || e.target === lamp) return;
      const box = surface.getBoundingClientRect();
      if (drag) {
        const dx = (drag.x - e.clientX) / box.width;
        if (Math.abs(dx) > 0.04) surface.setPointerCapture(e.pointerId);
        world.lookAround?.(dx * 2, ((e.clientY - drag.y) / box.height) * 2);
      } else if (e.pointerType === 'mouse')
        world.lookAround?.(
          (2 * (e.clientX - box.left)) / box.width - 1,
          1 - (2 * (e.clientY - box.top)) / box.height,
        );
    };
    surface.onpointercancel = () => {
      drag = null;
      world.lookAround?.(0, 0);
    };
    surface.onpointerup = (e) => {
      if (!drag) return;
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      drag = null;
      if (
        !app.state.aura &&
        !app.state.wide &&
        e.pointerType !== 'mouse' &&
        Math.abs(x) > Math.max(44, surface.clientWidth * 0.12) &&
        Math.abs(x) > Math.abs(y) * 1.5
      )
        app.step(x < 0 ? 1 : -1);
      if (!app.state.wide) world.lookAround?.(0, 0);
    };
    surface.onpointerleave = (e) => {
      if (e.pointerType === 'mouse' && mounted === app) world.lookAround?.(0, 0);
    };
  }
  return { draw, release, refresh };
}
