import * as T from '/vendor/three180/three.module.min.js';

// Profiles are drawn in millimetres. All meshes, including the screen, are
// returned at unit scale in metres, with the floor at y = 0.
const mm = 0.001;
const screenWidth = 0.52,
  screenHeight = 0.2925;
const { PI } = Math;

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
    bevelSegments: 4,
    curveSegments: 10,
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

// Two independent curves make the inlaid fruit and leaf. No image texture is
// needed, so the contour stays crisp on a close camera pass.
function emblem(panel, finish) {
  const fruit = new T.Shape();
  fruit.moveTo(0.1, 6.1);
  fruit.bezierCurveTo(-1.55, 6.1, -3.2, 7.43, -5.22, 7.31);
  fruit.bezierCurveTo(-9.44, 7.15, -12.05, 3.42, -12.05, -0.69);
  fruit.bezierCurveTo(-12.05, -5.12, -8.08, -14.1, -4.34, -14.1);
  fruit.bezierCurveTo(-2.39, -14.1, -1.59, -12.9, 0.44, -12.9);
  fruit.bezierCurveTo(2.51, -12.9, 3.31, -14.06, 5.44, -14);
  fruit.bezierCurveTo(7.88, -13.92, 10.46, -10.18, 11.94, -6.27);
  fruit.bezierCurveTo(6.2, -4.2, 5.94, 1.6, 10.6, 4.36);
  fruit.bezierCurveTo(7.23, 9.04, 2.85, 7.32, 0.1, 6.1);
  const leaf = new T.Shape();
  leaf.moveTo(-0.45, 7.9);
  leaf.bezierCurveTo(-0.67, 10.89, 1.92, 13.96, 5.4, 14.44);
  leaf.bezierCurveTo(5.63, 11.33, 2.85, 7.78, -0.45, 7.9);

  const badge = new T.ShapeGeometry([fruit, leaf], 18).scale(2.85, 2.85, 1);
  part(panel, 'Polished rear inlay', badge, finish, 0, 20, -11.55).rotation.y = PI;
}

function shell(panel, silver, inset) {
  // One continuous aluminium slab with an 8.5 mm radius and a flat back.
  const body = solid(outline(546.2, 374.2, 8.1), 8.65, 0.4);
  part(panel, 'Milled enclosure', body, silver, 0, -27.75, -11.1);
  const polish = surface(0xf7f9ff, 0.83, 0.145, { envMapIntensity: 1.5 });
  emblem(panel, polish);
  // Four USB-C ports and the recessed power switch, all on the back face.
  for (let i = 0; i < 4; i++) {
    const x = 193 - i * 15;
    part(panel, 'USB-C recess', solid(outline(3.45, 9.1, 1.7), 0.12, 0.04), inset, x, -187, -11.65);
    part(panel, 'Port tongue', new T.BoxGeometry(0.61, 6.8, 0.28), silver, x, -187, -11.68);
  }
  part(panel, 'Power button inset', new T.CircleGeometry(7.2, 48), inset, -246, -187, -11.6).rotation.y = PI;
  part(panel, 'Power button', new T.CircleGeometry(6.65, 48), silver, -246, -187, -11.66).rotation.y = PI;
  part(panel, 'Audio jack', new T.CircleGeometry(1.9, 32), inset, -273.52, -197, -6.7).rotation.y = -PI / 2;
  const slots = new T.InstancedMesh(new T.BoxGeometry(0.0022, 0.00035, 0.0039), inset, 116);
  slots.name = 'Speaker slots';
  const matrix = new T.Matrix4();
  for (let i = 0; i < slots.count; i++) {
    const x = (i % 58) * 3.22 + 72;
    slots.setMatrixAt(i, matrix.makeTranslation(i < 58 ? x * mm : -x * mm, -0.21523, -0.0068));
  }
  panel.add(slots);
}

function front(panel, silver, ink) {
  // The digital display is a true flat 16:9 plane at local z = 0. A very
  // narrow black mask peeks out between the active pixels and white glass.
  const glass = new T.MeshPhysicalMaterial({
    color: 0xfdfdfc,
    roughness: 0.19,
    clearcoat: 0.37,
    clearcoatRoughness: 0.13,
    emissive: 0x999ca3,
    envMapIntensity: 0.72,
  });
  const mask = outline(524, 296.5, 1.3);
  mask.holes.push(outline(519.9, 292.4, 0.08));
  part(panel, 'Display mask', new T.ShapeGeometry(mask), ink, 0, 0, -0.25);
  const white = outline(545.98, 318.4, 8.12, 0.22);
  white.holes.push(outline(521.85, 294.35, 0.38));
  part(panel, 'White display surround', solid(white, 1.47, 0.25), glass, 0, 0, -1.91);

  // The lower strip is unmarked, with only the fine joint in the glass.
  const chin = solid(outline(545.98, 55.02, 0.22, 8.12), 1.47, 0.25);
  const satin = silver.clone();
  satin.emissive.setHex(0x777a81);
  satin.roughness = 0.35;
  const p = chin.attributes.position,
    shading = [];
  for (let i = 0; i < p.count; i++) {
    const amount = 0.96 - p.getX(i) * 0.00066 + (0.08 * p.getY(i)) / 28;
    shading.push(amount, amount, amount);
  }
  chin.setAttribute('color', new T.Float32BufferAttribute(shading, 3));
  satin.vertexColors = true;
  part(panel, 'Silver chin', chin, satin, 0, -187.12, -1.91);

  const lens = surface(0x13294c, 0.38, 0.075, { emissive: 0x101729 });
  const ring = surface(0x4e5055, 0.54, 0.27);
  const y = 153;
  part(panel, 'Camera surround', new T.CircleGeometry(2.96, 40), ring, 0, y, -0.1);
  part(panel, 'Camera aperture', new T.CircleGeometry(2.6, 40), ink, 0, y, -0.06);
  part(panel, 'Center Stage lens', new T.CircleGeometry(1.89, 40), lens, 0, y, -0.02);
  part(
    panel,
    'Lens reflection',
    new T.CircleGeometry(0.53, 16),
    surface(0xadbcdc, 0.2, 0.13),
    -0.55,
    y + 0.6,
    0.01,
  );
  return part(
    panel,
    'Active picture',
    new T.PlaneGeometry(screenWidth / mm, screenHeight / mm),
    new T.MeshBasicMaterial({ color: 0x10141a }),
  );
}

function stand(object, silver, inset) {
  // A flat 130 × 147 mm foot and straight, inclined support. The pivot sits
  // just behind the housing, below the centre of the panel.
  const foot = solid(outline(129.2, 146.2, 5), 4.1, 0.4);
  part(object, 'Foot', foot, silver, 0, 1.5, -11.5).rotation.x = -PI / 2;
  const pad = surface(0x919398, 0.15, 0.58);
  for (const z of [53, -76]) {
    part(object, 'Foot pad', solid(outline(120, 9, 4.4), 0.92, 0.1), pad, 0, 0.1, z).rotation.x = -PI / 2;
  }
  const angle = 0.223;
  const pivotY = 179.8,
    pivotZ = -14.6;
  const height = (pivotY - 5) / Math.cos(angle);
  const upright = outline(129.3, height, 3.4, 0.35);
  upright.holes.push(outline(27, 49, 13.45, 13.45, 18));
  const neck = solid(upright, 5.4, 0.35);
  const support = part(
    object,
    'Cable pass-through upright',
    neck,
    silver,
    0,
    5,
    pivotZ - height * Math.sin(angle),
  );
  neck.translate(0, (height * mm) / 2, -2.7 * mm);
  support.rotation.x = angle;
  // Smooth fillets between the sloping support and base.
  for (const side of [-1, 1]) {
    const curve = new T.Shape();
    curve.moveTo(0, 0);
    curve.lineTo(7, 0);
    curve.quadraticCurveTo(0, 0, side * 1.15, 6);
    curve.lineTo(-1, 0);
    const joint = part(
      object,
      'Foot fillet',
      new T.ExtrudeGeometry(curve, { depth: 128, bevelEnabled: false }),
      silver,
      side * 64,
      5.95,
      support.position.z / mm + side * 2.65,
    );
    joint.rotation.y = (-side * PI) / 2;
  }
  part(object, 'Pivot mount', new T.BoxGeometry(118, 13, 10), silver, 0, pivotY, pivotZ + 9.1);
  part(
    object,
    'Pivot cylinder',
    new T.CylinderGeometry(6.9, 6.9, 129.7, 48),
    silver,
    0,
    pivotY,
    pivotZ,
  ).rotation.z = PI / 2;
  for (const side of [-1, 1]) {
    part(object, 'Pivot bearing', new T.CircleGeometry(4.4, 36), inset, side * 64.96, pivotY, pivotZ).rotation.y =
      (side * PI) / 2;
    part(object, 'Pivot end cap', new T.CircleGeometry(3.85, 36), silver, side * 65, pivotY, pivotZ).rotation.y =
      (side * PI) / 2;
  }
}

export function makeMac() {
  const object = new T.Group();
  object.name = '24-inch silver iMac';
  const panel = new T.Group();
  panel.name = 'Display assembly';
  panel.position.y = 0.302;
  panel.rotation.x = (-5 * PI) / 180;
  object.add(panel);
  const silver = surface(0xe7ebf0, 0.32, 0.36, { map: brushed(), emissive: 0x51565e, envMapIntensity: 0.81 });
  const ink = surface(0x07080a, 0.21, 0.28, { envMapIntensity: 0.35 });
  shell(panel, silver, ink);
  const screen = front(panel, silver, ink);
  stand(object, silver, ink);
  return { object, screen, screenWidth, screenHeight };
}
