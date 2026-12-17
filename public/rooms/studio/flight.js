import * as T from '/vendor/three180/three.module.min.js';

const V = T.Vector3;
const { sin, cos, PI } = Math;
const { lerp, smoothstep, degToRad } = T.MathUtils;
const R = 30;
function location(lat, lon) {
  const phi = degToRad(lat),
    theta = degToRad(lon);
  return new V(cos(phi) * sin(theta), sin(phi), cos(phi) * cos(theta));
}

// NASA Earth Observatory, Blue Marble Next Generation, June 2004.
// One atlas: upper 40% covers 80°W–100°E, 18°N–90°N. Lower 60% is
// a high-resolution inset of 12°W–28°E, 39°N–63°N for the campus fly-ins.
const atlas = new T.TextureLoader().load('/rooms/studio/flight.webp');
atlas.anisotropy = 4;

// Intersect a true sphere in the fragment shader. This keeps the horizon
// smooth at every altitude and gives us the air column outside the limb.
function planet() {
  const bytes = new Uint8Array(256 * 256);
  let seed = 0x82a65;
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const field = new T.DataTexture(bytes, 256, 256, T.RedFormat);
  field.wrapS = field.wrapT = T.RepeatWrapping;
  field.magFilter = field.minFilter = T.LinearFilter;
  field.needsUpdate = true;
  const material = new T.ShaderMaterial({
    uniforms: { field: { value: field }, atlas: { value: atlas }, radius: { value: R } },
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      uniform sampler2D atlas, field;
      uniform float radius;
      float hash(vec2 p) {
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 eye=cameraPosition/radius;
        float b=dot(eye,ray);
        float h=b*b-dot(eye,eye)+1.;
        vec3 sky=vec3(.014,.027,.069);
        vec2 stars=ray.xy*1420.;
        sky+=.35*step(.9992,hash(floor(stars)))*(1.-smoothstep(.0,.45,length(fract(stars)-.5)));
        sky+=vec3(.08,.21,.42)*exp(min(h,0.)*18.);
        sky+=vec3(.12,.39,.58)*exp(min(h,0.)*82.);
        sky+=vec3(.55,.48,.33)*exp(min(h,0.)*270.);
        vec3 col=sky;
        if(h>0. && b<0.){
          vec3 normal=normalize(eye+ray*(-b-sqrt(h)));
          vec2 ll=degrees(vec2(atan(normal.x,normal.z),asin(normal.y)));
          vec2 wide=(ll-vec2(-80.,18.))/vec2(180.,72.);
          vec2 inset=(ll-vec2(-12.,39.))/vec2(40.,24.);
          vec2 blend=smoothstep(vec2(0.),vec2(.11),min(inset,1.-inset));
          vec3 earth=mix(texture2D(atlas,vec2(wide.x,.6+.4*wide.y)).rgb,
                         texture2D(atlas,vec2(inset.x,.6*inset.y)).rgb,blend.x*blend.y);
          // Keep the North Sea bright, with a low sun lifting the Alpine ridge.
          float water=smoothstep(.005,.09,earth.b-earth.r);
          earth=mix(earth*vec3(1.15,1.12,.99),earth*.84+vec3(.01,.14,.24),water);
          float sun=dot(normal,normalize(vec3(-.55,.82,-.12)));
          earth*=.77+sun*.68;
          // A thin cloud shell, separated from the surface so it moves
          // independently over the ground during takeoff and descent.
          vec3 air=eye+ray*(-b-sqrt(h+.0035));
          vec2 p=air.xy*vec2(.14,.21);
          p.y+=.011*sin(air.x*7.);
          float cloud=.44*texture2D(field,p).r+.26*texture2D(field,p*2.4).r
                     +.15*texture2D(field,p*6.1).r+.10*texture2D(field,p*15.8).r
                     +.05*texture2D(field,p*48.).r;
          float edge=smoothstep(.09,.21,length(air.xy-vec2(.10,.78)));
          earth=mix(earth,vec3(1.,.995,.98),smoothstep(.56,.84,cloud)*(.13+.66*edge));
          float haze=max(0.,1.-sqrt(h));
          col=mix(earth,vec3(.20,.46,.72),pow(haze,1.9)*.92);
          col+=vec3(.19,.32,.29)*pow(haze,6.);
          col+=vec3(.46,.26,.13)*pow(haze,18.);
          col=mix(sky,col,smoothstep(0.,.001,h));
        }
        gl_FragColor=vec4(col+(hash(gl_FragCoord.xy)-.5)*.009,1.);
      }`,
  });
  const sphere = new T.Mesh(new T.SphereGeometry(R * 2, 48, 32), material);
  sphere.renderOrder = -10;
  return sphere;
}

function aircraft() {
  const group = new T.Group();
  const enamel = new T.MeshPhongMaterial({ color: 0xfdfefe, shininess: 26, specular: 0x66778e });
  const crimson = new T.MeshPhongMaterial({ color: 0xde3021 });
  const glass = new T.MeshPhongMaterial({ color: 0x0e2238 });
  function part(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function body(profile, material, x = 0, y = 0, z = 0) {
    const shape = new T.LatheGeometry(
      profile.map(([a, b]) => new T.Vector2(a, b)),
      24,
    );
    return part(shape.rotateX(PI / 2), material, x, y, z);
  }
  body(
    [
      [0, -0.54],
      [0.023, -0.515],
      [0.056, -0.31],
      [0.062, -0.23],
      [0.064, 0.32],
      [0.051, 0.421],
      [0.023, 0.482],
      [0, 0.492],
    ],
    enamel,
  );
  part(new T.SphereGeometry(1, 18, 10), glass, 0, 0.037, 0.416).scale.set(0.043, 0.014, 0.024);
  // Swept wings, engine pods, stabilizers and an upright rudder.
  function foil(points, finish) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)));
    return part(
      new T.ExtrudeGeometry(shape, {
        depth: 0.008,
        bevelThickness: 0.004,
        bevelSize: 0.003,
        bevelSegments: 1,
      }).rotateX(-PI / 2),
      finish,
    );
  }
  for (const side of [-1, 1]) {
    const wing = foil(
      [
        [0.03, 0.13],
        [0.48, -0.167],
        [0.48, -0.207],
        [0.033, -0.075],
      ],
      enamel,
    );
    wing.rotation.z = 0.075;
    wing.scale.x = side;
    const tail = foil(
      [
        [0.01, -0.322],
        [0.19, -0.445],
        [0.19, -0.478],
        [0.016, -0.438],
      ],
      enamel,
    );
    tail.scale.x = side;
    tail.position.y = 0.038;
    body(
      [
        [0.021, -0.08],
        [0.037, -0.024],
        [0.037, 0.062],
        [0.028, 0.077],
        [0, 0.077],
      ],
      enamel,
      0.193 * side,
      -0.037,
      0.039,
    );
    body(
      [
        [0.026, 0],
        [0, 0.004],
      ],
      glass,
      0.193 * side,
      -0.037,
      0.116,
    );
  }
  foil(
    [
      [0, -0.29],
      [0.164, -0.46],
      [0.164, -0.506],
      [0, -0.469],
    ],
    crimson,
  ).rotation.z = PI / 2;
  return group;
}

function placemark(name, side) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const x = side === 1 ? 68 : 572;
  ctx.fillStyle = 'white';
  ctx.font = '600 77px -apple-system, system-ui, sans-serif';
  ctx.textAlign = side === 1 ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#021122';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  for (let i = 0; i < 2; i++) ctx.fillText(name, x + side * 51, 82);
  ctx.beginPath();
  ctx.arc(x, 80, 25, 0, PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(x, 80, 14, 0, PI * 2);
  ctx.fillStyle = '#ff5534';
  ctx.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mat = new T.SpriteMaterial({ map, depthWrite: false, depthTest: false });
  const sprite = new T.Sprite(mat);
  sprite.center.set(x / 640, 0.5);
  sprite.renderOrder = 5;
  return sprite;
}

export function createFlight() {
  const object = new T.Group();
  const a = location(46.52, 6.566),
    b = location(55.786, 12.524);
  const lausanne = placemark('Lausanne', -1),
    lyngby = placemark('Lyngby', 1);
  object.add(planet(), lausanne, lyngby);
  lausanne.position.copy(a).multiplyScalar(R);
  lyngby.position.copy(b).multiplyScalar(R);
  const plane = aircraft();
  const sun = new T.DirectionalLight(0xfffbeb, 2.5);
  sun.position.set(-4, 6, 3);
  object.add(plane, sun, new T.HemisphereLight(0xf3faff, 0xffe1cb, 1.63));

  const direction = (t) => a.clone().lerp(b, t).normalize();
  const path = (t) => direction(t).multiplyScalar(R * (1.001 + 0.035 * sin(PI * t)));
  const curve = new T.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => path(i / 40)));
  const route = new T.Mesh(
    new T.TubeGeometry(curve, 96, 0.018, 6, false),
    new T.MeshBasicMaterial({ color: 0xfffbe4 }),
  );
  object.add(route);
  const marks = new T.InstancedMesh(
    new T.SphereGeometry(0.025, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    29,
  );
  let heading;
  const dots = Array.from({ length: 29 }, (_, i) => new T.Matrix4().setPosition(path((i + 1) / 30)));
  object.add(marks);

  function update(t, camera, northbound) {
    if (heading !== northbound) {
      heading = northbound;
      dots.forEach((matrix, i) => marks.setMatrixAt(northbound ? 28 - i : i, matrix));
      marks.instanceMatrix.needsUpdate = true;
    }
    const wide = smoothstep(Math.min(t, 1 - t), 0, 0.34);
    const u = smoothstep(northbound ? t : 1 - t, 0.075, 0.925);
    const aspect = camera.aspect;
    const portrait = 1 - smoothstep(aspect, 0.64, 1.26);
    const centre = direction(lerp(u, 0.5, wide * 0.87));
    const east = new V().crossVectors(new V(0, 1, 0), centre).normalize();
    const roll = lerp(0.58, 0.04, portrait) + 0.14 * (u - 0.5) - 0.29 * (1 - smoothstep(aspect, 0.34, 0.6));
    const up = new V().crossVectors(centre, east).applyAxisAngle(centre, roll);
    const tilt = wide * lerp(1.01, 0.91, portrait);
    const focus = centre.clone().multiplyScalar(R);
    const distance = R * lerp(0.046, 0.335 + portrait * 0.087, wide);
    camera.fov = 47;
    camera.position
      .copy(focus)
      .addScaledVector(centre, distance * cos(tilt))
      .addScaledVector(up, -distance * sin(tilt));
    camera.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(camera.position, focus, up));
    camera.updateProjectionMatrix();

    plane.position.copy(path(u));
    const forward = path(u + 0.001)
      .sub(path(u - 0.001))
      .normalize()
      .multiplyScalar(northbound ? 1 : -1);
    const right = new V().crossVectors(plane.position, forward).normalize();
    plane.quaternion.setFromRotationMatrix(
      new T.Matrix4().makeBasis(right, new V().crossVectors(forward, right), forward),
    );
    plane.rotateZ(0.26 * sin(2 * PI * u));
    const visibility = smoothstep(Math.min(t, 1 - t), 0.055, 0.18);
    plane.scale.setScalar(distance * 0.093 * visibility);
    plane.visible = visibility > 0;
    marks.count = Math.floor(29 * (northbound ? 1 - u : u));
    route.geometry.setDrawRange(
      northbound ? 0 : Math.round(u * 96) * 36,
      Math.round((northbound ? u : 1 - u) * 96) * 36,
    );
    // Keep labels clear of the window title and degree selector as
    // their city moves out of the frame during takeoff and landing.
    const inverse = camera.quaternion.clone().invert();
    for (const marker of [lausanne, lyngby]) {
      const eye = marker.position.clone().sub(camera.position).applyQuaternion(inverse);
      const half = -eye.z * Math.tan(degToRad(camera.fov / 2));
      const w = half * Math.min(aspect * 0.71, lerp(0.47, 0.41, portrait));
      marker.scale.set(w, w / 4, 1);
      const extent = (Math.abs(eye.x) + w * (marker === lausanne ? 0.8 : 0.59)) / (aspect * half);
      const y = eye.y / half;
      marker.material.opacity =
        visibility *
        (1 - smoothstep(extent, 0.88, 1)) *
        smoothstep(y, -0.71, -0.58) *
        (1 - smoothstep(y, 0.72, 0.84));
    }
  }
  return { object, update };
}
