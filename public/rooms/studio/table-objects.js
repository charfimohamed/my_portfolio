import * as T from '/vendor/three180/three.module.min.js';

// Local dimensions are in centimetres. Build only the model on the open page.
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

export function robot(group, { cream, navy, brass, amber, glass }) {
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

export function objectFinishes() {
  return {
    cream: finish(0xfff1dd),
    brass: finish(0xdda25b, 0.48),
    navy: finish(0x253141),
    glass: finish(0x101b30, 0.23, 0.19),
    amber: new T.MeshStandardMaterial({ color: 0xff701c, emissive: 0xff8e22, emissiveIntensity: 1.6 }),
  };
}
