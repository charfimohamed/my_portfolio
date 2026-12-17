// One context for the desk and all the apps. The live canvas follows the
// foreground window. Each other window retains a single still frame.
import * as T from '/vendor/three180/three.module.min.js';
import { oakFinish } from './atelier.js';
import { deskBudget } from './desk-budget.js';
import { createStudio } from './studio.js';
import { hitObject, appCamera } from './views.js';

const { clamp, damp } = T.MathUtils;
const load = {
  education: () => import('./campuses.js').then((m) => [m.createSchools]),
  experience: () => import('./badges.js').then((m) => [m.createBadges]),
  projects: () =>
    Promise.all([
      import('/scripts/room/lakeside.js'),
      import('../reading.js'),
      import('./workbench.js'),
    ]).then(([a, b, c]) => [a.createLakeside, b.addReadingLamp, c.workbench]),
};

export function createWorld(stage, context, reduced) {
  const canvas = stage.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.autoClear = false;
  const assets = new Map();
  const budget = deskBudget();
  const coarse = matchMedia('(pointer: coarse)');
  const canAccumulate = renderer.extensions.has('EXT_color_buffer_float');
  const target = new T.Vector2(),
    look = new T.Vector2(),
    ray = new T.Raycaster();
  let studio,
    wood,
    viewport = stage,
    lost = false,
    last = 0,
    width,
    height,
    wide = 0;
  const reducedFrames = new Map();

  function preload(key) {
    if (lost || assets.has(key)) return;
    const asset = {};
    assets.set(key, asset);
    load[key]()
      .then(([create, addLamp, workbench]) => {
        asset.create = () => {
          const inside = create(),
            scene = new T.Scene();
          if (addLamp) inside.object.userData.setLamp = addLamp(inside.object);
          scene.add(inside.object);
          const update = workbench?.(scene);
          return {
            camera: new T.PerspectiveCamera(48, 1, 0.024, 250),
            draw(state, time) {
              update?.(state, time);
              inside.update(time, state, this.camera, look);
              renderer.render(scene, this.camera);
            },
          };
        };
      })
      .catch(fail);
  }
  function sizeBuffer() {
    const desk = viewport === stage;
    // The temporal path replaces the multisample colour and depth buffers.
    // Spend part of that memory on finer detail on high-density desktops.
    const temporal = desk && canAccumulate && !reduced.matches;
    const pixels = coarse.matches ? 1750000 : temporal ? 4350000 : 3100000;
    const density = desk ? Math.max(1.28, devicePixelRatio) : devicePixelRatio;
    const native = Math.min(density, temporal ? 2 : 1.85, Math.sqrt(pixels / (width * height)));
    // Only the 3D scene changes resolution. Text and the live desktop stay
    // at the browser's original resolution even on the lowest setting.
    const ratio = desk && !reduced.matches ? native * budget.scale : native;
    renderer.setDrawingBufferSize(width, height, ratio);
    reducedFrames.clear();
  }
  function resize() {
    width = Math.max(1, viewport.clientWidth);
    height = Math.max(1, viewport.clientHeight);
    budget.pause();
    sizeBuffer();
  }
  document.addEventListener('visibilitychange', () => budget.pause());
  window.addEventListener('studio-light', () => reducedFrames.delete('home'));
  const resetLook = () => target.set(0, 0);
  const mark = (enabled) => {
    lost = !enabled;
    document.body.classList.toggle('webgl', enabled);
    if (!enabled) {
      canvas.style.visibility = 'hidden';
      document.querySelector('#screen-start')?.removeAttribute('style');
    }
    const lamp = document.querySelector('#light');
    if (lamp) lamp.hidden = !enabled;
  };
  function fail(error) {
    console.warn('Using the static portfolio views.', error);
    mark(false);
    canvas.dispatchEvent(new Event('staticviews'));
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    mark(false);
    studio?.release();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    mark(true);
    resize();
  });
  window.addEventListener('pointermove', (e) => {
    if (viewport === stage && e.pointerType === 'mouse')
      target.set((2 * e.clientX) / width - 1, 1 - (2 * e.clientY) / height);
  });
  document.addEventListener('pointerleave', resetLook);
  window.addEventListener('resize', resize);
  reduced.addEventListener('change', resize);
  mark(true);
  resize();

  function draw(state, now, clock, energy, force = false) {
    if (lost) return;
    const key = state.view;
    const home = key === 'home' || key === 'intro';
    const motion = !reduced.matches;
    if (key === 'intro' && (!motion || clock >= 1.85)) {
      reducedFrames.delete('home');
      studio?.release();
      return;
    }
    // The desk only needs another still when a desk map finishes
    // loading, the viewport changes, or the desktop gives the canvas back.
    if (home) {
      // Keep progress toward higher detail across short interactions. The
      // idle loop and notebook deliberately omit frames.
      if (!motion || key !== 'home' || state.idle || state.reading)
        budget.pause(state.idle || !!state.reading);
      else if (budget.sample(now)) sizeBuffer();
      wood ||= oakFinish(renderer);
      if (!motion) {
        if (reducedFrames.get(key) === wood.version) return;
        reducedFrames.set(key, wood.version);
      }
    }
    const dt = clamp((now - last) * 0.001, 0, 0.085);
    last = now;
    if (!motion) resetLook();
    look.lerp(target, motion ? 1 - Math.exp(-dt * 4.2) : 1);
    const time = motion ? now / 1000 : 0;
    let asset;
    if (!home) {
      preload(key);
      asset = assets.get(key);
      if (!asset.create) {
        canvas.style.visibility = 'hidden';
        return;
      }
      asset.view ||= asset.create();
      // Keep the canvas static when reduced motion is requested. Resizing,
      // changing the selection, or toggling a control invalidates it.
      if (!motion) {
        const input = [
          state.index,
          state.wide,
          state.posterRevision,
          state.reverse,
          document.body.classList.contains('dusk'),
        ].join(':');
        if (!force && reducedFrames.get(key) === input) return;
        reducedFrames.set(key, input);
      }
    }
    canvas.style.visibility = '';
    renderer.state.buffers.depth.setMask(true);
    renderer.state.buffers.color.setMask(true);
    if (home) {
      studio ||= createStudio(renderer, null, wood);
      studio.draw({
        width,
        height,
        time,
        clock,
        energy,
        look,
        motion,
        level: budget.level,
        reading: state.reading,
      });
      return;
    }
    renderer.setClearColor(0xf4eee1, 1);
    renderer.clear();
    const view = asset.view,
      camera = view.camera;
    camera.aspect = width / height;
    wide = motion ? damp(wide, +state.wide, 5, dt) : +state.wide;
    camera.rotation.order = 'YXZ';
    appCamera(state, camera, 0, 1, look, wide, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    view.draw(state, time);
  }
  return {
    preload,
    resize,
    renderer,
    inspectStudio() {
      wood ||= oakFinish(renderer);
      studio ||= createStudio(renderer, null, wood);
      studio.release();
      reducedFrames.clear();
      return studio;
    },
    render(...args) {
      try {
        draw(...args);
      } catch (error) {
        fail(error);
      }
    },
    hit(state, x, y) {
      const camera = assets.get(state.view)?.view?.camera;
      if (lost || !camera) return false;
      ray.setFromCamera({ x, y }, camera);
      return hitObject(state, ray.ray);
    },
    mount(host) {
      viewport = host || stage;
      if (canvas.parentElement !== viewport) viewport.prepend(canvas);
      resetLook();
      look.set(0, 0);
      wide = 0;
      resize();
    },
    lookAround: (x, y) => target.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    get enabled() {
      return !lost;
    },
  };
}
