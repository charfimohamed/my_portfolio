import * as T from '/vendor/three180/three.module.min.js';

const { PI, cos, sin } = Math;
const { smoothstep } = T.MathUtils;

// Detail profiles use millimetres, but each finished part is in world metres.
function part(parent, name, geometry, options) {
  const mesh = new T.Mesh(geometry.scale(0.001, 0.001, 0.001), new T.MeshStandardMaterial(options));
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function lathe(profile, segments = 64, offset = 0) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    segments,
    offset,
  );
}

// The unglazed clay has a scattering of dark iron grains and faint wheel marks.
function stoneware(random) {
  const width = 512,
    height = 192;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const line = 4 * sin(y / 3) + random() * 3;
    for (let x = 0; x < width; x++) {
      const value = 227 + line + random() * 20 - (random() < 0.012 ? random() * 156 : 0);
      const i = (x + width * y) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }
  const texture = new T.DataTexture(pixels, width, height);
  texture.wrapS = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function planter(parent, random) {
  // Vertical profile, with a narrow foot ring, rounded shoulder and returned lip.
  // Last column shades the undercut and the recess under the leaves.
  const profile = [
    [0, 2, 0.2],
    [30, 2, 0.2],
    [31, 0, 0.2],
    [34, 0, 0.32],
    [34.4, 0.55, 0.49],
    [34.4, 4.5, 0.58],
    [36, 5, 0.6],
    [39, 6.4, 0.73],
    [41, 9, 0.85],
    [42.7, 14, 0.96],
    [44.1, 22],
    [45.2, 35],
    [45.8, 48],
    [45.7, 59],
    [45.3, 68, 0.94],
    [44.5, 76, 0.81],
    [44, 82, 0.63],
    [43.6, 84.2, 0.57],
    [43, 84.8, 0.65],
    [42, 85, 0.63],
    [40.5, 85, 0.57],
    [39.7, 84.7, 0.53],
    [39.1, 84, 0.41],
    [39, 82, 0.27],
    [39.4, 76, 0.2],
    [39.7, 72, 0.13],
    [0, 72, 0.11],
  ];
  const pot = lathe(profile, 80);
  const { position, uv } = pot.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const theta = uv.getX(i) * 2 * PI;
    const [radius, y, ao = 1] = profile[i % profile.length];
    const wave = 0.31 * sin(theta * 3 + 0.02 * y) + 0.17 * cos(theta * 7 + 0.07 * y);
    const r = radius ? radius + wave : 0;
    position.setXYZ(i, r * sin(theta), y + 0.38 * sin(2 * theta) * (y / 85), r * cos(theta));
    uv.setY(i, y / 85);
    colors.push(ao, ao, ao);
  }
  pot.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const clay = stoneware(random);
  part(parent, 'Wheel-thrown stoneware', pot, {
    color: 0xd4b99b,
    map: clay,
    bumpMap: clay,
    bumpScale: 0.00056,
    roughness: 0.78,
    vertexColors: true,
  });
  const earth = lathe(
    [
      [40, 76],
      [36, 78],
      [24, 81],
      [0, 82],
    ],
    48,
  );
  part(parent, 'Compost', earth, { color: 0x312419, roughness: 0.98 });
}

// Closed cross-sections form the fleshy blades of a single Echeveria rosette.
// The younger leaves stand up inside the crown. Older ones splay and curl.
function rosette(parent, random) {
  const points = [],
    colors = [],
    triangles = [];
  const leaves = 32,
    rings = 17,
    sides = 14;
  const rose = new T.Color(0xb36040),
    wax = new T.Color(0x639683);
  const color = new T.Color();
  for (let index = 0; index < leaves; index++) {
    const age = index / (leaves - 1);
    const azimuth = index * 2.39996323 + random() * 0.12;
    const dx = cos(azimuth),
      dz = sin(azimuth);
    const tilt = age * 1.33 + 0.115 + (random() - 0.5) * 0.15;
    const twist = 0.82 * (random() - 0.5);
    const length = (79 - 19 * age) * (0.88 + random() * 0.18);
    const width = (7.7 + 11 * age) * (0.9 + random() * 0.15);
    const shade = new T.Color(0x9aad60).lerp(wax, Math.sqrt(age)).multiplyScalar(0.65 + random() * 0.52);
    const blush = 0.52 + random() * 0.42;
    const start = points.length / 3;
    for (let ring = 0; ring <= rings; ring++) {
      const t = ring / rings;
      const span = Math.max(0.01, (0.66 + t) * sin(PI * t) ** 0.65 * (1 - 0.79 * t ** 6));
      const radius = 3 + 12 * age + length * t * sin(tilt);
      const height = 92 - 9 * age + length * t * cos(tilt);
      const bend = -sin(PI * t) * (3.9 - 2.5 * age) + t ** 6 * 3.6;
      const ao = 0.16 + 0.84 * smoothstep(t, 0.1, 0.82);
      const base = start + ring * sides;
      for (let side = 0; side < sides; side++) {
        const phi = (2 * PI * side) / sides;
        const a = cos(phi),
          b = sin(phi);
        const across = a * width * span;
        const cup = width * span * (0.3 * a * a + 0.24 * b - 0.15);
        const normal = bend + cup + across * twist * t;
        const r = radius - normal * cos(tilt);
        const h = height + normal * sin(tilt);
        points.push(r * dx - across * dz, h, r * dz + across * dx);
        const edge = Math.max(smoothstep(t, 0.87, 1), a ** 36 * t * 0.78);
        color.copy(shade).lerp(rose, edge * blush);
        color.multiplyScalar(ao * (0.86 + 0.17 * b + 0.11 * a * a + 0.18 * random()));
        colors.push(color.r, color.g, color.b);
        if (ring < rings) {
          const i = base + side,
            j = base + ((side + 1) % sides);
          triangles.push(i, i + sides, j, j, i + sides, j + sides);
        }
      }
    }
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  blades.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  blades.setIndex(triangles);
  blades.computeVertexNormals();
  part(parent, 'Echeveria', blades, { vertexColors: true, roughness: 0.52 });
}

// Coordinates on the book cover are also used by the pencil's contact shade.
const pencilYaw = -0.39,
  pencilX = -7;
function linen(random) {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 450;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(300, 450);
  for (let y = 0; y < 450; y++) {
    for (let x = 0; x < 300; x++) {
      const i = (y * 300 + x) * 4;
      const thread = ((x + y) % 2) * 0.08 + random() * 0.16;
      image.data[i] = 204 + thread * 200;
      image.data[i + 1] = 51 + thread * 85;
      image.data[i + 2] = 16 + thread * 64;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.setTransform(3, 0, 0, 3, 150, 225);
  ctx.strokeStyle = '#521b0d55';
  ctx.lineWidth = 0.68;
  ctx.strokeRect(-45, -76, 82, 152);
  ctx.translate(pencilX, 0);
  ctx.rotate(-pencilYaw);
  const shade = ctx.createLinearGradient(-9, 0, 9, 0);
  shade.addColorStop(0, '#43101000');
  shade.addColorStop(0.5, '#431010b8');
  shade.addColorStop(1, '#43101000');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.roundRect(-9, -68, 18, 125, 8);
  ctx.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  map.repeat.set(1 / 100, 1 / 150);
  map.offset.set(0.5, 0.5);
  return map;
}

// A different cut edge for each sheet, a darker join between signatures,
// and a soft shadow from the elastic and the two overhanging boards.
function paperBlock(parent, pages, random) {
  const canvas = document.createElement('canvas');
  canvas.width = 250;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  for (let sheet = 0; sheet < 96; sheet++) {
    const value = Math.round(224 + 31 * random() - 62 * Math.exp(-Math.min(sheet, 95 - sheet) / 10));
    ctx.fillStyle = `rgb(${value},${value},${value})`;
    ctx.fillRect(0, sheet * 2, 250, 2);
    ctx.fillStyle = sheet % 16 === 0 ? '#56392160' : '#56392121';
    ctx.fillRect(0, sheet * 2, 250, 1);
  }
  const shade = ctx.createLinearGradient(196, 0, 239, 0);
  shade.addColorStop(0, '#35160400');
  shade.addColorStop(0.5, '#351604bf');
  shade.addColorStop(1, '#35160400');
  ctx.fillStyle = shade;
  ctx.fillRect(196, 0, 43, 192);
  const { position, uv } = pages.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / 100, (position.getY(i) - 1.8) / 10.4);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  part(parent, 'Ivory paper', pages, { color: 0xfff0ce, map, roughness: 0.91 });
}

function journal(parent, random) {
  function rounded(width, depth, thickness, edge) {
    const outline = new T.Shape();
    const w = width / 2 - edge,
      d = depth / 2 - edge;
    outline.moveTo(-w, -d);
    outline.lineTo(w - 5, -d);
    outline.absarc(w - 5, -d + 5, 5, -PI / 2, 0);
    outline.lineTo(w, d - 5);
    outline.absarc(w - 5, d - 5, 5, 0, PI / 2);
    outline.lineTo(-w, d);
    outline.closePath();
    return new T.ExtrudeGeometry(outline, {
      depth: thickness - 2 * edge,
      curveSegments: 5,
      bevelThickness: edge,
      bevelSize: edge,
      bevelSegments: 3,
    })
      .rotateX(-PI / 2)
      .translate(0, edge, 0);
  }
  const orange = { color: 0xc63611, roughness: 0.72 };
  part(parent, 'Lower board', rounded(100, 150, 1.8, 0.6), orange);
  paperBlock(parent, rounded(97, 145.5, 10.4, 0.32).translate(-0.8, 1.8, 0), random);
  part(parent, 'Linen cover', rounded(100, 150, 1.8, 0.6).translate(0, 12.2, 0), {
    roughness: 0.74,
    map: linen(random),
  });
  const spine = new T.CylinderGeometry(1.8, 1.8, 149.2, 24);
  spine
    .scale(1, 1, 3.86)
    .rotateX(-PI / 2)
    .translate(-49.6, 7, 0);
  part(parent, 'Bound spine', spine, orange);
  // One continuous elastic strap folded over the ends of the cover.
  const strap = new T.CylinderGeometry(1, 1, 5.3, 40, 1, true, PI / 40);
  const { position } = strap.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    position.setXYZ(i, 1.43 * x + Math.sign(x) * 73.99, position.getY(i), 1.43 * z + Math.sign(z) * 5.95);
  }
  strap
    .rotateZ(PI / 2)
    .rotateX(-PI / 2)
    .translate(37, 7.39, 0);
  part(parent, 'Elastic', strap, { color: 0x922a16, roughness: 0.89 });
  // The bookmark kinks slightly where it meets the bottom board.
  const ribbon = new T.PlaneGeometry(1, 1, 1, 4);
  const folds = [
    [72, 6.7],
    [75, 6.4],
    [77, 4.6],
    [79.2, 1.4],
    [85, 0.3],
  ];
  for (const [i, [z, y]] of folds.entries()) {
    const x = -25 + 0.39 * (z - 72);
    ribbon.attributes.position.setXYZ(2 * i, x - 3.2, y, z);
    ribbon.attributes.position.setXYZ(2 * i + 1, x + 3.2, y, i === 4 ? z - 2.6 : z);
  }
  ribbon.computeVertexNormals();
  part(parent, 'Bookmark', ribbon, { color: 0xab311c, roughness: 0.8, side: T.DoubleSide });
}

function pencil(parent) {
  const point = new T.Group();
  point.name = 'Graphite pencil';
  point.position.set(pencilX * 0.001, 0.01751, 0);
  point.rotation.set(-PI / 2, pencilYaw, 0, 'YXZ');
  parent.add(point);
  const black = { color: 0x262627, roughness: 0.42 };
  const hex = lathe(
    [
      [0, -50],
      [4, -50],
      [4, 58],
      [0, 58],
    ],
    6,
    PI / 6,
  ).toNonIndexed();
  hex.computeVertexNormals();
  part(point, 'Hexagonal lacquer', hex, black);
  part(
    point,
    'Cedar',
    lathe(
      [
        [0.84, -64],
        [3.47, -51],
        [3.47, -49],
      ],
      24,
    ),
    {
      color: 0xe4af7d,
      roughness: 0.71,
    },
  );
  part(
    point,
    'Lead',
    lathe(
      [
        [0, -67],
        [0.86, -64],
      ],
      16,
    ),
    black,
  );
  part(
    point,
    'Brass band',
    lathe(
      [
        [3.31, 57.9],
        [3.49, 58.2],
        [3.49, 62],
        [3.31, 62.2],
      ],
      28,
    ),
    {
      color: 0xffcd74,
      metalness: 0.8,
      roughness: 0.27,
    },
  );
  part(
    point,
    'End cap',
    lathe(
      [
        [3.34, 62],
        [3.34, 66.5],
        [3, 67],
        [0, 67],
      ],
      28,
    ),
    black,
  );
}

export function makeStillLife() {
  let seed = 28732;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const still = new T.Group(),
    plant = new T.Group(),
    notebook = new T.Group();
  still.name = 'Still life';
  plant.name = 'Plant';
  plant.position.set(-0.377, 0, -0.03);
  planter(plant, random);
  rosette(plant, random);
  notebook.name = 'Notebook';
  notebook.position.set(-0.336, 0, 0.158);
  notebook.rotation.y = 0.198;
  journal(notebook, random);
  pencil(notebook);
  still.add(plant, notebook);
  return still;
}
