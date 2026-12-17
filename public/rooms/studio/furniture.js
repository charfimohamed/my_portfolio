import * as T from '/vendor/three180/three.module.min.js';

// Mill the corners as part of each profile. Even a 1 mm radius picks up
// a long specular line from the window as the camera passes the desk.
function panel(width, depth, height, radius, bevel) {
  const hw = width / 2 - bevel,
    hd = depth / 2 - bevel;
  const shape = new T.Shape();
  const quarter = Math.PI / 2;
  const r = radius - bevel;
  shape.moveTo(hw, hd - r);
  shape.absarc(hw - r, hd - r, r, 0, quarter);
  shape.absarc(-hw + r, hd - r, r, quarter, 2 * quarter);
  shape.absarc(-hw + r, -hd + r, r, 2 * quarter, 3 * quarter);
  shape.absarc(hw - r, -hd + r, r, 3 * quarter, 4 * quarter);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: height - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 5,
  })
    .rotateX(-quarter)
    .translate(0, bevel - height / 2, 0);
}

// The fins run from floor to ceiling, with both ends hidden. Sweep a
// rounded profile between two rings, sharing vertices along the long edges.
function wallFin(width, depth, height, radius) {
  const segments = 6;
  const corners = 4 * (segments + 1);
  const geometry = new T.CylinderGeometry(1, 1, height, corners, 1, true);
  const { position, normal } = geometry.attributes;
  for (let i = 0; i <= corners; i++) {
    const side = Math.floor(i / (segments + 1)) % 4;
    const theta = (side + (i % (segments + 1)) / segments) * Math.PI / 2;
    const nx = Math.sin(theta), nz = Math.cos(theta);
    const x = (side < 2 ? 1 : -1) * (width / 2 - radius) + nx * radius;
    const z = (side === 0 || side === 3 ? 1 : -1) * (depth / 2 - radius) + nz * radius;
    for (const index of [i, i + corners + 1]) {
      position.setXYZ(index, x, position.getY(index), z);
      normal.setXYZ(index, nx, 0, nz);
    }
  }
  return geometry;
}

export function furniture(scene, finish) {
  function paint(hex, roughness, metalness = 0, kind = 'trim') {
    const m = new T.MeshStandardMaterial({ color: hex, roughness, metalness });
    finish(m, kind);
    return m;
  }
  function piece(name, geometry, material, x, y, z, cast = true) {
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    scene.add(mesh);
    return mesh;
  }
  function row(name, geo, mat, count, x0, step, y, z, cast) {
    const parts = new T.InstancedMesh(geo, mat, count);
    const matrix = new T.Matrix4(),
      shade = new T.Color();
    for (let i = 0; i < count; i++) {
      parts.setMatrixAt(i, matrix.makeTranslation(x0 + step * i, y, z));
      parts.setColorAt(i, shade.setScalar(0.93 + 0.064 * Math.sin(i * 244.9)));
    }
    parts.name = name;
    parts.castShadow = cast;
    parts.receiveShadow = true;
    scene.add(parts);
  }
  const powder = paint(0xe6340c, 0.26, 0.31, 'enamel');
  const shadow = paint(0x3b221b, 0.63);
  const laminate = paint(0xfff8ee, 0.41, 0.03, 'desk');
  piece('Ash surface', panel(1.235, 0.655, 0.005, 0.011, 0.0011), laminate, -0.105, -0.0025, 0.0205);
  piece('Enamel edge', panel(1.236, 0.656, 0.015, 0.0115, 0.0018), powder, -0.105, -0.0125, 0.0205);
  piece('Recess', panel(1.14, 0.562, 0.009, 0.01, 0.001), shadow, -0.105, -0.023, 0.02);
  for (const side of [-1, 1]) {
    const x = -0.105 + side * 0.536;
    piece('Frame', panel(0.041, 0.517, 0.02, 0.005, 0.0016), powder, x, -0.033, 0.02);
    for (const z of [-0.211, 0.25]) {
      piece('Enamel leg', panel(0.036, 0.036, 0.7, 0.0034, 0.001), powder, x, -0.39, z);
    }
  }

  piece(
    'Limewash',
    new T.BoxGeometry(7.8, 4.1, 0.08),
    paint(0xe0d8cf, 0.92, 0, 'wall'),
    0,
    0.9,
    -0.918,
    false,
  );
  piece('Floor', new T.BoxGeometry(7.8, 0.061, 5), paint(0x5c4943, 0.68, 0, 'floor'), 0, -0.771, 1, false);
  const ash = paint(0xb15028, 0.42, 0, 'slats');
  piece('Acoustic felt', new T.BoxGeometry(3.4, 3.2, 0.011), shadow, 1.645, 0.73, -0.854, false);
  row('Walnut fins', wallFin(0.044, 0.042, 3.2, 0.002), ash, 64, -0.026, 0.053, 0.73, -0.832, true);

  const enamel = paint(0xe7dfd3, 0.44, 0.08, 'cabinet');
  piece(
    'Low cabinet',
    panel(3.67, 0.398, 0.91, 0.008, 0.0017),
    paint(0xaea69b, 0.48),
    -1.895,
    -0.608,
    -0.659,
  );
  piece('Cabinet top', panel(3.68, 0.427, 0.014, 0.008, 0.0018), enamel, -1.895, -0.146, -0.652);
  const flute = new T.CylinderGeometry(0.0085, 0.0085, 0.91, 12, 1, true, -Math.PI * 0.53, Math.PI * 1.06);
  row('Fluted doors', flute, enamel, 213, -3.70425, 0.01715, -0.609, -0.456, false);
}

// The sling follows a shallow curve between two cast rails. A slightly
// slack top seam and raised piping catch the grazing window light.
export function chair() {
  const seat = new T.Group();
  seat.name = 'Leather sling';
  seat.rotation.y = 0.383;
  seat.position.set(-0.131, 0.071, 0.634);
  const leather = new T.MeshStandardMaterial({ color: 0x191615, roughness: 0.58, side: T.DoubleSide });
  const welt = new T.MeshStandardMaterial({ color: 0x29231f, roughness: 0.51 });
  const rail = new T.MeshStandardMaterial({ color: 0x383330, roughness: 0.22, metalness: 0.74 });
  const fabric = new T.PlaneGeometry(1, 1, 56, 72);
  function point(u, v) {
    const edge = Math.abs(u);
    const roll = Math.sin(v * Math.PI * 10.8);
    const band = 0.008 * Math.sin(Math.PI * Math.min(1, v * 22));
    return new T.Vector3(
      u * (0.201 + 0.007 * v),
      -0.33 * v - 0.006 * (1 - u * u) - 0.0045 * Math.pow(edge, 24),
      -0.042 * u * u -
        0.086 * v -
        0.008 * Math.sin(v * 4) +
        band -
        0.006 * Math.pow(roll, 12) * (1 - edge ** 4),
    );
  }
  const { position, uv } = fabric.attributes;
  for (let i = 0; i < position.count; i++) {
    const p = point(2 * uv.getX(i) - 1, 1 - uv.getY(i));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  fabric.computeVertexNormals();
  function mesh(geometry, finish) {
    const obj = new T.Mesh(geometry, finish);
    obj.receiveShadow = true;
    seat.add(obj);
  }
  mesh(fabric, leather);
  function tube(points, r, finish) {
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 56, r, 12), finish);
  }
  for (const v of [0.002, 0.048]) {
    const path = Array.from({ length: 33 }, (_, i) => point(i / 16 - 1, v));
    tube(path, v === 0.002 ? 0.0028 : 0.0014, welt);
  }
  for (const side of [-1, 1]) {
    const top = point(side, 0);
    const frame = [
      new T.Vector3(top.x - 0.003 * side, top.y - 0.018, top.z - 0.026),
      new T.Vector3(top.x, top.y - 0.001, top.z - 0.008),
      top,
    ];
    for (let i = 1; i <= 8; i++) frame.push(point(side, i / 8));
    tube(frame, 0.0086, rail);
    tube(
      Array.from({ length: 9 }, (_, i) => point(side * 0.971, i / 8)),
      0.0025,
      welt,
    );
  }
  return seat;
}
