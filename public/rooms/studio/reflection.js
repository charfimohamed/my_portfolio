import * as T from '/vendor/three180/three.module.min.js';

// A second, reflected eye just below the desk captures the actual solid
// objects. Only the top uses this map. Mip levels approximate the spread
// from the satin finish, so the reflection can run at a lower frequency.
export function deskReflection(renderer, stage, objects, display, paper) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const matrix = new T.Matrix4(),
    invert = new T.Matrix4().makeScale(1, -1, 1);
  const eye = new T.PerspectiveCamera();
  eye.matrixAutoUpdate = false;
  const uniforms = { mirrorView: { value: matrix }, mirrorMap: { value: target.texture } };
  const field = new Set(objects);
  const excluded = stage.children.filter((o) => !o.isLight && !field.has(o));
  // The physical LCD lives in the DOM. Reflect a small linear-light copy of
  // its current paper, including changes to the wallpaper in Settings.
  const tile = document.createElement('canvas');
  tile.width = 384;
  tile.height = 216;
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  const lit = new T.MeshBasicMaterial({ map });
  const previous = new T.Vector3();
  let appearance,
    updated = -Infinity;
  function render(camera, time, light, force, level) {
    const wallpaper = paper?.parentElement.dataset.wallpaper + ':' + document.body.classList.contains('dusk');
    const change = appearance !== wallpaper;
    const elapsed = time - updated;
    if (!change && !force) {
      // The mirror matrix remains valid between samples. Keep this pass
      // off the critical path when the camera accelerates into the monitor.
      if (elapsed < [0.032, 0.064, 0.098, 0.16][level]) return;
      if (elapsed < 0.18 && previous.distanceToSquared(camera.position) < 0.000035) return;
    }
    if (change && paper) {
      tile.getContext('2d').drawImage(paper, 0, 0, 384, 216);
      map.needsUpdate = true;
      appearance = wallpaper;
    }
    previous.copy(camera.position);
    updated = time;
    const height = Math.min(384, Math.ceil(renderer.domElement.height * 0.38));
    target.setSize(Math.min(832, Math.round(height * camera.aspect)), height);
    camera.updateMatrixWorld();
    // Two flips preserve the winding order. Reverse the vertical lens
    // shift as the lens is off-axis for the asymmetric composition.
    eye.matrix.copy(invert).multiply(camera.matrixWorld).multiply(invert);
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrix.elements[9] *= -1;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    eye.updateMatrixWorld(true);
    matrix.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    const screen = display.material;
    const state = excluded.map((o) => o.visible);
    const shadows = renderer.shadowMap;
    const needShadow = shadows.needsUpdate;
    try {
      shadows.needsUpdate = false;
      for (const mesh of excluded) mesh.visible = false;
      if (paper) {
        lit.color.setScalar(0.7 + 1.5 * light);
        display.material = lit;
      }
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(stage, eye);
    } finally {
      renderer.setRenderTarget(null);
      shadows.needsUpdate = needShadow;
      display.material = screen;
      excluded.forEach((o, i) => (o.visible = state[i]));
    }
  }
  function release() {
    updated = -Infinity;
    target.dispose();
  }
  return { uniforms, render, release };
}
