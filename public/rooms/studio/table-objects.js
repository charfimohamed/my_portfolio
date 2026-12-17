import * as T from '/vendor/three180/three.module.min.js';

// Object dimensions are in centimetres. Each model sits on the same
// tabletop as the original reading lamp and is built only on first use.
const front = Math.PI / 2;
function place(parent, object, x, y, z) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function part(parent, shape, material, x, y, z) {
  return place(parent, new T.Mesh(shape, material), x, y, z);
}
function finish(color, metalness = 0.12, roughness = 0.38) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}

// Divide only the roundovers. The long flats between them stay planar.
function shell(parent, material, x, y, z, w, h, d, radius) {
  const geometry = new T.BoxGeometry(w, h, d, 7, 7, 7);
  const { position, normal } = geometry.attributes;
  const point = new T.Vector3(),
    edge = new T.Vector3();
  const half = new T.Vector3(w, h, d).multiplyScalar(0.5);
  const interior = half.clone().addScalar(-radius);
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).divide(half);
    edge.set(Math.sign(point.x), Math.sign(point.y), Math.sign(point.z));
    point.multiplyScalar(7).sub(edge).normalize();
    normal.setXYZ(i, point.x, point.y, point.z);
    point.multiplyScalar(radius).add(edge.multiply(interior));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  return part(parent, geometry, material, x, y, z);
}
function disc(parent, material, x, y, z, r, length, axis = 'z') {
  const mesh = part(parent, new T.CylinderGeometry(r, r, length, 40), material, x, y, z);
  if (axis === 'z') mesh.rotation.x = front;
  if (axis === 'x') mesh.rotation.z = front;
  return mesh;
}
function bead(parent, material, x, y, z, radius) {
  return part(parent, new T.SphereGeometry(radius, 24, 16), material, x, y, z);
}

function robot(group, { cream, navy, brass, amber, glass }) {
  const head = place(group, new T.Group(), 0, 26.2, 0);
  shell(group, navy, 0, 1.2, 0, 20, 2.4, 15, 1.15);
  shell(group, cream, 0, 8.2, 0, 23, 13.5, 17, 5.6);
  disc(group, brass, 0, 15, 0, 6, 3.5, 'y');
  shell(head, cream, 0, 0, 0, 35, 24, 21.5, 8.7);
  shell(head, brass, 0, 0, 6.4, 32, 20.8, 10.4, 5.1);
  shell(head, glass, 0, 0, 7.4, 31.3, 20, 10, 4.9);
  disc(head, brass, 0, 14.8, -2, 0.63, 6, 'y');
  bead(head, amber, 0, 18, -2, 1.95);
  const eyes = [];
  for (const side of [-1, 1]) {
    disc(head, navy, side * 17.4, 0, 0, 6.1, 3.2, 'x');
    disc(head, brass, side * 19, 0, 0, 5.05, 1.4, 'x');
    disc(head, cream, side * 19.8, 0, 0, 4.3, 0.58, 'x');
    const arm = shell(group, navy, side * 12.2, 8, 0, 5, 10, 7.5, 2.45);
    arm.rotation.z = side * 0.27;
    eyes.push(shell(head, amber, side * 6.4, 0.6, 12.55, 2.5, 6.2, 1.4, 0.69));
  }
  for (let i = -2; i <= 2; i++) disc(group, navy, i * 1.85, 8, 8.54, 0.56, 0.2);
  return (time) => {
    head.rotation.z = 0.06 + Math.sin(time * 1.37) * 0.05;
    head.rotation.y = Math.sin(time * 0.87) * 0.17;
    const blink = Math.max(0, 1 - Math.abs((time % 4.4) - 3) * 9);
    for (const eye of eyes) eye.scale.y = 1 - blink * 0.88;
  };
}

function drawingPad(group, { navy, silver, glass, cream, screen }) {
  shell(group, silver, 0, 0.85, 0, 28, 1.7, 17, 0.62);
  shell(group, silver, 0, 10, -4, 13, 19, 2, 0.83).rotation.x = -0.22;
  const frame = place(group, new T.Group(), 0, 21, 0);
  frame.rotation.x = -0.29;
  shell(frame, silver, 0, 0, 0, 50, 32, 2.3, 1.14);
  shell(frame, glass, 0, 0, 0.8, 49.5, 31.5, 1.15, 0.57);
  part(frame, new T.PlaneGeometry(46.6, 27), screen, 0, 0, 1.4);
  disc(frame, navy, 0, 14.62, 1.4, 0.45, 0.1);
  disc(frame, cream, 0, 16.83, 0, 0.74, 26, 'x');
  disc(frame, silver, 11.6, 16.83, 0, 0.78, 0.55, 'x');
  part(frame, new T.ConeGeometry(0.74, 2.7, 24), cream, -14.35, 16.83, 0).rotation.z = front;
}

function filmCamera(group, { navy, glass, silver, brass, amber }) {
  group.rotation.y -= 0.46;
  shell(group, navy, -2, 11.6, 0, 35, 23.2, 17, 2.6);
  shell(group, silver, -2, 11.6, 8.23, 32, 20.5, 1.1, 0.54);
  shell(group, navy, -2, 11.6, 8.84, 30.5, 19, 0.7, 0.34);
  for (let i = 0; i < 6; i++) shell(group, glass, -14 + 1.5 * i, 11.5, 9.3, 0.83, 9.7, 0.5, 0.24);
  disc(group, brass, 5, 11.8, 9.6, 5.2, 1.3);
  disc(group, navy, 5, 11.8, 10.4, 4.4, 0.7);
  disc(group, amber, 5, 11.8, 11, 1.86, 0.6);
  disc(group, silver, 17, 12, 0, 6, 4, 'x');
  disc(group, glass, 21, 12, 0, 7.15, 6.4, 'x');
  disc(group, brass, 23.6, 12, 0, 7.45, 0.6, 'x');
  disc(group, navy, 25, 12, 0, 7.6, 2, 'x');
  bead(group, glass, 26, 12, 0, 6.65).scale.x = 0.28;
  const rim = new T.Shape();
  rim.absarc(0, 0, 11.7, 0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const hole = new T.Path();
    hole.absarc(6.84 * Math.cos(a), 6.84 * Math.sin(a), 3.12, 0, Math.PI * 2, true);
    rim.holes.push(hole);
  }
  const reel = new T.ExtrudeGeometry(rim, {
    depth: 0.5,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 12,
  });
  const spools = [-1, 1].map((side) => {
    const axle = place(group, new T.Group(), -2 + side * 12.15, 33.6, 0);
    disc(axle, glass, 0, 0, 0, 11.1, 8.9);
    for (const z of [-5.2, 4.7]) part(axle, reel, silver, 0, 0, z);
    disc(axle, navy, 0, 0, 5.4, 2.6, 0.9);
    disc(axle, brass, 0, 0, 6.1, 1.45, 0.7);
    return axle;
  });
  return (time) => spools.forEach((spool, i) => (spool.rotation.z = i * 0.3 - time * 0.36));
}

function computer(group, { cream, brass, navy, silver, glass, screen }) {
  shell(group, navy, 0, 1, 0, 28, 2, 22, 0.8);
  shell(group, cream, 0, 21.6, 0, 35, 40.5, 25, 2.15);
  shell(group, brass, 0, 21.6, 8, 35.1, 40.6, 0.34, 0.16);
  shell(group, silver, 0, 26.4, 12, 30.6, 23, 2, 0.92);
  shell(group, glass, 0, 26.4, 12.82, 29.3, 21.7, 2.1, 1);
  part(group, new T.PlaneGeometry(27.7, 16), screen, 0, 26.4, 13.9);
  shell(group, navy, 6.7, 10, 12.55, 15.6, 1.5, 0.54, 0.25);
  for (let i = 0; i < 4; i++) shell(group, navy, -13 + 1.5 * i, 7, 12.5, 0.72, 3, 0.44, 0.21);
  disc(group, brass, 13.4, 7.1, 12.55, 0.91, 0.46);
}

export function tableObjects(interior, screen) {
  const lamp = interior.getObjectByName('Reading lamp');
  const finishes = {
    cream: finish(0xfff1dd),
    silver: finish(0xadb7bc, 0.44),
    brass: finish(0xdda25b, 0.48),
    navy: finish(0x253141),
    glass: finish(0x101b30, 0.23, 0.19),
    amber: new T.MeshStandardMaterial({ color: 0xff701c, emissive: 0xff8e22, emissiveIntensity: 1.6 }),
    screen,
  };
  const key = new T.DirectionalLight(0xffe4c8, 2.1);
  const rim = new T.DirectionalLight(0xffb96b, 3.6);
  key.position.set(-4, 4, 2);
  rim.position.set(2, 2, -4);
  interior.add(key, rim, new T.HemisphereLight(0xe6efff, 0xad816e, 1.68));
  const builds = [null, robot, drawingPad, filmCamera, computer];
  const models = new Map();
  let active, start;
  return (state, time) => {
    const id = state && builds[state.index] ? state.index : 0;
    if (active?.id !== id) {
      if (active) active.group.visible = false;
      lamp.visible = !id;
      interior.userData.setLamp(!id);
      if (id && !models.has(id)) {
        const group = new T.Group();
        group.position.copy(lamp.position);
        group.rotation.y = -0.41;
        interior.add(group);
        models.set(id, { id, group, animate: builds[id](group, finishes) });
      }
      start = active ? time : time - 1;
      active = models.get(id) || { id, group: lamp };
      active.group.visible = true;
    }
    const t = time ? T.MathUtils.smoothstep(time - start, 0, 0.4) : 1;
    active.group.scale.setScalar((id ? 0.01 : 0.6) * (0.86 + t * 0.14));
    active.animate?.(time);
  };
}
