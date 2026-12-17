import { MathUtils, Box3, Vector3 } from '/vendor/three180/three.module.min.js';

const { lerp, clamp, smoothstep } = MathUtils;
const targetBox = new Box3();
const size = new Vector3(),
  center = new Vector3();

// Match pointer picks to the object in 3D, including after a window resize.
// Use simple interaction volumes so gaps in the lettering are clickable.
export function hitObject(state, ray) {
  if (state.flight) return false;
  if (state.view === 'education') {
    if (state.wide || Math.abs(state.travel - state.index) > 0.1) return false;
    center.set(-1.6, 0.9, -14.5);
    size.set(5.6, 1.8, 0.64);
  } else if (state.view === 'experience') {
    center.set(0.15, -1.92, 0);
    size.set(2.24, 3.12, 0.46);
  } else return false;
  return ray.intersectsBox(targetBox.setFromCenterAndSize(center, size));
}

// Compose the physical subject alongside the text in landscape, above
// it in portrait. The real camera travels between stops, without scroll.
export function appCamera(state, eye, origin, near, look, wide, inspect) {
  eye.rotation.z = 0;
  const { aspect } = eye;
  const vertical = aspect < 1.08;
  const clear = wide;
  const spread = lerp(vertical ? 0 : 0.222, 0, clear);
  const t = state.travel;
  let x, y, z, pitch, yaw, ratio;
  if (state.view === 'education') {
    const angle = [-0.34, 0, 0.28];
    const a = lerp(angle[Math.floor(t)], angle[Math.ceil(t)], t % 1);
    const r = 9.6 + 0.62 * Math.sin(t * Math.PI * 0.5) ** 2 + 4.2 * (state.lift || 0);
    x = -1.6 + Math.sin(a) * r;
    z = -14.5 + Math.cos(a) * r;
    y = 1.8 + 0.42 * smoothstep(t, 1, 2) + 18 * (state.lift || 0);
    ratio = Math.max(0.84, (vertical ? 0.79 : 1.42) / aspect);
    yaw = a + Math.atan(spread * (1 - 0.13 * smoothstep(t, 1, 2)) * ratio * aspect) * (1 - (state.lift || 0));
    pitch =
      Math.atan((0.94 - y) / r) -
      (vertical ? (1 - clear) * Math.atan((0.156 + 0.054 * Math.max(0, 1 - Math.abs(t - 1))) * ratio) : 0);
  } else if (state.view === 'experience') {
    const height = lerp(vertical ? 8.28 : 5.28, Math.max(3.82, 2.66 / aspect), clear);
    eye.fov = (Math.atan(height / 16) * 360) / Math.PI;
    eye.position.set(
      0.15 - spread * aspect * height,
      -1.92 - (vertical ? 0.249 : 0.047) * height * (1 - clear),
      8,
    );
    eye.rotation.set(0, 0, 0);
    return;
  } else return;
  const amount = near * (1 - inspect);
  const turn = clamp(0.035 + clear * 0.54, 0, 0.59);
  eye.position.x = lerp(eye.position.x, origin + x + look.x * 0.1, amount);
  eye.position.y = lerp(eye.position.y, y - look.y * 0.08, amount);
  eye.position.z = lerp(eye.position.z, z, amount);
  eye.rotation.y = lerp(eye.rotation.y, yaw - turn * look.x, amount);
  eye.rotation.x = lerp(eye.rotation.x, pitch + look.y * (0.025 + 0.19 * clear), amount);
  eye.fov = lerp(eye.fov, (Math.atan(0.5 * ratio) * 360) / Math.PI, amount);
}
