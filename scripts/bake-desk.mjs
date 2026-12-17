// With npm run dev running, use node scripts/bake-desk.mjs after moving a prop.
// RGB stores linear sky visibility, with the back left of the desk at (0,0)
// in image space. No lights, surface colours or camera effects are baked.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 720, height: 550 } });
  // Capture the same transforms used in the room without shipping a bake API.
  await page.route('**/rooms/studio/studio.js*', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      'const light = buildRoom',
      'window.bake = { T, stage, objects, notebook, renderer }; const light = buildRoom',
    );
    await route.fulfill({ response, body });
  });
  await page.goto('http://127.0.0.1:4321/');
  await page.waitForFunction(() => window.bake, undefined, { timeout: 10000 });
  const data = await page.evaluate(() => {
    const { T, stage, objects, notebook, renderer } = window.bake;
    if (!renderer.extensions.has('EXT_color_buffer_float')) throw new Error('Float rendering unavailable');
    stage.updateMatrixWorld(true);
    notebook.visible = false;
    const positions = [], indices = [];
    for (const object of objects) {
      object.traverseVisible((mesh) => {
        if (!mesh.isMesh || mesh.material.transparent) return; // Skip contact cards and steam.
        if (mesh.isInstancedMesh) throw new Error('Expand instances before baking ' + mesh.name);
        const { attributes, index } = mesh.geometry;
        const offset = positions.length / 3;
        const xyz = attributes.position.clone().applyMatrix4(mesh.matrixWorld);
        for (const x of xyz.array) positions.push(x);
        for (let i = 0; i < (index || xyz).count; i++) indices.push(offset + (index ? index.getX(i) : i));
      });
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);

    const width = 2470, height = 1310; // 2 texels per mm
    const target = new T.WebGLRenderTarget(width, height, { type: T.HalfFloatType });
    const ray = new T.Vector2(), jitter = new T.Vector2(), depth = { value: 0 };
    // Shear the scene parallel to each sky direction, then project onto y=0.
    // Equal depths within a draw count overlapping blockers just once.
    const material = new T.ShaderMaterial({
      uniforms: { ray: { value: ray }, jitter: { value: jitter }, depth },
      side: T.DoubleSide,
      depthFunc: T.LessDepth,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      vertexShader: `
        uniform vec2 ray, jitter;
        uniform float depth;
        varying float elevation;
        void main(){
          elevation = position.y;
          vec2 p = position.xz - ray * elevation + jitter;
          vec2 uv = (p + vec2(.7225,.307)) / vec2(1.235,.655);
          gl_Position = vec4(2.*uv-1., depth, 1.);
        }`,
      fragmentShader: `
        varying float elevation;
        void main(){
          if(elevation < 0.) discard;
          gl_FragColor = vec4(1.);
        }`,
    });
    const scene = new T.Scene(), camera = new T.Camera();
    const props = new T.Mesh(geometry, material);
    props.frustumCulled = false;
    scene.add(props);
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);

    // Project a Fibonacci disk to a cosine-weighted hemisphere. Jitter the
    // receiver within a texel to integrate contact edges. Half precision counts
    // integers exactly through 2048, so read back before exceeding that.
    const batch = 2048, samples = batch * 8;
    const pixels = new Uint16Array(width * height * 4);
    const blocked = new Uint16Array(width * height);
    for (let i = 0; i < samples; i++) {
      if (!(i % batch)) renderer.clear();
      const r2 = (i + 0.5) / samples;
      const angle = i * Math.PI * (3 - Math.sqrt(5));
      ray.set(Math.cos(angle), Math.sin(angle)).multiplyScalar(Math.sqrt(r2 / (1 - r2)));
      jitter.set((i * Math.sqrt(2)) % 1 - 0.5, (i * Math.sqrt(3)) % 1 - 0.5).multiplyScalar(0.0005);
      depth.value = 1 - (2 * (i % batch) + 1) / batch;
      renderer.render(scene, camera);
      if ((i + 1) % batch === 0) {
        renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
        for (let j = 0; j < blocked.length; j++) blocked[j] += T.DataUtils.fromHalfFloat(pixels[4 * j]);
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(width, height);
    for (let i = 0; i < blocked.length; i++) {
      const v = 255 * (1 - blocked[i] / samples);
      image.data[4 * i] = image.data[4 * i + 1] = image.data[4 * i + 2] = v;
      image.data[4 * i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.99);
  });
  const webp = Buffer.from(data.split(',')[1], 'base64');
  if (!data.startsWith('data:image/webp;') || webp.length < 5000) throw new Error('Invalid occlusion map');
  await writeFile(new URL('../public/rooms/studio/desk-occlusion.webp', import.meta.url), webp);
  console.log('Wrote desk-occlusion.webp (%d bytes)', webp.length);
} finally {
  await browser.close();
}
