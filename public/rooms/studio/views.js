import { workbench } from './workbench.js';
import { MathUtils, Box3, Vector3 } from '/vendor/three180/three.module.min.js';
import { journey } from '/four/content.js';
import { campusSign } from './campus-sign.js';
import { companySign } from './company-sign.js';

const { lerp, clamp, smoothstep } = MathUtils;
const stationSpacing = 6;
const targetBox = new Box3();
const size = new Vector3(),
  center = new Vector3();

// Match pointer picks to the object in 3D, including after a window resize.
// Use simple interaction volumes so gaps in the lettering are clickable.
export function hitObject(state, ray) {
  if (state.aura || state.flight || state.wide || Math.abs(state.travel - state.index) > 0.1) return false;
  if (state.view === 'education') {
    center.set(-1.6, 0.9, -14.5);
    size.set(5.6, 1.8, 0.64);
  } else if (state.view === 'experience') {
    center.set(0.66, 2.8, -7.3 - state.index * stationSpacing);
    size.set(2.65, 0.8, 0.17);
  } else if (state.index === 0) {
    center.set(3.23, 0.79, -4.57);
    size.set(0.52, 0.57, 0.52);
  } else if (state.index >= 5) {
    center.set(-3.565, 1.08, -7.41);
    size.set(0.741, 0.48, 0.22);
  } else return false;
  return ray.intersectsBox(targetBox.setFromCenterAndSize(center, size));
}

// The installations are added only when entering an app. The gallery's
// openings and the previous paper and classic versions keep their clear views.
export function install(key, scene) {
  if (key === 'education') {
    const { object, setSchool } = campusSign();
    object.position.set(-1.6, 0, -14.5);
    object.rotation.y = 0.115;
    scene.add(object);
    return (state) => {
      object.visible = !!state;
      if (state) setSchool(state.index);
    };
  }
  if (key === 'experience') {
    const signs = journey.Experience.map(({ title }, i) => {
      const sign = companySign(title, i);
      sign.position.set(0.66, 2.8, -7.3 - i * stationSpacing);
      scene.add(sign);
      return sign;
    });
    return (state) => {
      signs.forEach(
        (sign, i) => (sign.visible = !!state && i <= Math.max(Math.floor(state.travel + 0.3), state.index)),
      );
    };
  }
  return workbench(scene);
}

// Compose the physical subject alongside the text in landscape, above
// it in portrait. The real camera travels between stops, without scroll.
export function appCamera(state, eye, origin, near, look, wide, inspect) {
  const { aspect } = eye;
  const vertical = aspect < 1.08;
  const clear = wide;
  const spread = lerp(vertical ? 0 : 0.222, 0, clear);
  const t = state.travel;
  let x, y, z, pitch, yaw, ratio;
  if (state.view === 'education') {
    const angle = [-0.34, 0.28, -0.15];
    const a = lerp(angle[Math.floor(t)], angle[Math.ceil(t)], t % 1);
    const r = 9.6 + 0.62 * Math.sin(t * 1.7);
    x = -1.6 + Math.sin(a) * r;
    z = -14.5 + Math.cos(a) * r;
    y = 1.8 + Math.sin(t * 2.2) * 0.52;
    ratio = Math.max(0.84, (vertical ? 0.79 : 1.42) / aspect);
    yaw = a + Math.atan(spread * ratio * aspect);
    pitch = Math.atan((0.94 - y) / r) - (vertical ? (1 - clear) * Math.atan(0.21 * ratio) : 0);
  } else if (state.view === 'experience') {
    z = -2.3 - stationSpacing * t;
    y = 1.58;
    x = -0.83 + 0.14 * Math.sin(t * 2);
    ratio = Math.max(0.89, (vertical ? 0.89 : 1.38) / aspect);
    yaw = Math.atan((x - 0.66) / 5) + Math.atan(spread * ratio * aspect);
    pitch = vertical ? lerp(-0.09, 0.085, clear) : 0.04;
  } else {
    // A slow track from the reading corner to the workbench.
    const pos = t / Math.max(1, state.count - 1);
    const bench = smoothstep(t, 1, 5);
    const a = -0.125 + 0.315 * Math.sin((t - 10) * 0.37);
    const r = (vertical ? 2.24 : 2.02) + 0.385 * Math.cos((t - 9) * 0.51);
    x = 1.34 - 5.5 * pos;
    y = 1.26 + Math.sin(pos * Math.PI) * 0.29;
    z = -1.65 - 1.32 * pos;
    yaw = (vertical ? -0.395 : -0.145) + 0.44 * pos;
    pitch = vertical ? -0.425 : -0.126;
    ratio = Math.max(0.84, (vertical ? 0.84 : 1.46) / aspect);
    x = lerp(x, -3.565 + Math.sin(a) * r, bench);
    z = lerp(z, -7.41 + Math.cos(a) * r, bench);
    yaw = lerp(yaw, a + Math.atan(spread * ratio * aspect), bench);
    pitch = lerp(pitch, Math.atan((1.08 - y) / r) - (vertical ? 0.3 : 0.099) * (1 - clear), bench);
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
