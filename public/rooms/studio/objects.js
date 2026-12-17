import * as T from '/vendor/three180/three.module.min.js';
import { makeLamp } from '/four/house/lamp.js';
import { cover } from '../covers.js';
import { objectModels, objectFinishes } from './table-objects.js';

// Colours from each cover. The footprint is the half-width, half-depth,
// corner radius and horizontal offset of the base, in centimetres.
const studies = {
  aura: { paper: 0x3c1719, light: 0x9a4224, base: [10, 10, 10, 0], height: 61, yaw: 0 },
  bot: { paper: 0x0b192c, light: 0x297094, base: [10, 7.5, 1, 0], height: 60, yaw: -0.39 },
  editor: { paper: 0x102b26, light: 0x51997c, base: [14, 8.5, 1, 0], height: 53, yaw: 0.45 },
  films: { paper: 0x311822, light: 0xac5032, base: [17.5, 8.5, 3, -2], height: 62, yaw: -0.64 },
  portfolio: { paper: 0x102936, light: 0x539396, base: [14, 11, 1, 0], height: 63, yaw: -0.5 },
};

// Project the contact shadow onto the floor in the same pass as the backdrop.
// The camera stays fixed, so the floor remains registered as the model spins.
function backdrop(camera, study, distance) {
  const uniforms = {
    paper: { value: new T.Color(study.paper).convertLinearToSRGB() },
    light: { value: new T.Color(study.light).convertLinearToSRGB() },
    base: { value: new T.Vector4(...study.base) },
    lens: { value: new T.Vector2() },
    focal: { value: distance },
    pitch: { value: new T.Vector2(-Math.sin(camera.rotation.x), Math.cos(camera.rotation.x)) },
    turn: { value: new T.Vector2() },
    power: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv - .5;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform vec3 paper, light;
      uniform vec4 base;
      uniform vec2 lens, pitch, turn;
      uniform float power, focal;
      float falloff(vec2 p) { return exp(-dot(p,p)); }
      void main() {
        vec2 p = v * lens;
        float wash = falloff((p + vec2(9.,4.)) / vec2(49.,39.));
        vec3 c = mix(paper, light, wash);
        vec3 ray = vec3(p.x, p.y * pitch.y - focal * pitch.x, -p.y * pitch.x - focal * pitch.y);
        if (ray.y < 0.) {
          vec2 q = cameraPosition.xz - ray.xz * cameraPosition.y / ray.y;
          vec2 local = mat2(turn.x,turn.y,-turn.y,turn.x) * q;
          vec2 edge = abs(local - vec2(base.w,0.)) - base.xy + base.z;
          float d = max(0.,length(max(edge,0.)) - base.z);
          c += vec3(.11,.1,.09) * falloff((q + vec2(19.,12.)) / vec2(54.,45.));
          c += vec3(.62,.33,.11) * power * falloff(q / 34.);
          c += vec3(.4,.2,.08) * power * falloff(q / vec2(6.,50.));
          c *= 1. - .53 * falloff((q - vec2(14.,-6.)) / vec2(24.,12.)) * (1.-power);
          c *= 1. - .43 * exp(-d * .24) - .52 * exp(-d * 2.5);
        }
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        gl_FragColor = vec4(c + .022 * (grain - .5),1.);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

function glow(parent, x, y, z, size, color, opacity) {
  const disk = document.createElement('canvas');
  disk.width = disk.height = 128;
  const ctx = disk.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.44, '#ffffff40');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      color,
      opacity,
      map: new T.CanvasTexture(disk),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}

// A pair of strip lights on the polished edges, without an HDR environment.
function reflections(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    vec3 r = reflect(-normalize(vViewPosition), normal);
    vec3 point = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
    vec3 a = (r - normalize(vec3(-.95,.34,.1))) * vec3(4.,1.5,6.);
    vec3 b = (r - normalize(vec3(.9,.65,-.52))) * vec3(4.,1.3,10.);
    outgoingLight *= .64 + .43 * smoothstep(-6.,35.,point.y - point.x*.38);
    outgoingLight *= .2 + .8 * smoothstep(-.4,4.,point.y);
    outgoingLight += (.18 + metalnessFactor) * (.9 * exp(-dot(a,a)) + .7 * exp(-dot(b,b)));
    float band = r.y - r.x*.38;
    outgoingLight += vec3(.65,.81,1.) * (.026 + .25 * metalnessFactor)
                      * smoothstep(.16, .2, band) * (1. - smoothstep(.2, .48, band));
    #include <opaque_fragment>
  `,
  );
}

function build(scene, model, item, request, signal) {
  const key = new T.DirectionalLight(0xffebd1, 2.2);
  const rim = new T.DirectionalLight(0xffe8c4, 3.6);
  key.position.set(-4, 5, 3);
  rim.position.set(2, 2, -4);
  scene.add(key, rim, new T.HemisphereLight(0xe6efff, 0xad816e, 1.47));
  if (item.id === 'aura') {
    model.scale.setScalar(60);
    const lamp = makeLamp(model, glow);
    // A single spun brass pull makes the rotation of the round shade legible.
    const profile = [
      [0, 0.144],
      [0.011, 0.148],
      [0.015, 0.157],
      [0.014, 0.164],
      [0.005, 0.178],
    ];
    for (let i = 0; i < 13; i++) {
      const h = 0.184 + i * 0.014;
      profile.push([0.0025, h], [0.005, h + 0.004], [0.0025, h + 0.008]);
    }
    const pull = new T.Mesh(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        16,
      ),
      new T.MeshStandardMaterial({ color: 0xcb864e, metalness: 0.5, roughness: 0.32 }),
    );
    pull.position.set(0.215, 0, 0.145);
    model.add(pull);
    return (_, power) => lamp(power, 0, 0);
  }
  let screen;
  if (item.id === 'portfolio' || item.id === 'editor') {
    const panel = document.createElement('canvas');
    panel.width = 768;
    panel.height = 444;
    const map = new T.CanvasTexture(panel);
    map.colorSpace = T.SRGBColorSpace;
    screen = new T.MeshBasicMaterial({ map });
    const image = new Image();
    image.addEventListener(
      'load',
      () => {
        const crop = item.id === 'portfolio' ? [403, 46, 157, 60] : [307, 0, 312, 180];
        panel.getContext('2d').drawImage(image, ...crop, 0, 0, panel.width, panel.height);
        map.needsUpdate = true;
        request();
      },
      { signal },
    );
    image.src = cover(item);
  }
  const finishes = objectFinishes(screen);
  for (const material of Object.values(finishes)) {
    if (material?.isMeshStandardMaterial) material.onBeforeCompile = reflections;
  }
  return objectModels[item.id](model, finishes);
}

let renderer, unmount;
function studio() {
  if (renderer) return renderer;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
  if (!context) return;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  canvas.setAttribute('aria-hidden', 'true');
  renderer = new T.WebGLRenderer({ canvas, context });
  return renderer;
}

export function mountObject(host, item, reduced) {
  if (!Object.hasOwn(studies, item.id)) return () => {};
  unmount?.();
  const view = studio();
  if (!view) return () => {};
  const canvas = view.domElement;
  const study = studies[item.id];
  const scene = new T.Scene();
  const model = new T.Group();
  const camera = new T.PerspectiveCamera(24, 1, 1, 300);
  const center = study.height * 0.35;
  camera.rotation.x = -0.19;
  camera.position.set(0, center, 0);
  const distance = 144;
  camera.translateZ(distance);
  const sweep = backdrop(camera, study, distance);
  const { lens, turn, power } = sweep.material.uniforms;
  scene.add(sweep, model);
  const controller = new AbortController();
  const { signal } = controller;
  const animate = build(scene, model, item, request, signal);
  let frame,
    wake,
    last = 0,
    time = 0,
    seen = false,
    sized = false,
    dirty = true;
  let lost = view.getContext().isContextLost();
  let drag,
    yaw = study.yaw,
    velocity = 0;
  const still = () => reduced?.matches ?? !!reduced;

  function queue() {
    if (!frame && !wake && seen && sized && !lost && !document.hidden && !signal.aborted) {
      frame = requestAnimationFrame(draw);
    }
  }
  function request() {
    dirty = true;
    queue();
  }
  function draw(now) {
    frame = 0;
    if (!seen || !sized || lost || document.hidden || signal.aborted) return;
    const dt = Math.min((now - last) / 1000, 0.06);
    if (!dirty && !drag && time > 1 && !velocity && dt < 0.032) return queue();
    // On phones a covered window can stay in the viewport with visibility:hidden.
    if (host.checkVisibility?.({ visibilityProperty: true, checkVisibilityCSS: true }) === false) {
      wake = setTimeout(() => {
        wake = 0;
        request();
      }, 300);
      return;
    }
    last = now;
    dirty = false;
    const moving = !still();
    time += moving ? dt : 0;
    if (moving && !drag) {
      yaw += dt * velocity;
      velocity *= Math.exp(-6 * dt);
      if (Math.abs(velocity) < 0.02) velocity = 0;
    }
    const entrance = moving ? Math.pow(Math.max(0, 1 - time / 0.9), 3) : 0;
    const angle = yaw - 0.48 * entrance + 0.06 * Math.sin(time * 0.75);
    power.value = item.id === 'aura' ? 0.95 - 0.34 * entrance + 0.045 * Math.sin(time * 1.3) : 0;
    turn.value.set(Math.cos(angle), Math.sin(angle));
    model.rotation.y = angle;
    animate?.(time, power.value);
    view.render(scene, camera);
    if (canvas.style.visibility) canvas.style.visibility = '';
    if (moving) queue();
  }

  const resize = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    sized = w > 0 && h > 0;
    if (!sized) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(950000 / (w * h)));
    view.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    camera.aspect = w / h;
    const height = Math.max(study.height, 69 / camera.aspect);
    camera.fov = (2 * Math.atan(height / (2 * distance)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    lens.value.set(camera.aspect * height, height);
    request();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    request();
  });
  visibility.observe(host);
  resize.observe(host);
  canvas.style.visibility = 'hidden';
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      lost = true;
      canvas.style.visibility = 'hidden';
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      request();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', request, { signal });
  reduced?.addEventListener?.('change', request, { signal });
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = e;
      velocity = 0;
      canvas.style.cursor = 'grabbing';
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (drag?.pointerId !== e.pointerId) return;
      const delta = ((e.clientX - drag.clientX) * 6) / canvas.clientWidth;
      yaw += delta;
      velocity = T.MathUtils.clamp((delta * 1000) / Math.max(8, e.timeStamp - drag.timeStamp), -6, 6);
      drag = e;
      request();
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    (e) => {
      if (drag?.pointerId !== e.pointerId) return;
      if (e.timeStamp - drag.timeStamp > 70 || still()) velocity = 0;
      drag = undefined;
      canvas.style.cursor = 'grab';
    },
    { signal },
  );
  host.append(canvas);
  unmount = () => {
    if (signal.aborted) return;
    unmount = undefined;
    controller.abort();
    resize.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(wake);
    canvas.remove();
    canvas.style.cursor = 'grab';
    const resources = new Set();
    scene.traverse(({ geometry, material, isSprite }) => {
      // Sprites use a global geometry owned by Three.js.
      if (geometry && !isSprite) resources.add(geometry);
      if (material) resources.add(material);
      if (material?.map) resources.add(material.map);
    });
    for (const resource of resources) resource.dispose();
    view.renderLists.dispose();
    view.setSize(1, 1, false);
  };
  return unmount;
}
