import * as T from '/vendor/three180/three.module.min.js';

// Profiles are drawn in millimetres. All meshes, including the screen, are
// returned at unit scale in metres, with the floor at y = 0.
const mm = 0.001;
const screenWidth = 0.52,
  screenHeight = 0.2925;
const { PI } = Math;
const tilt = (-5 * PI) / 180;
const displayY = 268;
const powerY = -111;

function surface(color, metalness, roughness, options) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, ...options });
}

function part(parent, name, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry.scale(mm, mm, mm), material);
  mesh.name = name;
  mesh.position.set(x * mm, y * mm, z * mm);
  parent.add(mesh);
  return mesh;
}

function outline(w, h, top, bottom = top, center = 0) {
  const s = new T.Shape();
  const x = w / 2,
    high = center + h / 2,
    low = center - h / 2;
  s.moveTo(-x + bottom, low);
  s.lineTo(x - bottom, low);
  s.absarc(x - bottom, low + bottom, bottom, -PI / 2, 0);
  s.lineTo(x, high - top);
  s.absarc(x - top, high - top, top, 0, PI / 2);
  s.lineTo(-x + top, high);
  s.absarc(-x + top, high - top, top, PI / 2, PI);
  s.lineTo(-x, low + bottom);
  s.absarc(-x + bottom, low + bottom, bottom, PI, PI * 1.5);
  return s;
}

function solid(shape, depth, edge) {
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: edge < 0.2 ? 2 : 3,
    // Each quarter-circle in the outline uses twice this many segments.
    curveSegments: shape.holes.length ? 7 : 5,
  });
}

// Very fine matte variation on the anodised finish. The low contrast is
// deliberate so reflections from the room remain the main source of colour.
function brushed() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 91;
  for (let i = 0; i < data.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    data[i] = data[i + 1] = data[i + 2] = 223 + (seed >>> 27);
    data[i + 3] = 255;
  }
  const texture = new T.DataTexture(data, 256, 256);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(0.008, 0.022);
  texture.generateMipmaps = true;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Keep both speaker grilles in a single geometry. The inspector can rotate
// beneath the display without creating a draw call for each aperture.
function vents(panel, ink) {
  const vertices = [],
    triangles = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 58; i++) {
      const x = (i * 3.1 + 74) * side;
      const k = vertices.length / 3;
      for (const [dx, z] of [
        [-0.88, -13],
        [0.88, -13],
        [0.88, -7],
        [-0.88, -7],
      ])
        vertices.push(x + dx, -156.33, z);
      triangles.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  part(panel, 'Speaker slots', geometry, ink);
}

function shell(panel, graphite, inset) {
  // The aluminium unibody wraps around a laminated glass face. A polished
  // bevel and a recessed black seal catch different highlights in profile.
  const body = solid(outline(538.6, 311.1, 4.5), 14.65, 0.7);
  part(panel, 'Milled enclosure', body, graphite, 0, 0, -17.8);
  const polish = surface(0x82868a, 0.79, 0.32);
  part(panel, 'Perimeter chamfer', solid(outline(539.2, 311.7, 4.8), 0.44, 0.21), polish, 0, 0, -2.55);
  part(panel, 'Panel gasket', solid(outline(538.6, 311.1, 4.5), 0.45, 0.16), inset, 0, 0, -2.03);
  // Only Developer Mode can see the back of the enclosure. Its inspector
  // traverses every part and creates visible copies for the exploded view.
  function rear(...args) {
    const fitting = part(panel, ...args);
    fitting.visible = false;
    return fitting;
  }
  rear('Magnetic socket', new T.CircleGeometry(7.9, 48), inset, 0, powerY, -18.6).rotation.y = PI;
  rear('Machined collar', new T.TorusGeometry(6.7, 0.74, 10, 48), polish, 0, powerY, -18.94);
  rear('Power contacts', new T.RingGeometry(1.45, 4.6, 48), graphite, 0, powerY, -18.84).rotation.y = PI;

  for (let i = 0; i < 4; i++) {
    const x = 190 - i * 15;
    rear('USB-C recess', solid(outline(3.45, 9.1, 1.7), 0.12, 0.04), inset, x, -120, -18.65);
    rear('Port tongue', new T.BoxGeometry(0.61, 6.8, 0.28), polish, x, -120, -18.68);
  }
  rear('Power button inset', new T.CircleGeometry(7.2, 48), inset, -246, -120, -18.6).rotation.y = PI;
  rear('Power button', new T.CircleGeometry(6.65, 48), graphite, -246, -120, -18.66).rotation.y = PI;
  part(panel, 'Audio jack', new T.CircleGeometry(1.9, 32), inset, -270.06, -124, -10).rotation.y = -PI / 2;
  vents(panel, inset);
}

export function makePowerLead() {
  const lead = new T.Group();
  lead.name = 'Braided power lead';
  const rubber = surface(0x595959, 0.035, 0.48);
  const plug = new T.Group();
  plug.position.y = displayY * mm;
  plug.rotation.x = tilt;
  lead.add(plug);
  const barrel = new T.LatheGeometry(
    [
      [5.9, 18.6],
      [6.1, 19.3],
      [6.1, 21.4],
      [5.9, 22],
      [5.3, 22.5],
      [3.7, 22.8],
      [3.2, 23.5],
      [2.95, 34.6],
      [2.72, 35],
      [2, 35.1],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  );
  part(plug, 'Strain relief', barrel, rubber, 0, powerY).rotation.x = -PI / 2;

  // Bend gently through the stand, then touch the table, continuing over
  // its rear edge. Use a shared tangent at each transition.
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const start = v(0, powerY, -34.8).applyAxisAngle(v(1, 0, 0), tilt);
  start.y += displayY;
  const path = new T.CurvePath();
  const next = (a, b, c) => path.add(new T.CubicBezierCurve3(path.curves.at(-1)?.v3 || start, a, b, c));
  next(v(0, 150, -91), v(39, 2.32, -103), v(91, 2.32, -145));
  next(v(143, 2.32, -187), v(170, 2.32, -219), v(170, 2.32, -307));
  next(v(170, 2.32, -316), v(170, -4, -323), v(170, -14, -323));
  next(v(170, -265, -323), v(119, -570, -393), v(115, -673, -418));
  next(v(113, -724, -431), v(116, -738, -469), v(108, -738, -501));
  next(v(96, -738, -549), v(31, -738, -603), v(-85, -738, -607));
  const braid = new T.TubeGeometry(path, 216, 2.3, 10, false);
  const yarn = new T.DataTexture(new Uint8Array(32 * 32), 32, 32, T.RedFormat);
  for (let j = 0; j < 32; j++) {
    for (let i = 0; i < 32; i++) {
      const direction = j < 16 ? 1 : -1;
      yarn.image.data[j * 32 + i] = 164 + 90 * Math.cos(((i + j * direction) * PI) / 16);
    }
  }
  yarn.wrapS = yarn.wrapT = T.RepeatWrapping;
  yarn.generateMipmaps = true;
  yarn.minFilter = T.LinearMipmapLinearFilter;
  yarn.magFilter = T.LinearFilter;
  yarn.repeat.set(path.getLength() / 1.2, 7);
  yarn.needsUpdate = true;
  const fabric = surface(0x7a7876, 0.04, 0.66, { bumpMap: yarn, bumpScale: 0.00018 });
  part(lead, 'Woven sleeve', braid, fabric);

  // Soft contact fades with the cable height. Keep the occlusion on the
  // tabletop, even where the sleeve curves behind the edge.
  const positions = [],
    colors = [],
    indices = [];
  const width = 16;
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const p = path.getPoint(t);
    if (p.z < -306) break;
    const tangent = path.getTangent(t).setY(0).normalize();
    for (let j = -4; j <= 4; j++) {
      const d = j / 4;
      const offset = (width + p.y) * d ** 3;
      const alpha = Math.exp(-p.y / 5) * Math.exp(-d * d * 4.8);
      positions.push(p.x + tangent.z * offset, 0.14, p.z - tangent.x * offset);
      colors.push(0, 0, 0, alpha);
      const k = positions.length / 3 - 1;
      if (i > 0 && j > -4) indices.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const strip = new T.BufferGeometry();
  strip.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  strip.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  strip.setIndex(indices);
  part(
    lead,
    'Braid contact shadow',
    strip,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  );
  return lead;
}

function front(panel, ink) {
  // The active pixels are exactly 16:9 at local z=0. Between the LCD and
  // the curved edge of the cover glass is a narrow, non-reflective mask.
  const mask = outline(524, 296.5, 1.3);
  mask.holes.push(outline(519.9, 292.4, 0.08));
  part(panel, 'Display mask', new T.ShapeGeometry(mask), ink, 0, 0, -0.25);
  const rim = outline(538.4, 310.9, 4.4);
  rim.holes.push(outline(522.3, 294.8, 0.65));
  const glass = new T.MeshPhysicalMaterial({
    color: 0x08090c,
    roughness: 0.215,
    clearcoat: 0.54,
    clearcoatRoughness: 0.075,
    ior: 1.37,
  });
  part(panel, 'Glass surround', solid(rim, 1.01, 0.21), glass, 0, 0, -1.41);
  // A camera under the glass with a black pupil and a convex, coated lens.
  const lens = new T.MeshPhysicalMaterial({
    color: 0x141e31,
    metalness: 0.44,
    roughness: 0.085,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
  });
  const y = 151.15;
  const ring = surface(0x676971, 0.82, 0.22);
  part(panel, 'Camera surround', new T.TorusGeometry(2.9, 0.23, 8, 40), ring, 0, y, -0.16);
  part(panel, 'Camera aperture', new T.CircleGeometry(2.8, 40), ink, 0, y, -0.1);
  const convex = new T.SphereGeometry(1.95, 32, 12).scale(1, 1, 0.17);
  part(panel, 'Wide angle lens', convex, lens, 0, y, -0.055);
  part(panel, 'Lens pupil', new T.CircleGeometry(1.08, 32), ink, 0, y, 0.27);
  part(
    panel,
    'Lens reflection',
    new T.CircleGeometry(0.42, 16),
    surface(0x9cc1e8, 0.09, 0.12),
    -0.68,
    y + 0.7,
    0.29,
  );
  return part(
    panel,
    'Active picture',
    new T.PlaneGeometry(screenWidth / mm, screenHeight / mm),
    new T.MeshBasicMaterial({ color: 0x10141a }),
  );
}

function stand(object, graphite, inset) {
  // Folded graphite stand. The angled spine and flat foot form a real
  // concave radius, so the light strip at the bend moves with the eye.
  const foot = solid(outline(128.4, 145.4, 6.1), 3.3, 0.8);
  part(object, 'Foot', foot, graphite, 0, 1.9, -11.5).rotation.x = -PI / 2;
  const pad = surface(0x17191a, 0.08, 0.72);
  for (const z of [53, -76]) {
    part(object, 'Foot pad', solid(outline(120, 9, 4.4), 0.92, 0.1), pad, 0, 0.1, z).rotation.x = -PI / 2;
  }
  const angle = 0.183;
  const pivotY = displayY - 50,
    pivotZ = -23.5;
  const height = (pivotY - 5) / Math.cos(angle);
  const upright = outline(129.3, height, 3.4, 0.35);
  const cablePass = (displayY + powerY - 5) / Math.cos(angle) - height / 2;
  upright.holes.push(outline(27, 49, 13.45, 13.45, cablePass));
  const neck = solid(upright, 5.4, 0.35);
  const baseZ = pivotZ - height * Math.sin(angle);
  const support = part(object, 'Cable pass-through upright', neck, graphite, 0, 5, baseZ);
  neck.translate(0, (height * mm) / 2, -2.7 * mm);
  support.rotation.x = angle;

  // Sweep a tangent profile from the cast base up the upright on each side.
  for (const side of [-1, 1]) {
    const curve = new T.Shape();
    const edge = (side * 3.05) / Math.cos(angle) + Math.tan(angle);
    const run = edge + side * 7.5;
    curve.moveTo(run, -0.26);
    curve.lineTo(run, 0);
    curve.quadraticCurveTo(edge, 0, edge + Math.tan(angle) * 7.5, 7.5);
    curve.lineTo(1.5, 7.5);
    curve.lineTo(0, -0.26);
    const joint = part(
      object,
      'Foot fillet',
      new T.ExtrudeGeometry(curve, { depth: 129.44, bevelEnabled: false, curveSegments: 16 }),
      graphite,
      64.72,
      6,
      baseZ,
    );
    joint.rotation.y = -PI / 2;
  }

  const machined = surface(0x9d9f9f, 0.84, 0.22, { map: graphite.map });
  const mount = solid(outline(119, 17.5, 3.5), 10, 0.7);
  part(object, 'Pivot mount', mount, graphite, 0, pivotY, pivotZ).rotation.x = tilt;
  part(
    object,
    'Pivot cylinder',
    new T.CylinderGeometry(8.4, 8.4, 129.7, 48),
    graphite,
    0,
    pivotY,
    pivotZ,
  ).rotation.z = PI / 2;
  for (const side of [-1, 1]) {
    part(
      object,
      'Pivot bearing',
      new T.CircleGeometry(6.8, 36),
      inset,
      side * 64.96,
      pivotY,
      pivotZ,
    ).rotation.y = (side * PI) / 2;
    part(
      object,
      'Pivot end cap',
      new T.CircleGeometry(6.35, 36),
      machined,
      side * 65,
      pivotY,
      pivotZ,
    ).rotation.y = (side * PI) / 2;
  }
}

export function makeMac() {
  const object = new T.Group();
  object.name = 'Graphite studio display';
  const panel = new T.Group();
  panel.name = 'Display assembly';
  panel.position.y = displayY * mm;
  panel.rotation.x = tilt;
  object.add(panel);
  const graphite = surface(0x737272, 0.69, 0.37, { map: brushed() });
  const ink = surface(0x040508, 0.24, 0.43);
  shell(panel, graphite, ink);
  const screen = front(panel, ink);
  stand(object, graphite, ink);
  return { object, screen, screenWidth, screenHeight };
}
