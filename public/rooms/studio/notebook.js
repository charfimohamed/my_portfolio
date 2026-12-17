import * as T from '/vendor/three180/three.module.min.js';
import { journalSketch } from './journal-sketch.js';
import { noteInk } from './note-ink.js';
import { guestCode } from './lock.js';

const { PI, cos, sin, exp } = Math;
const { clamp, lerp, smoothstep } = T.MathUtils;

// Use a 360 × 540 drawing grid for both halves. Keep the vector ink separate
// from the paper so the same artwork survives on the non-WebGL reading view.
function ballpoint(svg, width, height) {
  const size = ' width="' + width + '" height="' + height + '"';
  const source = svg.replace(/ (?:width|height)="100%"/g, '').replace('<svg', '<svg' + size);
  return 'data:image/svg+xml,' + encodeURIComponent(source);
}

// “Mac unlock code”, written in the same blue pen as the four figures.
function heading(ctx) {
  ctx.save();
  ctx.translate(49, 230);
  ctx.rotate(-0.028);
  ctx.scale(1.19, 1.19);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = '#1a305c';
  ctx.lineWidth = 2.35;
  ctx.stroke(new Path2D(`
    M0 0 Q3 -15 4 -23 L10 -6 Q15 -16 21 -23 L19 0
    M36 -12 C29 -18 21 -3 26 0 Q31 2 36 -13 Q33 0 38 0
    M52 -12 C45 -17 37 -4 43 -1 Q46 1 53 -4
    M67 -13 C66 -6 62 6 73 -3 L77 -13 Q74 -1 78 0
    M83 -13 L81 0 Q95 -25 92 -7 L92 -1
    M103 -24 Q94 3 102 -1
    M114 -13 C106 -13 103 -1 110 0 C117 1 122 -14 113 -12
    M133 -11 C127 -18 117 -3 124 -1 Q127 1 133 -4
    M142 -24 Q137 -6 137 0 M149 -14 L138 -7 Q145 -5 149 0
    M174 -11 C168 -19 156 -1 165 0 Q169 1 174 -4
    M185 -13 C177 -14 173 -1 181 0 C188 0 192 -14 184 -12
    M202 -11 C195 -19 187 -1 194 0 Q200 1 205 -23 Q199 -1 204 0
    M209 -5 C223 -8 218 -17 212 -12 C205 -6 207 5 219 -3
  `));
  ctx.restore();
}

function stationery(left, grain) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1620;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(3, 3);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, 360, 540);
  ctx.fillStyle = '#664a3961';
  ctx.beginPath();
  for (let y = 18; y < 540; y += 18) {
    for (let x = 18; x < 360; x += 18) {
      ctx.moveTo(x + 0.93, y);
      ctx.arc(x, y, 0.93, 0, PI * 2);
    }
  }
  ctx.fill();

  // The ends of the sewn sections darken towards the joint. The narrow
  // highlight on the opposite edge follows the last curl of the sheet.
  const wash = ctx.createLinearGradient(left ? 360 : 0, 0, left ? 0 : 360, 0);
  wash.addColorStop(0, '#492513a8');
  wash.addColorStop(0.024, '#73421854');
  wash.addColorStop(0.088, '#80522412');
  wash.addColorStop(0.21, '#71451e00');
  wash.addColorStop(0.88, '#fffbd600');
  wash.addColorStop(0.976, '#fffef577');
  wash.addColorStop(1, '#a2754926');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 360, 540);
  ctx.globalCompositeOperation = 'multiply';
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  function draw(src, paint, fallback) {
    const image = new Image();
    image.onload = () => {
      ctx.save();
      paint(image);
      ctx.restore();
      map.needsUpdate = true;
    };
    image.onerror = () => {
      fallback?.();
      map.needsUpdate = true;
    };
    image.src = src;
  }
  if (left) {
    draw(ballpoint(journalSketch, 1080, 1620), (image) => ctx.drawImage(image, 2, 9, 342, 513));
    draw('/images/room/charfi.png', (image) => {
      ctx.translate(246, 477);
      ctx.rotate(-0.094);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(image, 48, 6, 216, 124, -52, -30, 104, 60);
    });
  } else {
    heading(ctx);
    draw(ballpoint(noteInk, 800, 800), (image) => {
      // Separate the Mac drawing from the digits to make room for the caption.
      ctx.translate(182, 0);
      ctx.rotate(-0.021);
      ctx.drawImage(image, 0, 0, 800, 436, -139, 32, 270, 147.15);
      ctx.drawImage(image, 0, 436, 800, 364, -164, 247, 314, 142.87);
    }, () => {
      ctx.fillStyle = '#192e58';
      ctx.textAlign = 'center';
      ctx.font = 'italic 92px serif';
      ctx.fillText(guestCode, 180, 355);
    });
  }
  return map;
}

function fibres() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const ctx = tile.getContext('2d');
  const image = ctx.createImageData(192, 192);
  let seed = 3719;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const value = (seed / 2147483647 - 0.5) * 13;
    image.data[i] = 251 + value;
    image.data[i + 1] = 245 + value;
    image.data[i + 2] = 224 + value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return tile;
}

// The open book is 199.2 mm wide. At rest the two inked faces meet at
// the 7 mm binding line. Build the left one face down with its UVs reversed.
function flex(geometry, left, open, curl, lining) {
  const { position, uv } = geometry.attributes;
  const sign = left ? -1 : 1;
  for (let i = 0; i < position.count; i++) {
    const u = left ? 1 - uv.getX(i) : uv.getX(i);
    const v = uv.getY(i);
    const edge = Math.max(0, 97 * u - 92);
    const z = (0.5 - v) * 2 * (67.75 + Math.sqrt(Math.max(0, 25 - edge * edge)));
    const arch = 32 * u * exp(-6.6 * u) + 0.23 * sin(PI * u) + 0.16 * u ** 8 * (1 - v);
    const lift = -0.08 + open * arch * (lining ? 0.48 : 1) - (lining ? 0.06 : 0);
    // An unsupported sheet follows the board more slowly at the fore-edge.
    const bend = u * curl * (0.9 + 0.2 * v);
    const x = -49.3 + 97 * u * cos(bend);
    const y = 7 + sign * (lift + 97 * u * sin(bend));
    position.setXYZ(i, x * 0.001, y * 0.001, z * 0.001);
  }
  geometry.computeVertexNormals();
}

// The curved and relaxed positions are fixed for each material. Interpolate
// them on the GPU, including in the sun's depth pass and the desk reflection.
function poses(geometry, targets) {
  for (const attribute of ['position', 'normal']) {
    geometry.morphAttributes[attribute] = targets.map((target) => target.attributes[attribute]);
  }
}

export function writingPaper(notebook) {
  const grain = fibres();
  for (const name of ['Desk sketch', 'Guest code', 'Flyleaf']) {
    const left = name !== 'Guest code';
    const lining = name === 'Flyleaf';
    const geometry = new T.PlaneGeometry(1, 1, 56, 16);
    flex(geometry, left, 0, 0, lining);
    const rest = geometry.clone();
    flex(rest, left, 1, 0, lining);
    const targets = [rest];
    if (left) {
      const turn = geometry.clone();
      flex(turn, left, 0, lining ? 0.046 : 0.099, lining);
      targets.push(turn);
    }
    poses(geometry, targets);
    const material = new T.MeshStandardMaterial({
      map: lining ? null : stationery(left, grain),
      color: lining ? 0xfff3d9 : 0xffffff,
      side: T.DoubleSide,
      roughness: 0.94,
    });
    const sheet = new T.Mesh(geometry, material);
    sheet.name = name;
    notebook.add(sheet);
  }
}

// A continuous folded elastic loop. It wraps around both boards under
// tension, then bows out into a soft double layer alongside the pencil.
export function elastic(notebook) {
  const profile = [];
  for (const sign of [1, -1]) {
    for (let i = 0; i <= 36; i++) {
      profile.push([sign * 7.38, sign * 73.99 * (i / 18 - 1)]);
    }
    for (let i = 1; i <= 6; i++) {
      const angle = i * PI / 12;
      profile.push([sign * (5.95 + 1.43 * cos(angle)), sign * (73.99 + 1.43 * sin(angle))]);
    }
    for (let i = 0; i < 6; i++) {
      const angle = i * PI / 12;
      profile.push([-sign * (5.95 + 1.43 * sin(angle)), sign * (73.99 + 1.43 * cos(angle))]);
    }
  }
  profile.push(profile[0]);
  const taut = new T.PlaneGeometry(5.3, 1, 8, profile.length - 1);
  const loose = taut.clone();
  const colors = [];
  const position = taut.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const [y, z] = profile[Math.floor(i / 9)];
    const x = position.getX(i);
    const top = (1 + y / 7.38) / 2;
    const v = z / 75.42;
    const bow = (1 - v * v) * top;
    const shift = (0.92 + 0.53 * sin(5 * v)) * (1 - v * v) + 2.35 * bow;
    const hump = bow * (0.83 + 0.47 * cos(6 * v)) * (1 - x * x / 12);
    position.setXYZ(i, x, y, z);
    loose.attributes.position.setXYZ(i, x + shift, 0.054 * y + hump, z * 0.961);
    const rib = Math.abs(x) > 2.5 ? 0.45 : 0.88 + (i % 9 % 2) * 0.26;
    colors.push(rib, rib, rib);
  }
  for (const shape of [taut, loose]) {
    shape.scale(0.001, 0.001, 0.001);
    shape.computeVertexNormals();
  }
  taut.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  poses(taut, [loose]);
  const band = new T.Mesh(taut, new T.MeshStandardMaterial({
    color: 0x982e19, roughness: 0.88, side: T.DoubleSide, vertexColors: true,
  }));
  band.name = 'Elastic';
  band.position.set(0.037, 0.00739, 0);
  notebook.add(band);
}

export function bindNotebook(notebook, light) {
  const get = (name) => notebook.getObjectByName(name);
  function hinge(name) {
    const piece = get(name);
    const pivot = new T.Group();
    pivot.position.set(-0.0496, 0.007, 0);
    piece.position.sub(pivot.position);
    pivot.add(piece);
    notebook.add(pivot);
    return pivot;
  }
  const front = hinge('Linen cover');
  const block = hinge('Upper signatures');
  const fly = hinge('Flyleaf');
  const leaf = hinge('Desk sketch');
  const sketch = get('Desk sketch').morphTargetInfluences;
  const note = get('Guest code').morphTargetInfluences;
  const lining = get('Flyleaf').morphTargetInfluences;
  const pencil = get('Graphite pencil');
  const band = get('Elastic');
  const spine = get('Bound spine');
  const origin = notebook.position.clone();
  let last;
  return (progress) => {
    const t = clamp(progress, 0.19, 0.97);
    if (t === last) return false;
    last = t;
    // Keep the boards on the desk. Six centimetres clear the adjacent books.
    notebook.position.x = origin.x + 0.06 * smoothstep(t, 0.22, 0.61);
    light.notebookCenter.value.set(notebook.position.x, notebook.position.z);

    // Slide the band free and let the stretched loop relax onto the wood.
    const slip = smoothstep(t, 0.19, 0.36);
    const slack = smoothstep(t, 0.33, 0.43);
    band.position.x = 0.037 + 0.0188 * slip - 0.0017 * slack;
    band.morphTargetInfluences[0] = slack;
    band.position.y = lerp(0.00739, 0.00043, slack) + 0.0013 * sin(slip * PI);
    light.bandX.value = band.position.x;

    // A hexagonal barrel rolls over its flats, then drops 14 mm once the
    // shaft clears the fore-edge. Everything is reversible on interruption.
    const travel = smoothstep(t, 0.235, 0.545);
    const fall = clamp((t - 0.451) / 0.043, 0, 1);
    const bounce = smoothstep(t, 0.494, 0.535);
    const yaw = lerp(-0.39, 0.055, smoothstep(t, 0.235, 0.438));
    const roll = 2 * PI * travel;
    const radius = 0.004 * cos((roll % (PI / 3)) - PI / 6);
    pencil.position.set(
      lerp(-0.007, 0.070, travel),
      radius + 0.00005 + 0.014 * (1 - fall * fall) + 0.0014 * sin(PI * bounce),
      0.003 * travel,
    );
    pencil.rotation.set(-PI / 2, yaw, 0, 'YXZ');
    pencil.rotateY(roll);
    light.graphite.value.set(pencil.position.x, pencil.position.z, sin(yaw), cos(yaw));

    // The board leads the text block. Two thin leaves lag the heavier
    // signatures before settling over the compressed cloth spine.
    const turn = smoothstep(t, 0.46, 0.91);
    const page = smoothstep(t, 0.505, 0.97);
    front.rotation.z = PI * turn;
    block.rotation.z = PI * smoothstep(t, 0.475, 0.93);
    fly.rotation.z = PI * smoothstep(t, 0.49, 0.95);
    leaf.rotation.z = PI * page;
    spine.scale.y = 1 - 0.53 * smoothstep(turn, 0, 0.7);
    spine.position.y = 0.007 * spine.scale.y;
    light.coverGap.value = 0.13 * (1 - smoothstep(turn, 0.69, 1));
    note[0] = sketch[0] = lining[0] = smoothstep(page, 0, 0.72);
    lining[1] = sin(fly.rotation.z);
    sketch[1] = sin(leaf.rotation.z);
    return true;
  };
}
