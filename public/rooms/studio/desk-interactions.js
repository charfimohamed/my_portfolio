import * as T from '/vendor/three180/three.module.min.js';

const labels = {
  Backquote: '~`',
  Minus: '_-',
  Equal: '+=',
  BracketLeft: '{[',
  BracketRight: '}]',
  Backslash: '|\\',
  Semicolon: ':;',
  Quote: '"\'',
  Comma: '<,',
  Period: '>.',
  Slash: '?/',
  Space: 'space',
  Enter: 'return',
  Backspace: 'delete',
  CapsLock: 'caps lock',
  Escape: 'esc',
  Tab: 'tab',
  ShiftLeft: 'shift',
  ShiftRight: 'shiftR',
  MetaLeft: 'command',
  MetaRight: 'commandR',
  ControlLeft: 'control',
  AltLeft: 'option',
  AltRight: 'optionR',
};
function label(code = '') {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Arrow')) return code.slice(5);
  if (code.startsWith('Digit')) return ')!@#$%^&*('[Number(code[5])] + code[5];
  return labels[code] ?? code;
}
const { damp, clamp } = T.MathUtils;
const cue = (detail) => window.dispatchEvent(new CustomEvent('desk-cue', { detail }));

// All hit volumes are in the corresponding object's own units. The caps are
// batched geometry, so intersect the deck once, then look up the key under it.
export function deskInteractions(camera, inputs, study) {
  const { keys, pointer } = inputs.controls;
  const saucer = study.getObjectByName('Coffee');
  const { cup, impact, origin } = saucer.controls;
  const mouse = pointer.body;
  const rest = mouse.position.clone();
  const travel = new T.Vector2(),
    target = new T.Vector2();
  const raycaster = new T.Raycaster(),
    localRay = new T.Ray();
  const ndc = new T.Vector2(),
    hit = new T.Vector3(),
    inverse = new T.Matrix4();
  const deck = new T.Plane(new T.Vector3(0, 1, 0.053), -7.405).normalize();
  const mouseBox = new T.Box3(new T.Vector3(-28, 0, -55), new T.Vector3(28, 20, 55));
  const cupBox = new T.Box3(new T.Vector3(-0.038, 0.002, -0.038), new T.Vector3(0.052, 0.061, 0.038));
  const plate = new T.Plane(new T.Vector3(0, 1, 0), -0.009);
  const down = new Map();
  const room = document.getElementById('home');
  let held = null,
    lastCup = -10,
    mouseDown = false,
    mousePress = 0;
  let hovered = null,
    inactive = false;
  const enabled = () =>
    document.body.dataset.view === 'home' &&
    !document.body.dataset.mode &&
    document.body.classList.contains('webgl') &&
    !document.body.classList.contains('booting') &&
    !inactive;
  function cast(part) {
    return localRay.copy(raycaster.ray).applyMatrix4(inverse.copy(part.matrixWorld).invert());
  }
  function pick(e) {
    if (!enabled() || e.target.closest?.('a,button:not(#screen-start),input,textarea,select,[contenteditable]'))
      return null;
    ndc.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    raycaster.setFromCamera(ndc, camera);
    if (cast(keys.body).intersectPlane(deck, hit)) {
      // Allow a fingertip to overlap the thin front lip of the keyboard.
      // The projected space bar can be less than five pixels high on phones.
      const touch = e.pointerType === 'touch';
      if (Math.abs(hit.x) <= (touch ? 144 : 139) && Math.abs(hit.z) <= (touch ? 73 : 57)) {
        const x = clamp(hit.x, -136, 136),
          z = clamp(hit.z, -54, 54);
        for (const [name, k] of keys.keysByLabel) {
          if (Math.abs(x - k.x) <= k.w * 0.5 + 1.1 && Math.abs(z - k.z) <= k.d * 0.5 + 1.1) return name;
        }
      }
    }
    if (cast(mouse).intersectBox(mouseBox, hit)) return 'mouse';
    if (
      cast(cup).intersectBox(cupBox, hit) ||
      (cast(saucer).intersectPlane(plate, hit) && hit.lengthSq() < 0.0043)
    )
      return 'coffee';
    return null;
  }
  const now = () => performance.now() * 0.001;
  function press(name) {
    const cap = keys.keysByLabel.get(name);
    if (!cap || down.get(cap)?.end === Infinity) return;
    down.set(cap, { start: now(), end: Infinity, value: down.get(cap)?.value ?? 0 });
    cue('key');
  }
  function lift(name) {
    const state = down.get(keys.keysByLabel.get(name));
    if (state && state.end === Infinity) state.end = Math.max(now(), state.start + 0.103);
  }
  function release() {
    mouseDown = false;
    if (held) lift(held);
    held = null;
  }
  function resetHover() {
    target.set(0, 0);
    hovered = null;
    room.style.removeProperty('cursor');
  }
  function reset() {
    release();
    resetHover();
    for (const cap of down.keys()) keys.moveCap(cap, 0);
    down.clear();
  }
  window.addEventListener('blur', reset);
  document.addEventListener('pointerleave', resetHover);
  window.addEventListener(
    'keydown',
    (e) => {
      if (!enabled() || e.repeat || e.target.closest?.('input,textarea,[contenteditable]')) return;
      press(label(e.code));
    },
    true,
  );
  window.addEventListener('keyup', (e) => lift(label(e.code)));
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !enabled()) return;
    const item = pick(e);
    if (item !== hovered) {
      room.style.cursor = item ? 'pointer' : '';
      hovered = item;
    }
    // Short physical travel, independent of camera parallax. The right
    // limit preserves a gap between the mouse and saucer.
    target.set(
      clamp((e.clientX / innerWidth - 0.66) * 0.033, -0.021, 0.009),
      clamp((e.clientY / innerHeight - 0.75) * 0.027, -0.018, 0.009),
    );
  });
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !e.isPrimary || !enabled()) return;
      mouseDown = true;
      const item = pick(e);
      if (!item) return;
      if (item === 'coffee') {
        origin.value.set(hit.x / 0.0326, -hit.z / 0.0326).clampLength(0, 0.52);
        lastCup = now();
        cue('coffee');
      } else if (item === 'mouse') cue('mouse');
      else {
        held = item;
        press(item);
      }
    },
    true,
  );
  window.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    release();
  });
  window.addEventListener('pointercancel', release);
  window.addEventListener(
    'click',
    (e) => {
      // On portrait displays the right edge of the rectangular Start target
      // may extend over the cup. A tap there still belongs to the cup.
      if (!e.detail || e.button !== 0 || !enabled()) return;
      const name = pick(e);
      if (!name) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (name === 'return' || name === 'touch' || name === 'space' || (name === 'mouse' && e.detail >= 2))
        document.getElementById('screen-start')?.click();
    },
    true,
  );

  function update(dt, motion) {
    inactive = !motion;
    if (!motion) {
      reset();
      travel.set(0, 0);
      mousePress = 0;
      lastCup = -10;
    }
    if (document.body.dataset.view !== 'home' && hovered) resetHover();
    const t = now();
    travel.x = damp(travel.x, target.x, 9, dt);
    travel.y = damp(travel.y, target.y, 9, dt);
    mouse.position.copy(rest);
    mouse.position.x += travel.x;
    mouse.position.z += travel.y;
    mouse.rotation.y = -0.12 - travel.x * 2.27;
    mousePress = damp(mousePress, mouseDown ? 1 : 0, mouseDown ? 50 : 22, dt);
    pointer.surface.position.y = -0.76 * mousePress;
    pointer.surface.rotation.x = -0.013 * mousePress;

    for (const [cap, state] of down) {
      // Cap travel is 1.21 mm. Use a slightly slower release so a short tap
      // is visible even at a low frame rate.
      const amount = t < state.end ? 1 - Math.exp(-65 * (t - state.start)) : Math.exp(-23 * (t - state.end));
      if (amount < 0.002 && t >= state.end) {
        keys.moveCap(cap, 0);
        down.delete(cap);
      } else if (Math.abs(amount - state.value) > 0.002) {
        keys.moveCap(cap, amount);
        state.value = amount;
      }
    }
    const elapsed = (impact.value = Math.min(10, t - lastCup));
    const oscillation = Math.sin(27 * elapsed) * Math.exp(-7.85 * elapsed);
    cup.position.y = 0.0046 + 0.00075 * Math.abs(oscillation);
    cup.rotation.z = 0.026 * oscillation;
  }
  return { travel, update, reset };
}
