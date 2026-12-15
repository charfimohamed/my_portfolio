import * as T from '/vendor/three180/three.module.min.js';
import { makeLamp } from '/four/house/lamp.js';

function glowFactory() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, opacity] of [
    [0, 1],
    [0.24, 0.81],
    [0.44, 0.4],
    [0.7, 0.083],
    [1, 0],
  ]) {
    falloff.addColorStop(r, 'rgba(255,255,255,' + opacity + ')');
  }
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(canvas);
  return (parent, x, y, z, size, color, opacity) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(size, size, 1);
    parent.add(sprite);
    return sprite;
  };
}

// The studio uses its own baked lighting. Add a local source to this instance
// so the tabletop, books and brass catch the lamp without a separate pass.
function lightStudio(material, lamp) {
  const power = { value: 1 };
  material.uniforms.readingPower = power;
  material.uniforms.readingBase = { value: lamp.position };
  material.fragmentShader =
    'uniform float readingPower; uniform vec3 readingBase;\n' +
    material.fragmentShader.replace(
      /gl_FragColor\s*=/,
      `
      vec3 baseOffset = p - readingBase;
      vec3 bulb = vec3(0.,.219,0.) - baseOffset;
      float d2 = dot(bulb,bulb);
      vec3 L = bulb * inversesqrt(max(.0001,d2));
      float pool = readingPower * (1.-smoothstep(.0,1.2,d2)) / (.054+d2);
      float highlight = pow(max(0.,dot(r,L)),13.);
      col += vec3(1.,.49,.13) * pool *
             (.022 + .056*max(0.,dot(normal,L)) + .034*highlight);
      float rim = length(baseOffset.xz);
      float foot = (1.-smoothstep(.098,.125,rim)) * (1.-smoothstep(.01,.06,abs(baseOffset.y)));
      col *= 1.-.87*foot;
      gl_FragColor =`,
    );
  material.needsUpdate = true;
  return power;
}

export function addReadingLamp(object) {
  const lamp = new T.Group();
  lamp.name = 'Reading lamp';
  lamp.position.set(3.23, 0.534, -4.57);
  lamp.scale.setScalar(0.6);
  object.add(lamp);
  const setLamp = makeLamp(lamp, glowFactory());

  // Keep Aura's profile and fluted-glass shader. The fine subdivisions of
  // the original macro shot aren't needed at the reading table.
  let diffuser;
  lamp.traverse((part) => {
    const geometry = part.geometry;
    if (geometry?.type !== 'LatheGeometry') return;
    const { points, segments } = geometry.parameters;
    if (part.material.isMeshBasicMaterial && part.material.side === T.DoubleSide) diffuser = part.material;
    const glass = segments > 192;
    const profile = glass ? points.filter((_, i) => i < 7 || (i - 7) % 3 === 0) : points;
    // Three samples per flute retain the small shift in the surface
    // normal when the visitor leans over the lamp to switch it on.
    const sides = glass ? 234 : 64;
    part.geometry = new T.LatheGeometry(profile, sides);
    if (glass) {
      const pos = part.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const phase = (Math.floor(i / profile.length) * Math.PI * 2) / 3;
        const edge = T.MathUtils.clamp(Math.min((0.755 - y) * 9, (y - 0.37) * 80), 0, 1);
        const radius = 1 + 0.0027 * Math.sin(phase) * edge;
        pos.setXYZ(i, pos.getX(i) * radius, y, pos.getZ(i) * radius);
      }
      part.geometry.computeVertexNormals();
    }
    geometry.dispose();
  });

  const interior = object.children.find((child) => child.material?.defines?.INTERIOR);
  const power = lightStudio(interior.material, lamp);
  function setPower(on) {
    power.value = on ? 1 : 0;
    diffuser?.color.setHex(on ? 0xffefbd : 0x686053);
    setLamp(power.value, 0, 0); // Hide the freestanding lamp's slate backdrop.
  }
  setPower(true);
  return setPower;
}
