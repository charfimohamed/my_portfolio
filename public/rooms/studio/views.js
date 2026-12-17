import { MathUtils, Box3, Vector3 } from '/vendor/three180/three.module.min.js';

const { lerp, clamp, smoothstep } = MathUtils;
const targetBox = new Box3();
const size = new Vector3(),
  center = new Vector3();

// Match pointer picks to the object in 3D, including after a window resize.
// Use simple interaction volumes so gaps in the lettering are clickable.
export function hitObject(state, ray) {
  if (state.flight) return false;
  if (state.view !== 'experience' && (state.wide || Math.abs(state.travel - state.index) > 0.1)) return false;
  if (state.view === 'education') {
    center.set(-1.6, 0.9, -14.5);
    size.set(5.6, 1.8, 0.64);
  } else if (state.view === 'experience') {
    center.set(0.15, -1.92, 0);
    size.set(2.24, 3.12, 0.46);
  } else if (state.index >= 5) {
    center.set(-3.565, 1.08, -7.41);
    size.set(0.741, 0.48, 0.22);
  } else {
    center.set(3.23, 0.765, -4.57);
    size.set(0.54, 0.48, 0.38);
  }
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
  } else {
    // Orbit the objects on the reading table, then track to the laptop.
    // Offset along the optical axis to leave room for the caption.
    const bench = smoothstep(t, 4, 5);
    const angle = -0.21 + 0.16 * Math.sin(t * 2.2);
    const distance = (vertical ? 1.43 : 1.22) + clear * 1.28 + 0.048 * Math.cos(t * 2);
    const height = 0.97 + 0.06 * Math.sin(t * 1.9) + 0.35 * clear;
    const a = -0.125 + 0.315 * Math.sin((t - 10) * 0.37);
    const r = (vertical ? 2.24 : 2.02) + 0.385 * Math.cos((t - 9) * 0.51);
    const deskHeight = 1.26 + Math.sin((t * Math.PI) / (state.count - 1)) * 0.29;
    ratio = Math.max(0.84, (vertical ? 0.84 : 1.46) / aspect);
    x = lerp(3.23 + Math.sin(angle) * distance, -3.565 + Math.sin(a) * r, bench);
    z = lerp(-4.57 + Math.cos(angle) * distance, -7.41 + Math.cos(a) * r, bench);
    y = lerp(height, deskHeight, bench);
    yaw = lerp(angle, a, bench) + Math.atan(spread * ratio * aspect);
    pitch = lerp(
      Math.atan((0.757 - height) / distance) - Math.atan((vertical ? 0.24 : 0.123) * ratio) * (1 - clear),
      Math.atan((1.08 - deskHeight) / r) - (vertical ? 0.3 : 0.099) * (1 - clear),
      bench,
    );
  }
  const amount = near * (1 - inspect);
  const turn = clamp(0.035 + clear * 0.54, 0, 0.59);
  eye.position.x = lerp(eye.position.x, origin + x + look.x * 0.1, amount);
  eye.position.y = lerp(eye.position.y, y - look.y * 0.08, amount);
  eye.position.z = lerp(eye.position.z, z, amount);
  eye.rotation.y = lerp(eye.rotation.y, yaw - turn * look.x, amount);
  eye.rotation.x = lerp(eye.rotation.x, pitch + look.y * (0.025 + 0.19 * clear), amount);
  eye.fov = lerp(eye.fov, (Math.atan(0.5 * ratio) * 360) / Math.PI, amount);
}
