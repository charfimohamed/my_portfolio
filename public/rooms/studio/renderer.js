// One context for the desk and all the apps. The live canvas follows the
// foreground window. Each other window retains a single still frame.
import * as T from '/vendor/three180/three.module.min.js';
import { oakFinish } from './atelier.js';
import { createStudio } from './studio.js';
import { hitObject, install, appCamera } from './views.js';

const { clamp, damp } = T.MathUtils;
const load = {
  education: () => import('/scripts/room/campus.js').then((m) => [m.createCampus]),
  experience: () => import('/scripts/room/factory.js').then((m) => [m.createFactory]),
  projects: () =>
    Promise.all([import('/scripts/room/lakeside.js'), import('../reading.js')]).then(([a, b]) => [
      a.createLakeside,
      b.addReadingLamp,
    ]),
};

export function createWorld(stage, context, reduced) {
  const canvas = stage.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.autoClear = false;
  const assets = new Map();
  const target = new T.Vector2(),
    look = new T.Vector2(),
    ray = new T.Raycaster();
  const lampTarget = new T.Vector3();
  let studio,
    wood,
    viewport = stage,
    lamp,
    lost = false,
    last = 0,
    width,
    height,
    inspect = 0,
    wide = 0;
  const reducedFrames = new Map();

  function preload(key) {
    if (lost || assets.has(key)) return;
    const asset = {};
    assets.set(key, asset);
    load[key]()
      .then(([create, addLamp]) => {
        asset.create = () => {
          const inside = create(),
            scene = new T.Scene();
          const light = addLamp?.(inside.object);
          scene.add(inside.object);
          const update = install(key, scene);
          return {
            camera: new T.PerspectiveCamera(48, 1, 0.024, 250),
            draw(state, time) {
              update(state);
              light?.(state.lit);
              inside.update(time);
              renderer.render(scene, this.camera);
            },
          };
        };
      })
      .catch(fail);
  }
  function resize() {
    width = Math.max(1, viewport.clientWidth);
    height = Math.max(1, viewport.clientHeight);
    const budget = matchMedia('(pointer:coarse)').matches ? 1750000 : 3100000;
    const ratio = Math.min(devicePixelRatio, 1.75, Math.sqrt(budget / (width * height)));
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    reducedFrames.clear();
  }
  window.addEventListener('studio-light', () => reducedFrames.delete('home'));
  const resetLook = () => target.set(0, 0);
  const mark = (enabled) => {
    lost = !enabled;
    document.body.classList.toggle('webgl', enabled);
    if (!enabled) canvas.style.visibility = 'hidden';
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
  reduced.addEventListener('change', () => reducedFrames.clear());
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
    // The desk only needs another still when the wood texture finishes
    // loading, the viewport changes, or the desktop gives the canvas back.
    if (home) {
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
        const input = [state.index, state.wide, state.aura, state.lit, state.posterRevision].join(':');
        if (!force && reducedFrames.get(key) === input) return;
        reducedFrames.set(key, input);
      }
    }
    canvas.style.visibility = '';
    renderer.state.buffers.depth.setMask(true);
    renderer.state.buffers.color.setMask(true);
    renderer.setClearColor(0xf4eee1, home ? 0 : 1);
    renderer.clear();
    if (home) {
      studio ||= createStudio(renderer, null, wood);
      studio.draw({ width, height, time, clock, energy, look, motion });
      return;
    }
    const view = asset.view,
      camera = view.camera;
    camera.aspect = width / height;
    wide = motion ? damp(wide, +state.wide, 5, dt) : +state.wide;
    inspect = motion ? damp(inspect, +state.aura, 6.5, dt) : +state.aura;
    // appCamera blends from the close-up to the active project's normal view.
    camera.position.set(2.69 + look.x * 0.055, 1.037 + look.y * 0.033, -3.36);
    camera.rotation.set(-0.196 + look.y * 0.075, -0.421 - look.x * 0.06, 0, 'YXZ');
    camera.fov = (Math.atan(0.5 * Math.max(0.745, 0.915 / camera.aspect)) * 360) / Math.PI;
    appCamera(state, camera, 0, 1, look, wide, inspect);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    if (key === 'projects' && state.aura) {
      lampTarget.set(3.23, 0.82, -4.57).project(camera);
      lamp.style.width = clamp(Math.min(width * 0.52, height * 0.49), 58, 550) + 'px';
      lamp.style.left = (lampTarget.x + 1) * 50 + '%';
      lamp.style.top = (1 - lampTarget.y) * 50 + '%';
    }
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
    mount(host, light) {
      viewport = host || stage;
      lamp = light;
      if (canvas.parentElement !== viewport) viewport.prepend(canvas);
      resetLook();
      look.set(0, 0);
      inspect = wide = 0;
      resize();
    },
    lookAround: (x, y) => target.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    get enabled() {
      return !lost;
    },
  };
}
