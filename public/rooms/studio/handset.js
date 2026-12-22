import * as T from '/vendor/three180/three.module.min.js';

const { PI } = Math;
const tilt = -0.245;
const height = 89;

// The body and glass have the same centreline. Draw all profiles in mm,
// allowing for the thickness of both bevels in the nominal dimensions.
function panel(width, length, radius, depth, bevel, segments = 5) {
  const shape = new T.Shape();
  const x = width / 2 - bevel,
    y = length / 2 - bevel,
    r = radius - bevel;
  const k = r * 0.61;
  shape.moveTo(x - r, -y);
  shape.bezierCurveTo(x - r + k, -y, x, -y + r - k, x, -y + r);
  shape.lineTo(x, y - r);
  shape.bezierCurveTo(x, y - r + k, x - r + k, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.bezierCurveTo(-x + r - k, y, -x, y - r + k, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.bezierCurveTo(-x, -y + r - k, -x + r - k, -y, -x + r, -y);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: segments,
  }).translate(0, 0, bevel - depth / 2);
}

function turned(profile) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    48,
  );
}

function finish(color, roughness, metalness) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

// Combine fittings of each finish on the same moving part so the tiny
// buttons, seals, lenses and antenna breaks don't each need another draw.
function assemble(parent, name, material, parts) {
  const position = [],
    normal = [];
  for (const geometry of parts) {
    const { attributes } = geometry.index ? geometry.toNonIndexed() : geometry;
    position.push(...attributes.position.array);
    normal.push(...attributes.normal.array);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  geometry.scale(0.001, 0.001, 0.001);
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

function chargingStand(parent) {
  const pad = turned([
    [0, 0],
    [35.4, 0],
    [35.6, 0.25],
    [35.6, 1.45],
    [0, 1.45],
  ]);
  const base = turned([
    [0, 1.2],
    [36, 1.2],
    [36.8, 1.45],
    [37, 1.9],
    [37, 5.5],
    [36.8, 6],
    [36.4, 6.4],
    [35.8, 6.55],
    [0, 6.55],
  ]);
  const stem = panel(21, 85, 3.5, 6.2, 1.1).rotateX(0.06).translate(0, 48, -17.7);
  const hinge = new T.CylinderGeometry(5.4, 5.4, 20, 28).rotateZ(PI / 2).translate(0, 86, -15.4);
  const disc = turned([
    [0, -13],
    [24, -13],
    [26.3, -12.5],
    [27, -11],
    [27, -5.4],
    [0, -5.4],
  ]);
  const cushion = turned([
    [26.6, -5.6],
    [26.5, -4.7],
    [25, -4],
    [0, -4],
  ]);
  for (const g of [disc, cushion]) g.rotateX(PI / 2 + tilt).translate(0, height, 1);
  assemble(parent, 'Magnetic stand', finish(0x515459, 0.36, 0.67), [base, stem, hinge, disc]);
  assemble(parent, 'Grip pads', finish(0x161819, 0.8, 0.04), [pad, cushion]);
}

function screenGlass() {
  const glass = finish(0x05070b, 0.078, 0.08);
  // The light cards in the studio environment are prefiltered. Resolve
  // the narrow window edge separately so it can slide across the dark OLED.
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #ifdef USE_ENVMAP
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        vec2 wall = ray.xy / max(.06, ray.z);
        float cut = wall.x + .72*wall.y;
        float light = smoothstep(-.49,-.342,cut) * (1.-smoothstep(-.338,-.203,cut));
        float glint = smoothstep(-.387,-.371,cut) * (1.-smoothstep(-.368,-.352,cut));
        light *= .5+.5*smoothstep(.13,.36,wall.y);
        outgoingLight += envMapIntensity * (light*.23 + glint*.071) * vec3(.87,.94,1.);
      #endif
      #include <opaque_fragment>`,
    );
  };
  glass.customProgramCacheKey = () => 'phone-glass';
  return glass;
}

function phone(parent) {
  const chassis = [panel(71.6, 149.6, 12.8, 7.45, 1.12, 12).translate(0, 0, -0.29)];
  const trim = [panel(70.8, 148.8, 12.4, 0.52, 0.14, 12).translate(0, 0, 3.405)];
  const rubber = [panel(70.4, 148.4, 12.2, 0.39, 0.1, 12).translate(0, 0, 3.72)];
  const lens = [];
  for (const side of [-1, 1]) {
    for (const y of [-58, 58]) {
      rubber.push(new T.BoxGeometry(0.15, 1.12, 5.58).translate(35.78 * side, y, -0.24));
    }
    const keys =
      side > 0
        ? [
            [18, 16.1],
            [-35, 13.4],
          ]
        : [
            [42, 7.3],
            [27, 10.5],
            [12, 10.5],
          ];
    for (const [y, length] of keys) {
      const key = (width, length, depth, x) =>
        panel(width, length, width / 2, depth, 0.12, 3)
          .rotateY((side * PI) / 2)
          .translate(side * x, y, -0.28);
      rubber.push(key(3.1, length + 0.65, 0.38, 35.7));
      trim.push(key(2.47, length, 0.81, 36.05));
    }
  }
  // Three raised lenses on a satin plinth, just above the charging disc.
  chassis.push(panel(37, 38.2, 8.9, 2, 0.5).translate(14.1, 52.8, -4.88));
  for (const [x, y] of [
    [21.2, 61.2],
    [21.2, 44.5],
    [6.9, 52.8],
  ]) {
    trim.push(new T.CylinderGeometry(7.6, 7.7, 2.05, 32).rotateX(-PI / 2).translate(x, y, -6.8));
    rubber.push(new T.CircleGeometry(7.15, 32).rotateY(PI).translate(x, y, -7.89));
    lens.push(new T.SphereGeometry(4.7, 20, 8).scale(1, 1, 0.08).translate(x, y, -7.85));
  }
  assemble(parent, 'Cover glass', screenGlass(), [
    panel(69.9, 147.9, 12, 0.83, 0.25, 12).translate(0, 0, 4.07),
  ]);
  const sensors = panel(21, 5.8, 2.9, 0.1, 0.032).translate(0, 66.1, 4.5);
  const speaker = panel(11.7, 0.57, 0.28, 0.11, 0.04).translate(0, 73.4, 4.46);
  lens.push(new T.SphereGeometry(1.64, 22, 10).scale(1, 1, 0.063).translate(7.4, 66.1, 4.54));
  assemble(parent, 'Camera island', finish(0x030407, 0.52, 0.56), [sensors, speaker]);
  assemble(parent, 'Optics', finish(0x15223b, 0.11, 0.51), lens);
  assemble(parent, 'Graphite enclosure', finish(0x676667, 0.39, 0.68), chassis);
  assemble(parent, 'Machined edges and controls', finish(0xadaca9, 0.23, 0.83), trim);
  assemble(parent, 'Recesses and seals', finish(0x111317, 0.43, 0.16), rubber);
}

export function makeHandset() {
  const stand = new T.Group();
  stand.name = 'Handset';
  stand.position.set(0.298, 0, 0.074);
  stand.rotation.y = -0.24;
  chargingStand(stand);
  const handset = new T.Group();
  handset.name = 'Phone';
  handset.position.set(0, height * 0.001, 0.001);
  handset.rotation.x = tilt;
  phone(handset);
  stand.add(handset);
  return stand;
}

// Project an actual DOM surface from millimetres on the glass. The same
// matrix is used by the hit target and the moving lock screen.
export function handsetDisplay(stand, camera) {
  const device = stand.getObjectByName('Phone');
  const rest = device.position.clone();
  const centre = new T.Vector3();
  const projection = new T.Matrix4();
  const local = new T.Matrix4()
    .makeScale(0.0672 / 390, -0.1455 / 844, 1)
    .setPosition(-0.0336, 0.07275, 0.00457);
  const target = document.getElementById('desk-phone');
  const flight = document.getElementById('phone-flight');
  let previous = 0;
  return {
    centre,
    pitch: -tilt,
    lift(zoom) {
      if (previous === zoom) return false;
      previous = zoom;
      // Slide off the magnet first, then lift clear of the cup.
      device.position.copy(rest);
      device.position.y += 0.083 * T.MathUtils.smoothstep(zoom, 0.08, 0.85);
      device.position.z += 0.064 * T.MathUtils.smoothstep(zoom, 0, 0.72);
      device.rotation.z = -0.052 * Math.sin(zoom * Math.PI);
      device.updateWorldMatrix(true, false);
      centre.set(0, 0, 0.00457).applyMatrix4(device.matrixWorld);
      return true;
    },
    project(w, h, zoom) {
      if (!target) return;
      projection
        .makeScale(w / 2, -h / 2, 1)
        .setPosition(w / 2, h / 2, 0)
        .multiply(camera.projectionMatrix)
        .multiply(camera.matrixWorldInverse)
        .multiply(device.matrixWorld)
        .multiply(local);
      const el = projection.elements;
      projection.multiplyScalar(1 / el[15]);
      el[2] = el[6] = el[14] = 0;
      el[10] = 1;
      const matrix = 'matrix3d(' + el.join(',') + ')';
      if (!zoom) target.style.transform = matrix;
      if (flight && (zoom || document.body.dataset.mode === 'phone')) flight.style.transform = matrix;
    },
  };
}
