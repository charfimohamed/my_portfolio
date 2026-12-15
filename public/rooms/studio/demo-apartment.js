import * as T from '/vendor/three180/three.module.min.js';

// Small cutaway study for Aura Home. Only repaint when a switch, view or size changes.
export function apartment({ area, on, signal, toggle, reduced, fallback }) {
  const canvas = area.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    eye = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 100);
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 18, 12);
  const mats = new Map();
  const material = (color) => {
    if (typeof color !== 'string') return color;
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.83 }));
    return mats.get(color);
  };
  function mesh(geometry, color, x, y, z, w = 1, h = 1, d = 1) {
    const object = new T.Mesh(geometry, material(color));
    object.position.set(x, y, z);
    object.scale.set(w, h, d);
    scene.add(object);
    return object;
  }
  const box = (color, ...args) => mesh(cube, color, ...args);
  const oval = (color, ...args) => mesh(ball, color, ...args);
  const cylinder = (c, x, y, z, r, h, r2 = r) => mesh(new T.CylinderGeometry(r, r2, h, 30), c, x, y, z);
  const basic = (color) => new T.MeshBasicMaterial({ color });
  const cloth = (c, x, y, z, w, h, d, round = 0.095) => {
    const shape = new T.BoxGeometry(w, h, d, 7, 7, 7),
      p = shape.attributes.position,
      n = shape.attributes.normal;
    const r = Math.min(round, h * 0.44, d * 0.44, w * 0.44);
    const hi = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
      lo = hi.clone().negate();
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i),
        b = v.clone().clamp(lo, hi),
        norm = v.sub(b).normalize();
      b.addScaledVector(norm, r);
      p.setXYZ(i, b.x, b.y, b.z);
      n.setXYZ(i, norm.x, norm.y, norm.z);
    }
    return mesh(shape, c, x, y, z);
  };
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, opacity] of [
    [0, 1],
    [0.24, 0.62],
    [0.65, 0.15],
    [1, 0],
  ])
    grad.addColorStop(at, 'rgba(255,255,255,' + opacity + ')');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const glowMap = new T.CanvasTexture(glowCanvas);
  const shade = new T.MeshBasicMaterial({
    map: glowMap,
    color: 0x140b0a,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  function ao(x, z, w, d, y = 0.023) {
    const plane = mesh(new T.PlaneGeometry(w, d), shade, x, y, z);
    plane.rotation.x = -Math.PI / 2;
  }
  const walnut = '#84523b',
    gold = '#cc9865',
    slate = '#1c2838',
    cream = '#fff4dc',
    wall = '#c6beaf',
    mint = '#92a591';
  scene.add(new T.HemisphereLight(0xd1dfff, 0xffbc99, 1.08));
  const moon = new T.DirectionalLight(0x9dc7ff, 1.25);
  moon.position.set(4, 8, 2);
  scene.add(moon);

  // Cutaway walls, plank floor and panoramic glazing.
  box('#444252', 0, -0.22, 0, 8.25, 0.42, 5.85);
  for (let i = 0; i < 25; i++)
    box(['#b17a55', '#ba865d', '#a66e53', '#b27e59'][i % 4], 0, -0.009, -2.76 + i * 0.23, 8, 0.05, 0.224);
  box(wall, 0, 1.17, -2.84, 8.25, 2.39, 0.16);
  box(wall, -4.02, 1.17, -2.07, 0.16, 2.39, 1.55);
  box(wall, -4.02, 1.17, 2.56, 0.16, 2.39, 0.65);
  box(wall, -4.02, 0.21, 0.47, 0.16, 0.45, 3.6);
  for (let i = 0; i <= 4; i++) box(slate, -4, 1.35, -1.34 + i * 0.9, 0.075, 1.95, 0.046);
  box(slate, -4, 2.31, 0.47, 0.075, 0.09, 3.6);
  const glass = new T.MeshStandardMaterial({ color: '#91c2f4', opacity: 0.3, transparent: true });
  box(glass, -4, 1.32, 0.47, 0.045, 1.85, 3.6);
  box(wall, 1.03, 1.06, -1.4, 0.15, 2.12, 2.8);
  box(wall, 1.03, 0.44, 2, 0.15, 0.88, 1.7);
  box(wall, 4.02, 0.2, 0, 0.17, 0.42, 5.78);
  for (let i = 0; i < 12; i++) box(walnut, 1.03, 0.96, 1.18 + i * 0.15, 0.1, 1.9, 0.053);
  ao(0, -2.74, 18, 1.3);
  ao(-3.9, 0, 1, 10);
  ao(1, -1.7, 1, 4);
  // Kitchen fronts, stone worktop, tap, sink, oven and island stools.
  for (let i = 0; i < 6; i++) {
    const x = -3.5 + 0.75 * i;
    box('#40535a', x, 0.45, -2.35, 0.73, 0.9, 0.79);
    box(gold, x, 0.72, -1.946, 0.26, 0.016, 0.018);
    if (i !== 3) box(walnut, x, 1.97, -2.54, 0.732, 0.64, 0.44);
  }
  box('#e3dbc9', -1.62, 0.94, -2.34, 4.62, 0.1, 0.92);
  box(slate, -1.25, 1.95, -2.45, 0.65, 0.7, 0.47);
  box(slate, -1.25, 1.006, -2.31, 0.73, 0.025, 0.57);
  box('#202632', -1.25, 0.49, -1.938, 0.65, 0.56, 0.025);
  box(gold, -1.25, 0.69, -1.91, 0.48, 0.03, 0.028);
  box('#465264', -2.97, 1, -2.36, 0.63, 0.03, 0.42);
  box(gold, -2.97, 1.18, -2.61, 0.04, 0.35, 0.04);
  box(gold, -2.97, 1.35, -2.52, 0.04, 0.04, 0.2);
  box(walnut, -1.46, 0.45, -0.95, 2.52, 0.89, 0.65);
  box(cream, -1.46, 0.93, -0.95, 2.75, 0.083, 0.79);
  ao(-1.46, -0.95, 4.4, 1.5);
  for (const x of [-2.19, -0.81]) {
    cylinder(slate, x, 0.38, -0.34, 0.053, 0.68);
    cylinder(slate, x, 0.06, -0.34, 0.21, 0.055);
    cylinder(gold, x, 0.73, -0.34, 0.25, 0.09);
    ao(x, -0.34, 0.85, 0.85);
  }
  // Living room.
  box('#baa696', -1.74, 0.035, 1.51, 3.39, 0.022, 2.19);
  for (let i = 0; i < 7; i++) box('#a78970', -2.91 + i * 0.44, 0.05, 1.51, 0.023, 0.008, 2.19);
  ao(-3.27, 1, 2.8, 4.4, 0.061);
  cloth('#d68a58', -3.24, 0.36, 1.1, 1.16, 0.44, 2.65);
  cloth('#c16f41', -3.64, 0.65, 1.1, 0.33, 0.83, 2.65);
  for (const z of [0.55, 1.65]) {
    cloth('#e59255', -3.1, 0.59, z, 0.87, 0.24, 1.06);
    cloth('#efaf78', -3.42, 0.854, z, 0.24, 0.56, 1.06).rotation.z = 0.14;
  }
  for (const z of [-0.17, 2.37]) cloth('#ce7b46', -3.24, 0.59, z, 1.11, 0.58, 0.22);
  cloth(cream, -3.14, 0.9, 1.89, 0.23, 0.47, 0.44).rotation.set(0.18, 0.08, 0.25);
  ao(-1.59, 1.4, 2.24, 1.87, 0.061);
  cylinder(walnut, -1.59, 0.33, 1.4, 0.3, 0.49, 0.37);
  cylinder('#e2ac7c', -1.59, 0.596, 1.4, 0.64, 0.082);
  box(cream, -1.61, 0.663, 1.46, 0.49, 0.08, 0.32).rotation.y = 0.24;
  box('#744e38', -1.61, 0.713, 1.46, 0.49, 0.02, 0.32).rotation.y = 0.24;
  cylinder(cream, -1.31, 0.72, 1.17, 0.08, 0.15);
  box(walnut, 0.48, 0.29, 1.43, 0.55, 0.5, 2.3);
  box(slate, 0.56, 0.96, 1.43, 0.083, 0.93, 1.78);
  // Bedroom, linen, artwork and bedside table.
  ao(2.57, 0.1, 3.9, 5);
  box(walnut, 2.54, 0.74, -1.9, 2.17, 1.37, 0.14);
  for (let i = 0; i < 16; i++) box('#a96e46', 1.54 + i * 0.132, 0.75, -1.79, 0.081, 1.26, 0.04);
  box(walnut, 2.54, 0.33, -0.21, 2.12, 0.5, 3.11);
  cloth(cream, 2.54, 0.66, -0.21, 2.12, 0.34, 3.08, 0.14);
  cloth('#e7d6c2', 2.54, 0.806, 0.18, 2.22, 0.44, 2.34, 0.19);
  cloth(mint, 2.54, 1, 0.742, 2.24, 0.138, 0.75);
  for (const x of [2.045, 3.047]) cloth(cream, x, 0.98, -1.33, 0.95, 0.35, 0.59, 0.15).rotation.x = 0.27;
  cylinder(walnut, 1.39, 0.4, -1.55, 0.27, 0.8);
  box(walnut, 2.58, 1.79, -2.7, 1.25, 0.9, 0.05);
  box(cream, 2.58, 1.79, -2.66, 1.18, 0.84, 0.03);
  const print = cylinder('#b55d35', 2.58, 1.79, -2.63, 0.317, 0.02);
  print.rotation.x = 1.57;
  function plant(x, z) {
    ao(x, z, 1, 1);
    cylinder('#bc7762', x, 0.28, z, 0.263, 0.52, 0.2);
    for (let j = 0; j < 22; j++) {
      const a = j * 2.39,
        r = 0.16 + 0.06 * Math.cos(a * 3),
        h = 0.64 + j * 0.047;
      cylinder('#565238', x, h / 2, z, 0.013, h);
      oval(
        j % 2 ? '#6e8c52' : '#426840',
        x + Math.cos(a) * r,
        h,
        z + Math.sin(a) * r,
        0.095,
        0.245,
        0.098,
      ).rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    }
  }
  plant(3.49, 2.1);
  plant(0.36, -2.21);

  const lamps = [];
  function lamp(x, y, z, height, r, pendant = false) {
    if (!pendant) cylinder(walnut, x, y + 0.033, z, r * 0.77, 0.078);
    cylinder(gold, x, y + height / 2, z, 0.026, Math.abs(height));
    const base = y + height;
    const bulb = basic('#ffcc67');
    const shade = cylinder(bulb, x, base, z, r * 0.7, r * 1.1, r);
    const pt = new T.PointLight(0xffb065, 1, 4.22, 1.57);
    pt.position.set(x, base - 0.21, z + 0.08);
    scene.add(pt);
    const haze = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color: 0xffad3e,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    haze.position.set(x, base, z);
    haze.scale.setScalar(1.9);
    haze.material.depthTest = false;
    scene.add(haze);
    lamps.push({ pt, haze, bulb, shade });
  }
  lamp(-2.53, 0.08, 2.28, 1.45, 0.318);
  lamp(-1.4, 2.44, -0.98, -0.59, 0.325, true);
  lamp(1.39, 0.82, -1.55, 0.53, 0.245);

  const target = new T.Vector3(0, 0.76, 0);
  let distance = 4.18,
    angle = 0.545,
    tilt = 0.546;
  function compose() {
    const ratio = area.clientWidth / Math.max(1, area.clientHeight);
    eye.position.set(Math.sin(angle) * 15, Math.tan(tilt) * 15, Math.cos(angle) * 15).add(target);
    eye.lookAt(target);
    const size = Math.max(5.43 / Math.max(0.1, ratio), distance);
    eye.top = size;
    eye.bottom = -size;
    eye.left = -size * ratio;
    eye.right = size * ratio;
    eye.updateProjectionMatrix();
  }
  const levels = [...on].map(Number);
  let frame = 0,
    active = true;
  function draw() {
    if (!active || !area.clientWidth || !area.clientHeight) return;
    const ease = reduced.matches ? 1 : 0.21;
    let moving = false;
    lamps.forEach(({ pt, haze, bulb }, i) => {
      const delta = Number(on[i]) - levels[i];
      levels[i] += ease * delta;
      moving ||= Math.abs(delta) > 0.01;
      pt.intensity = levels[i] * [4.32, 5.44, 3.29][i];
      haze.material.opacity = 0.52 * levels[i];
      bulb.color.set('#846956').lerp(new T.Color('#fff3b7'), levels[i]);
    });
    compose();
    renderer.render(scene, eye);
    frame = moving ? requestAnimationFrame(draw) : 0;
  }
  function refresh() {
    cancelAnimationFrame(frame);
    if (area.clientWidth && area.clientHeight) draw();
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = area;
    if (w && h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2000000 / (w * h))));
      renderer.setSize(w, h, false);
      distance = 4.18;
      refresh();
    }
  });
  resize.observe(area);
  let down;
  function hit(e) {
    const bounds = canvas.getBoundingClientRect();
    let index = -1,
      limit = Math.max(25, bounds.width * 0.045);
    lamps.forEach(({ shade }, i) => {
      const p = shade.position.clone().project(eye);
      const d = Math.hypot(
        ((p.x + 1) / 2) * bounds.width + bounds.x - e.clientX,
        ((1 - p.y) / 2) * bounds.height + bounds.y - e.clientY,
      );
      if (d < limit) {
        index = i;
        limit = d;
      }
    });
    return index;
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, a: angle, t: tilt };
  };
  canvas.onpointermove = (e) => {
    if (!down) canvas.style.cursor = hit(e) >= 0 ? 'pointer' : '';
    if (!down || !canvas.hasPointerCapture(e.pointerId)) return;
    angle = T.MathUtils.clamp(down.a + (down.x - e.clientX) * 0.006, -0.56, 1.06);
    tilt = T.MathUtils.clamp(down.t + (e.clientY - down.y) * 0.005, 0.24, 1.29);
    distance = 4.18 + Math.max(0, tilt - 0.55) * 1.55;
    refresh();
  };
  canvas.onpointerup = (e) => {
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
      const i = hit(e);
      if (i >= 0) toggle(i);
    }
    down = null;
  };
  canvas.onlostpointercapture = () => {
    down = null;
  };
  function release() {
    if (!active) return;
    active = false;
    resize.disconnect();
    cancelAnimationFrame(frame);
    scene.traverse((mesh) => {
      mesh.geometry?.dispose();
      mesh.material?.dispose();
    });
    glowMap.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      if (active) {
        release();
        fallback();
      }
    },
    { signal },
  );
  signal.addEventListener('abort', release, { once: true });
  return refresh;
}
