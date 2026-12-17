import * as T from '/vendor/three180/three.module.min.js';

const { PI, cos, sin, pow, abs } = Math;
const TAU = PI * 2;
const slope = 0.053;
const deck = (z) => 5.77 - slope * z;
const keyPose = [-0.016, 0.252, -0.044];
const mousePose = [0.195, 0.264, -0.12];

// Profiles and type sizes are in millimetres. Bake each finish into one
// buffer so that a full set of keys costs the same draw count as one cap.
function batch() {
  const p = [],
    n = [],
    uv = [],
    color = [],
    idx = [];
  function vertex(x, y, z, nx, ny, nz, light = 1, u = 0, v = 0) {
    p.push(x, y, z);
    n.push(nx, ny, nz);
    uv.push(u, v);
    color.push(light, light, light);
  }
  function link(size) {
    const start = p.length / 3 - size;
    for (let i = 0; i < size; i++) {
      const a = start + i,
        b = start + ((i + 1) % size);
      idx.push(a - size, a, b - size, a, b, b - size);
    }
  }
  function lid(size, x, y, z, nx, ny, nz, light = 1, u = 0, v = 0) {
    const c = p.length / 3;
    vertex(x, y, z, nx, ny, nz, light, u, v);
    for (let i = 0; i < size; i++) idx.push(c - size + i, c, c - size + ((i + 1) % size));
  }
  // Close the bottom using a second rim to keep the milled edge sharp.
  // A separate set of normals also avoids rounding the flat contact pads.
  function bottom(first, size, x, y, z, light) {
    const center = p.length / 3;
    vertex(x, y, z, 0, -1, 0, light);
    for (let i = 0; i < size; i++) {
      const offset = (first + i) * 3;
      vertex(p[offset], p[offset + 1], p[offset + 2], 0, -1, 0, light);
      idx.push(center, center + 1 + i, center + 1 + ((i + 1) % size));
    }
  }
  // A perimeter follows four independent corner radii. Each row in a
  // profile gives horizontal inset, elevation, normal angle and local AO.
  function shell(x, z, w, d, radius, profile, cap = true, segments = 6, seal = false) {
    const first = p.length / 3;
    const size = 4 * (segments + 1);
    const corners = Array.isArray(radius) ? radius : Array(4).fill(radius);
    for (let row = 0; row < profile.length; row++) {
      const [inset, ht, angle, light = 1, level = false] = profile[row];
      const a = (angle * PI) / 180;
      for (let k = 0; k < 4; k++) {
        const rad = corners[k],
          r = Math.max(0.02, rad - inset);
        const cx = x + (k === 0 || k === 3 ? 1 : -1) * (w * 0.5 - rad);
        const cz = z + (k < 2 ? 1 : -1) * (d * 0.5 - rad);
        for (let i = 0; i <= segments; i++) {
          const t = ((k + i / segments) * PI) / 2;
          const X = cx + r * cos(t),
            Z = cz + r * sin(t);
          vertex(
            X,
            ht + (level ? 0 : deck(Z)),
            Z,
            cos(a) * cos(t),
            sin(a),
            cos(a) * sin(t) + (level ? 0 : slope * sin(a)),
            light,
            0.5 + X / 280,
            0.5 - Z / 115,
          );
        }
      }
      if (row) link(size);
    }
    if (cap) {
      const [, ht, , light = 1, level = false] = profile[profile.length - 1];
      lid(
        size,
        x,
        ht + (level ? 0 : deck(z)),
        z,
        0,
        1,
        level ? 0 : slope,
        light,
        0.5 + x / 280,
        0.5 - z / 115,
      );
    }
    if (seal) bottom(first, size, x, profile[0][1], z, profile[0][3]);
  }
  function finish(parent, name, material, computeNormals = false) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(idx);
    if (computeNormals) g.computeVertexNormals();
    g.normalizeNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  return { vertex, link, lid, bottom, shell, finish, count: () => p.length / 3 };
}

function artwork(w, h, scale) {
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(w * 0.5, h * 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = ctx.strokeStyle = '#282b32';
  ctx.lineWidth = 0.312;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { ctx, map };
}
function legend(ctx, label, w) {
  const text = (s, size = 4.85, x = 0, y = 0.2, align = 'center') => {
    ctx.textAlign = align;
    ctx.font = '500 ' + size + 'px "Helvetica Neue",Arial,sans-serif';
    ctx.save();
    ctx.lineWidth = size < 3 ? 0.083 : 0.109;
    ctx.strokeText(s, x, y);
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  function line(...coords) {
    ctx.beginPath();
    for (let i = 0; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
    ctx.stroke();
  }
  function circle(x, y, r, solid = false) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (solid) ctx.fill();
    else ctx.stroke();
  }
  function rect(x, y, w, h, r = 0.27) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  }
  function triangle(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x - 0.86 * s, y - 1.21);
    ctx.lineTo(x + 0.86 * s, y);
    ctx.lineTo(x - 0.86 * s, y + 1.21);
    ctx.fill();
  }
  const left = -w * 0.5 + 1.7,
    right = -left;
  if (/^F\d+$/.test(label)) {
    text(label, 2.36, 0, 4.68);
    const f = Number(label.slice(1));
    ctx.translate(0, -1.54);
    if (f === 1 || f === 2) {
      const r = f === 1 ? 1 : 1.27;
      circle(0, 0, r);
      for (let i = 0; i < 8; i++) {
        line(0, r + 0.54, 0, r + (f === 1 ? 1 : 1.31));
        ctx.rotate(PI / 4);
      }
    } else if (f === 3) {
      rect(-2.45, -1.83, 4.9, 3.66, 0.5);
      rect(-1.91, -1.24, 1.52, 1.14, 0.12);
      rect(0.13, -1.24, 1.78, 2.48, 0.12);
      rect(-1.91, 0.32, 1.52, 0.92, 0.12);
    } else if (f === 4) {
      circle(-0.32, -0.31, 1.61);
      line(0.89, 0.88, 2.18, 2.18);
    } else if (f === 5) {
      rect(-0.83, -2.37, 1.66, 3.16, 0.83);
      ctx.beginPath();
      ctx.arc(0, -0.03, 1.54, 0, PI);
      ctx.stroke();
      line(0, 1.51, 0, 2.32);
      line(-0.68, 2.32, 0.68, 2.32);
    } else if (f === 6) {
      ctx.beginPath();
      ctx.arc(0, 0, 2.05, 0.06, 4.59);
      ctx.quadraticCurveTo(-0.62, 0.24, 2.05, 0.12);
      ctx.stroke();
    } else if (f === 7 || f === 9) {
      triangle(-0.91, 0, f === 7 ? -1 : 1);
      triangle(0.91, 0, f === 7 ? -1 : 1);
    } else if (f === 8) {
      triangle(-1.12, 0, 1);
      ctx.fillRect(0.43, -1.19, 0.52, 2.38);
      ctx.fillRect(1.56, -1.19, 0.52, 2.38);
    } else {
      ctx.translate(f === 10 ? 1.12 : f === 11 ? 0.33 : 0, 0);
      line(-2.56, -0.71, -1.54, -0.71, -0.47, -1.6, -0.47, 1.6, -1.54, 0.71, -2.56, 0.71, -2.56, -0.71);
      for (let i = 0; i < (f - 10) * 1.5; i++) {
        ctx.beginPath();
        ctx.arc(-0.48, 0, 1 + i * 0.89, -0.78, 0.78);
        ctx.stroke();
      }
    }
  } else if (label === 'touch') {
    circle(0, 0, 5.77, true);
    ctx.fillStyle = '#cecece';
    circle(0, 0, 5.35, true);
    ctx.fillStyle = '#f9fafb';
    circle(0, 0, 5.26, true);
  } else if (label === 'fn') {
    text('fn', 2.55, right, -4.55, 'right');
    ctx.translate(left + 2.25, 3.9);
    circle(0, 0, 1.95);
    line(-1.92, 0, 1.92, 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.91, 1.95, 0, 0, TAU);
    ctx.stroke();
    line(-1.49, -1.21, 1.49, -1.21);
    line(-1.49, 1.21, 1.49, 1.21);
  } else if (label === 'space') {
    return;
  } else if (['Left', 'Up', 'Right', 'Down'].includes(label)) {
    ctx.rotate(({ Left: 2, Up: 3, Right: 0, Down: 1 }[label] * PI) / 2);
    triangle(0, 0, 1.06);
  } else if (label === 'caps lock' || label.startsWith('shift')) {
    if (label === 'caps lock') {
      ctx.fillStyle = '#81888b';
      circle(left + 1, -4.9, 0.71, true);
      line(left + 1, 6.4, left + 3.55, 6.4);
    }
    ctx.translate(label === 'shiftR' ? right - 2.3 : left + 2.3, label === 'caps lock' ? 3.3 : 4.1);
    line(-2.35, 0.18, 0, -2.06, 2.35, 0.18, 1.22, 0.18, 1.22, 1.93, -1.22, 1.93, -1.22, 0.18, -2.35, 0.18);
  } else if (label === 'tab') {
    line(left, 4.15, left + 4.15, 4.15);
    line(left + 2.51, 2.61, left + 4.15, 4.15, left + 2.51, 5.69);
    line(left + 4.85, 2.28, left + 4.85, 6.02);
  } else if (label === 'return') {
    line(right, 2.17, right, 4.71, right - 4.68, 4.71);
    line(right - 3.28, 3.21, right - 4.68, 4.71, right - 3.28, 6.21);
  } else if (label === 'delete') {
    ctx.translate(right - 2.2, 4.28);
    line(-3.1, 0, -1.43, -1.83, 2.2, -1.83, 2.2, 1.83, -1.43, 1.83, -3.1, 0);
    line(-0.51, -0.86, 1.23, 0.86);
    line(-0.51, 0.86, 1.23, -0.86);
  } else if (['control', 'option', 'command', 'optionR', 'commandR'].includes(label)) {
    const rightSide = label.endsWith('R');
    const key = label.replace('R', '');
    text(key, 2.59, 0, 4.86);
    ctx.translate(rightSide ? left + 1.8 : right - 1.8, -4.29);
    ctx.lineWidth = 0.38;
    if (key === 'control') line(-1.63, 0.5, 0, -0.82, 1.63, 0.5);
    if (key === 'option') {
      line(-1.97, -1.34, -0.89, -1.34, 0.86, 1.34, 1.95, 1.34);
      line(0.5, -1.34, 1.94, -1.34);
    }
    if (key === 'command') {
      for (let k = 0; k < 4; k++) {
        line(-1.18, -0.67, 1.18, -0.67);
        ctx.beginPath();
        ctx.arc(1.18, -1.18, 0.51, PI / 2, -PI, true);
        ctx.stroke();
        ctx.rotate(PI / 2);
      }
    }
  } else if (label === 'esc') {
    text(label, 2.78, left, 4.87, 'left');
  } else if (label.length === 2) {
    text(label[0], 4.31, 0, -3.1);
    text(label[1], 4.31, 0, 3.74);
  } else text(label);
}

// Coverage-preserving mipmaps keep dark stems from disappearing when a key
// occupies just a few pixels in the low, wide establishing shot.
function printMips(map) {
  let previous = map.image;
  map.mipmaps = [previous];
  while (previous.width > 1 || previous.height > 1) {
    const next = document.createElement('canvas');
    next.width = Math.max(1, previous.width >> 1);
    next.height = Math.max(1, previous.height >> 1);
    const ctx = next.getContext('2d');
    ctx.drawImage(previous, 0, 0, next.width, next.height);
    if (next.width >= 100) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = next.width >= 350 ? 0.45 : 0.25;
      ctx.drawImage(previous, 0, 0, next.width, next.height);
    }
    map.mipmaps.push(next);
    previous = next;
  }
  map.generateMipmaps = false;
  map.needsUpdate = true;
}

function keyboard(root) {
  const body = new T.Group();
  body.name = 'Magic Keyboard';
  body.position.set(keyPose[0], 0, keyPose[1]);
  body.rotation.y = keyPose[2];
  body.scale.setScalar(0.001);
  root.add(body);
  const frame = batch(),
    plastic = batch(),
    keys = batch(),
    sockets = batch();
  const { ctx, map } = artwork(280, 115, 8);
  frame.shell(
    0,
    0,
    279,
    114.9,
    11.8,
    [
      [0.52, 1.36, -85, 0.52, true],
      [0.19, 1.42, -48, 0.72, true],
      [0, 1.63, -4, 0.89, true],
      [0, -0.44, 0, 0.96],
      [0.044, -0.228, 26],
      [0.18, -0.081, 51],
      [0.323, -0.018, 74],
      [0.54, 0, 90],
    ],
    true,
    15,
    true,
  );
  plastic.shell(
    0,
    0,
    278.42,
    114.32,
    11.45,
    [
      [0.94, 0.52, -88, 0.96, true],
      [0.48, 0.59, -59, 0.69, true],
      [0.13, 0.87, -28, 0.94, true],
      [0, 1.13, 0, 1, true],
      [0.045, 1.425, 12, 0.87, true],
    ],
    false,
    14,
    true,
  );
  for (const x of [-121, 121])
    for (const z of [-42, 42]) {
      plastic.shell(
        x,
        z,
        11,
        11,
        5.5,
        [
          [0.63, 0.038, -69, 0.33, true],
          [0, 0.4, -31, 0.54, true],
          [0, 0.58, 0, 0.56, true],
        ],
        false,
        8,
        true,
      );
    }
  const pitch = 18.22;
  const functions = Array.from({ length: 12 }, (_, i) => 'F' + (i + 1));
  const rows = [
    [['esc', 1.5], ...functions, ['touch', 1.5]],
    [
      '~' + String.fromCharCode(96),
      '!1',
      '@2',
      '#3',
      '$4',
      '%5',
      '^6',
      '&7',
      '*8',
      '(9',
      ')0',
      '_-',
      '+=',
      ['delete', 2],
    ],
    [['tab', 1.5], ...'QWERTYUIOP', '{[', '}]', ['|' + String.fromCharCode(92), 1.5]],
    [['caps lock', 1.75], ...'ASDFGHJKL', ':;', String.fromCharCode(34, 39), ['return', 2.25]],
    [['shift', 2.25], ...'ZXCVBNM', '<,', '>.', '?/', ['shiftR', 2.75]],
    [
      'fn',
      'control',
      'option',
      ['command', 1.25],
      ['space', 5.5],
      ['commandR', 1.25],
      'optionR',
      'Left',
      'split',
      'Right',
    ],
  ];
  const keysByLabel = new Map();
  function key(label, x, z, w, d, r) {
    const first = keys.count();
    const detail = r.some((radius) => radius > 3) ? 9 : 5;
    const hole = r.map((s) => s + 0.54);
    sockets.shell(
      x,
      z,
      w + 1.29,
      d + 1.29,
      hole,
      [
        [0, 0.012, 90, 0.93],
        [0.12, 0.023, 90, 0.42],
        [0.31, 0.029, 90, 0.073],
        [0.48, 0.04, 90, 0.026],
        [0.75, 0.16, 90, 0.011],
      ],
      false,
      detail,
    );
    keys.shell(
      x,
      z,
      w,
      d,
      r,
      [
        [0.09, 0.07, -22, 0.15],
        [0, 0.31, 0, 0.37],
        [0.051, 1.27, 3, 0.77],
        [0.108, 1.46, 28, 0.9],
        [0.259, 1.581, 56],
        [0.475, 1.63, 85],
        [0.63, 1.635, 90],
      ],
      true,
      detail,
    );
    if (label === 'touch') {
      keys.shell(
        x,
        z,
        11.5,
        11.5,
        5.75,
        [
          [0, 1.63, 5, 0.38],
          [0.18, 1.78, 64, 0.68],
          [0.33, 1.79, 90],
          [0.45, 1.74, 109, 0.86],
        ],
        true,
        14,
      );
    }
    if (label === 'F' || label === 'J') {
      keys.shell(
        x,
        z + 5.6,
        3.8,
        0.57,
        0.28,
        [
          [0, 1.63, 25, 0.62],
          [0.12, 1.79, 58, 0.91],
          [0.21, 1.81, 90, 1],
        ],
        true,
        4,
      );
    }
    keysByLabel.set(label, { x, z, w, d, first, end: keys.count() });
    ctx.save();
    ctx.translate(x, z);
    legend(ctx, label, w);
    ctx.restore();
  }
  rows.forEach((row, j) => {
    let cursor = -7.5 * pitch;
    row.forEach((item, k) => {
      const [label, units] = Array.isArray(item) ? item : [item, 1];
      const x = cursor + units * pitch * 0.5,
        z = (j - 2.5) * pitch;
      const r = [2.5, 2.5, 2.5, 2.5];
      if (j === 0 && k === 0) r[2] = 7.8;
      if (j === 0 && k === row.length - 1) r[3] = 7.8;
      if (j === 5 && k === 0) r[1] = 7.8;
      if (j === 5 && k === row.length - 1) r[0] = 7.8;
      if (label === 'split') {
        for (const i of [-1, 1])
          key(i === 1 ? 'Down' : 'Up', x, z + i * 4.54, pitch - 2.16, 6.98, [1.89, 1.89, 1.89, 1.89]);
      } else key(label, x, z, pitch * units - 2.16, pitch - 2.16, r);
      cursor += units * pitch;
    });
  });
  printMips(map);
  const silver = new T.MeshStandardMaterial({
    color: 0xb1b6ba,
    metalness: 0.78,
    roughness: 0.335,
    vertexColors: true,
  });
  frame.finish(body, 'Anodised aluminium', silver);
  plastic.finish(
    body,
    'Underside',
    new T.MeshStandardMaterial({ color: 0xe7e7e5, roughness: 0.46, vertexColors: true }),
  );
  sockets.finish(
    body,
    'Key recesses',
    new T.MeshStandardMaterial({ color: 0xb8bcbf, roughness: 0.45, metalness: 0.35, vertexColors: true }),
  );
  const caps = keys.finish(
    body,
    'Keycaps',
    new T.MeshStandardMaterial({ map, color: 0xe5e6e5, roughness: 0.45, vertexColors: true }),
  );
  // A press changes only one small range of the shared buffers. The
  // physical recess shadows darken the cap as it sinks into the keyboard.
  const { position, color } = caps.geometry.attributes;
  const y0 = Float32Array.from({ length: position.count }, (_, i) => position.getY(i));
  const white = Float32Array.from({ length: color.count }, (_, i) => color.getX(i));
  position.setUsage(T.DynamicDrawUsage);
  color.setUsage(T.DynamicDrawUsage);
  const moveCap = (cap, amt) => {
    for (let i = cap.first; i < cap.end; i++) {
      position.setY(i, y0[i] - 1.21 * amt);
      const shade = white[i] * (1 - 0.66 * amt);
      color.setXYZ(i, shade, shade, shade);
    }
    for (const attr of [position, color]) {
      attr.addUpdateRange(3 * cap.first, 3 * (cap.end - cap.first));
      attr.needsUpdate = true;
    }
  };
  const port = chargingPort();
  port.shell(-114, 0, 11, 3.7, 1.85, [
    [0, 0, 90, 0.66, true],
    [0.12, 0.1, 90, 0.021, true],
  ]);
  port.shell(-115.5, 0, 7.3, 3.32, 1.66, [
    [0, 0.12, 12, 0.26, true],
    [0.24, 0.79, 57, 1, true],
    [0.45, 0.87, 90, 0.83, true],
  ]);
  const plug = port.finish(body, 'Charging port and power switch', silver);
  plug.rotation.x = -PI / 2;
  plug.position.set(0, 4.8, -57.49);
  return { body, keysByLabel, moveCap };
}

// Recessed connector with a polished edge and a narrow internal tongue.
function chargingPort() {
  const port = batch();
  port.shell(0, 0, 9.21, 3.59, 1.79, [
    [0, 0, 90, 0.53, true],
    [0.17, 0.051, 90, 1, true],
    [0.35, 0.06, 90, 0.051, true],
    [0.45, 0.08, 90, 0.012, true],
  ]);
  port.shell(0, 0, 6.1, 0.57, 0.28, [
    [0, 0.09, 90, 0.42, true],
    [0.06, 0.12, 90, 0.13, true],
  ]);
  return port;
}

function mouseUnderside(body, metal) {
  const lower = chargingPort();
  // The same fixture is viewed from below in the exploded assembly. Keep
  // the two long glides tangent to the desk and the sensor set back from it.
  const hardware = batch();
  for (const x of [-17.2, 17.2]) {
    hardware.shell(x, 0, 3.4, 68.5, 1.7, [
      [0, 0, 0, 0.32, true],
      [0.07, 0.83, 7, 0.69, true],
      [0.31, 1.07, 53, 0.89, true],
      [0.52, 1.09, 90, 1, true],
    ]);
  }
  hardware.shell(0, -22, 8, 9, 3.8, [
    [0, 0.01, 90, 0.38, true],
    [0.27, 0.17, 45, 1, true],
    [1.2, 0.22, 90, 0.79, true],
    [1.55, 0.11, 126, 0.06, true],
  ]);
  hardware.shell(10, -22, 4.5, 9.2, 2.24, [
    [0, 0.06, 90, 1, true],
    [0.3, 0.11, 90, 0.27, true],
  ]);
  lower.shell(10, -54.1, 3.8, 5.25, 1.9, [
    [0, 0.11, 0, 0.41, true],
    [0.06, 0.58, 21, 0.83, true],
    [0.32, 0.73, 90, 1, true],
  ]);
  const details = hardware.finish(
    body,
    'Mouse glides and optical sensor',
    new T.MeshStandardMaterial({
      color: 0x23262a,
      metalness: 0.17,
      roughness: 0.47,
      vertexColors: true,
    }),
  );
  details.position.y = 1.1;
  details.rotation.z = PI;
  const port = lower.finish(body, 'Power switch and charging port', metal);
  port.position.set(0, 1.09, 33.7);
  port.rotation.z = PI;
}

function mouse(root) {
  const body = new T.Group();
  body.name = 'Magic Mouse';
  body.position.set(mousePose[0], 0, mousePose[1]);
  body.rotation.y = mousePose[2];
  body.scale.setScalar(0.001);
  root.add(body);
  const { ctx, map } = artwork(60, 116, 8);
  // A cool grey mark visible through the clear top shell.
  ctx.translate(0, 31.6);
  ctx.scale(0.94, 0.94);
  ctx.fillStyle = '#a7acb1';
  ctx.beginPath();
  ctx.moveTo(0, -3.54);
  ctx.bezierCurveTo(-5.2, -6.09, -6.1, 0.1, -3.57, 4.05);
  ctx.bezierCurveTo(-2.04, 6.49, -1.31, 4.78, 0, 4.78);
  ctx.bezierCurveTo(1.73, 4.78, 2.17, 6.33, 3.71, 4.1);
  ctx.quadraticCurveTo(4.63, 2.91, 4.97, 1.66);
  ctx.bezierCurveTo(2.54, 0.68, 2.53, -1.8, 4.38, -2.88);
  ctx.quadraticCurveTo(2.93, -5.16, 0, -3.54);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.07, -4.05);
  ctx.quadraticCurveTo(-0.08, -6.21, 2.37, -6.73);
  ctx.quadraticCurveTo(2.43, -4.35, -0.07, -4.05);
  ctx.fill();

  const shell = batch(),
    base = batch(),
    count = 112;
  function edge(mesh, r, h, light, join, top = false) {
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count;
      const f = (t) => Math.sign(t) * pow(abs(t), 0.605);
      const u = f(cos(a)) * r,
        v = f(sin(a)) * r;
      const X = 28.55 * u * (1 - 0.011 * v),
        Z = 56.75 * v;
      const arch = 15.63 * (1 - v * v) + 2.23 - 2.49 * u * u;
      const Y =
        h + (top || r > 0.82 ? 0.52 * v * v : 0) + (top ? arch * pow(Math.max(0, 1 - pow(r, 6)), 0.37) : 0);
      mesh.vertex(X, Y, Z, 0, 1, 0, light, 0.5 + X / 60, 0.5 - Z / 116);
    }
    if (join) mesh.link(count);
  }
  // The perimeter rolls under the touch surface and catches a thin highlight.
  edge(base, 0.737, 1.11, 0.92, false);
  edge(base, 0.812, 1.33, 0.84, true);
  edge(base, 0.938, 2.33, 0.74, true);
  edge(base, 0.956, 2.68, 0.9, true);
  edge(base, 0.967, 3.18, 1, true);
  edge(base, 0.971, 3.61, 0.73, true);
  edge(base, 0.969, 3.88, 0.16, true);
  edge(base, 0.958, 4.26, 0.06, true);
  edge(base, 0.93, 4.41, 0.08, true);
  base.lid(count, 0, 4.41, 0, 0, 1, 0, 0.38);
  base.bottom(0, count, 0, 1.11, 0, 0.92);
  const metal = new T.MeshStandardMaterial({
    color: 0xbfc4c9,
    metalness: 0.63,
    roughness: 0.32,
    vertexColors: true,
  });
  base.finish(body, 'Aluminium chassis', metal, true);
  mouseUnderside(body, metal);
  edge(shell, 0.955, 4.17, 0.48, false);
  edge(shell, 0.987, 4.22, 0.74, true);
  edge(shell, 0.998, 4.34, 0.96, true);
  edge(shell, 1, 4.57, 1, true);
  for (let i = 1; i < 43; i++) {
    const r = 1 - pow(i / 43, 2.06);
    edge(shell, r, 4.57, 1 - 0.13 * pow(r, 10), true, true);
  }
  shell.lid(count, 0, 22.43, 0, 0, 1, 0, 1, 0.5, 0.5);
  const surface = shell.finish(
    body,
    'Seamless touch surface',
    new T.MeshPhysicalMaterial({
      color: 0xd4d8dd,
      map,
      roughness: 0.23,
      clearcoat: 1,
      clearcoatRoughness: 0.09,
      ior: 1.54,
      vertexColors: true,
    }),
    true,
  );
  return { body, surface };
}

// A short contact falloff sits just beneath the curved plastic undersides.
function contacts(root, mouseBody) {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 392;
  const ctx = c.getContext('2d');
  function shadow([x, z, yaw], draw) {
    ctx.save();
    ctx.translate(450 + 2000 * (x - 0.06), 196 + 2000 * (z - 0.25));
    ctx.rotate(-yaw);
    ctx.scale(2, 2);
    for (const [blur, alpha] of [
      [16, 0.37],
      [5, 0.49],
      [2, 0.53],
    ]) {
      ctx.filter = 'blur(' + blur + 'px)';
      ctx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
      ctx.beginPath();
      draw();
      ctx.fill();
    }
    ctx.restore();
  }
  shadow(keyPose, () => ctx.roundRect(-138.5, -56.8, 277, 113.6, 11.6));

  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    opacity: 0.89,
    depthWrite: false,
    toneMapped: false,
  });
  mat.map.anisotropy = 4;
  const plane = new T.Mesh(new T.PlaneGeometry(0.45, 0.196), mat);
  plane.name = 'Peripheral contact shadows';
  plane.rotation.x = -PI / 2;
  plane.position.set(0.06, 0.00014, 0.25);
  root.add(plane);

  // Move the contact occlusion with the mouse. Model units inside the
  // input groups are millimetres.
  const shade = new T.Mesh(
    new T.PlaneGeometry(112, 168),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 st;
      void main(){
        st=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 st;
      void main() {
        vec2 d=abs(st)-vec2(5.2,31.2);
        float edge=max(length(max(d,vec2(0.)))+min(0.,max(d.x,d.y))-20.,0.);
        float deep=.62*exp(-edge*.63)+.28*exp(-edge*.158);
        gl_FragColor=vec4(0.,0.,0.,deep);
      }
    `,
    }),
  );
  shade.name = 'Mouse contact shadow';
  shade.rotation.x = -PI / 2;
  shade.position.y = 0.14;
  mouseBody.add(shade);
}

export function makeInputs() {
  const inputs = new T.Group();
  inputs.name = 'Desktop input devices';
  const keys = keyboard(inputs);
  const pointer = mouse(inputs);
  contacts(inputs, pointer.body);
  inputs.controls = { keys, pointer };
  return inputs;
}
