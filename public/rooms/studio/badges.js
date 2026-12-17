import * as T from '/vendor/three180/three.module.min.js';
import { journey } from '/four/content.js';
import { roles } from './career.js';
import { printBadge } from './badge-print.js';

const { PI, sin, cos } = Math;
const { damp, smoothstep } = T.MathUtils;

// A window and a tree cast soft shadows across the plaster. Bake the
// complicated part once and move only the shadow of the badge in WebGL.
function shade() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d');
  let seed = 829;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  c.save();
  c.translate(830, -30);
  c.rotate(0.5);
  c.fillStyle = '#0006';
  for (const x of [-620, -220, 205, 250, 700]) c.fillRect(x, -500, x === 250 ? 850 : 28, 2000);
  c.fillRect(-1100, 285, 1800, 27);
  c.restore();
  function branch(x, y, a, size) {
    const u = x + Math.cos(a) * size,
      v = y + Math.sin(a) * size;
    c.lineWidth = size * 0.058;
    c.strokeStyle = '#0009';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
    if (size > 48) {
      branch(u, v, a - random() * 0.8, size * 0.73);
      branch(u, v, a + random() * 0.8, size * 0.76);
    } else {
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.ellipse(
          u + random() * 90 - 45,
          v + random() * 70 - 35,
          10 + random() * 15,
          7,
          a + random(),
          0,
          2 * PI,
        );
        c.fill();
      }
    }
  }
  branch(1260, 980, -2.18, 254);
  branch(1150, -42, 2.64, 165);
  const map = new T.CanvasTexture(canvas);
  map.minFilter = T.LinearMipmapLinearFilter;
  return map;
}

function plaster() {
  const uniforms = {
    shade: { value: shade() },
    bounds: { value: new T.Vector4() },
    angle: { value: 0 },
    tint: { value: new T.Color() },
    dark: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D shade;
      uniform vec4 bounds;
      uniform float angle, dark;
      uniform vec3 tint;
      void main(){
        vec2 p=(v-bounds.xy)*bounds.zw-vec2(.39,-.54);
        p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
        float d=length(max(abs(p)-vec2(.94,1.43),0.));
        float ribbon=exp(-max(0.,abs(p.x)-.14)*4.)*smoothstep(1.,1.7,p.y);
        float shadow=max(ribbon,1.-smoothstep(.0,.68,d));
        float tree=textureLod(shade,v,5.).a;
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        float light=1.-smoothstep(.26,1.1,length((v-vec2(.63,.6))*vec2(1.1,.73)));
        vec3 wall=mix(vec3(.78,.75,.71),vec3(1.,.976,.925),light);
        wall-=vec3(.235,.229,.204)*tree;
        wall=mix(wall,vec3(.105,.105,.12)+.16*wall+.075*tint-.13*tree,dark);
        wall-=.19*shadow;
        gl_FragColor=vec4(wall+.025*noise,1.);
      }`,
  });
  const wall = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  wall.frustumCulled = false;
  wall.renderOrder = -10;
  return wall;
}

const vertex = `
  varying vec3 n,p;
  void main(){
    vec4 view=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    p=view.xyz;
    gl_Position=projectionMatrix*view;
  }`;

// Chrome takes its colour from alternating strips of sky and room.
const steel = `
  varying vec3 n,p;
  void main(){
    vec3 r=reflect(normalize(p),normalize(n));
    float h=r.y+.18*r.x;
    vec3 c=mix(vec3(.25,.22,.20),vec3(.75,.81,.86),smoothstep(-.1,.1,h));
    c+=vec3(.8,.78,.71)*exp(-abs(h+.4)*9.)+.33*exp(-abs(r.x+.5)*11.);
    c-=.55*exp(-abs(h-.49)*16.);
    gl_FragColor=vec4(c,1.);
  }`;

function round(w, h, r, y = 0) {
  const path = new T.Shape();
  const x = w / 2,
    b = y - h / 2,
    t = y + h / 2;
  path.moveTo(-x + r, b);
  path.lineTo(x - r, b);
  path.quadraticCurveTo(x, b, x, b + r);
  path.lineTo(x, t - r);
  path.quadraticCurveTo(x, t, x - r, t);
  path.lineTo(-x + r, t);
  path.quadraticCurveTo(-x, t, -x, t - r);
  path.lineTo(-x, b + r);
  path.quadraticCurveTo(-x, b, -x + r, b);
  return path;
}

function print(face, side) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1160;
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  const material = new T.ShaderMaterial({
    uniforms: { paper: { value: map } },
    vertexShader:
      'varying vec2 coord;' +
      vertex.replace('n=normalMatrix', 'coord=position.xy/vec2(2.,2.9)+.5; n=normalMatrix'),
    fragmentShader: `
      uniform sampler2D paper;
      varying vec3 n,p;
      varying vec2 coord;
      void main(){
        vec3 r=reflect(normalize(p),normalize(n));
        float line=r.x+.72*r.y;
        float sheen=.11*exp(-abs(line+.41)*8.)+.052*smoothstep(.25,.29,line);
        vec3 color=texture2D(paper,coord).rgb;
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        float clip=1.-.53*exp(-length((coord-vec2(.5,.974))*vec2(1.,1.5))*19.);
        color=(color*(.94+.06*coord.y)+sheen*vec3(1.,.94,.86)+grain*.026)*clip;
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const layer = new T.Mesh(face, material);
  layer.rotation.y = side ? PI : 0;
  layer.position.z = side ? -0.028 : 0.028;
  function update(i) {
    printBadge(canvas.getContext('2d'), i, journey.Experience[i], side);
    map.needsUpdate = true;
  }
  return { layer, update };
}

export function createBadges() {
  const object = new T.Group(),
    pivot = new T.Group(),
    pass = new T.Group();
  const wall = plaster();
  const { bounds, angle, tint, dark } = wall.material.uniforms;
  object.add(wall, pivot);
  pivot.add(pass);
  pass.position.y = -1.93;
  const metal = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: steel });
  const base = round(2, 2.9, 0.112);
  base.holes.push(round(0.375, 0.095, 0.042, 1.26));
  const edge = new T.ExtrudeGeometry(base, {
    depth: 0.032,
    bevelSize: 0.011,
    bevelThickness: 0.011,
    bevelSegments: 3,
  });
  edge.translate(0, 0, -0.016);
  pass.add(new T.Mesh(edge, metal));
  const face = new T.ShapeGeometry(base);
  const sides = [print(face, false), print(face, true)];
  for (const side of sides) pass.add(side.layer);
  function fitting(parent, geometry, x, y, z, finish = metal) {
    const mesh = new T.Mesh(geometry, finish);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  // The flat clasp straddles the punched slot, rotating on a swivel pin.
  for (const sign of [-1, 1]) {
    const jaw = new T.ExtrudeGeometry(round(0.274, 0.519, 0.058), {
      depth: 0.016,
      bevelThickness: 0.009,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    fitting(pass, jaw, 0, 1.493, sign * 0.067 - 0.008);
    fitting(pass, new T.SphereGeometry(0.052, 24, 12), 0, 1.562, sign * 0.085).scale.z = 0.4;
    for (let n = 0; n < 4; n++)
      fitting(pass, new T.BoxGeometry(0.19, 0.013, 0.017), 0, 1.29 + 0.039 * n, sign * 0.086);
  }
  fitting(pass, new T.CylinderGeometry(0.051, 0.051, 0.304, 32), 0, 1.67, 0).rotation.z = PI / 2;
  fitting(pass, new T.CylinderGeometry(0.099, 0.065, 0.19, 32), 0, 1.807, 0);
  fitting(pivot, new T.TorusGeometry(0.16, 0.036, 16, 56), 0, 0.1, 0);
  const cloth = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { tint },
    vertexShader: 'varying vec2 st;' + vertex.replace('n=normalMatrix', 'st=uv;n=normalMatrix'),
    fragmentShader: `
      varying vec2 st;
      varying vec3 n,p;
      uniform vec3 tint;
      void main(){
        float x=abs(st.x-.5);
        float edge=smoothstep(.41,.49,x);
        float stitch=smoothstep(.35,.39,x)*(1.-edge)*smoothstep(-.1,.3,sin(st.y*420.));
        float weave=.04*sin(st.y*1030.+st.x*36.)*clamp(1.-fwidth(st.y)*80.,0.,1.);
        float light=dot(normalize(n),vec3(-.62,.5,.57));
        vec3 base=pow(tint,vec3(.4545));
        gl_FragColor=vec4(base*(.76+light*.33)+weave+stitch*.12+edge*.17+.07*light,1.);
      }`,
  });
  for (const side of [-1, 1]) {
    const strap = new T.PlaneGeometry(0.4, 4, 8, 32);
    const v = strap.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const h = v.getY(i) + 2,
        x = v.getX(i);
      v.setXYZ(
        i,
        x * (0.61 + 0.39 * smoothstep(h, 0, 0.5)) + h * side * 0.22,
        h,
        side * (0.052 + 0.17 * sin(h * 2.4) + x * (0.34 - 0.5 * h)) - x * x * 0.82,
      );
    }
    strap.computeVertexNormals();
    fitting(pivot, strap, 0, 0.21, 0, cloth);
  }
  const position = new T.Vector3();
  let current,
    previousTime,
    target,
    turn = 0,
    impulse = 0,
    flip = 0;
  function select(i) {
    current = i;
    sides.forEach((side) => side.update(i));
    tint.value.set(roles[i].ink);
  }
  function update(time, state, camera, look) {
    const { index, reverse, drag } = state;
    const dt = Math.max(0, Math.min(0.08, time - previousTime || 0));
    previousTime = time;
    if (target !== index) {
      impulse = target == null ? 0 : Math.sign(index - target);
      target = index;
      turn = impulse;
    }
    // Swap the artwork edge-on so the type never crossfades or mirrors.
    if (!time || current == null) {
      turn = impulse = 0;
      flip = Number(reverse);
      if (current !== index) select(index);
    }
    const old = turn;
    turn = Math.sign(turn) * Math.max(0, Math.abs(turn) - dt / 0.67);
    if (current !== index && Math.abs(turn) <= 0.5) select(index);
    if (Math.abs(old) > 0.5 && Math.abs(turn) <= 0.5) flip = 0;
    if (state.dragging && time) flip = Number(reverse) + drag / PI;
    else if (!turn) {
      const end = Number(reverse) + Math.round((flip - Number(reverse)) / 2) * 2;
      flip = damp(flip, end, 10, dt);
    }
    impulse = damp(impulse, 0, 4.5, dt);
    const swivel = Math.sign(turn) * (smoothstep(Math.abs(turn), 0, 1) - (Math.abs(turn) > 0.5 ? 1 : 0));
    const h = 16 * Math.tan((camera.fov * PI) / 360),
      w = h * camera.aspect;
    const sway = 0.077 + 0.024 * sin(time * 1.9) + impulse * 0.24 + drag * 0.105;
    const depth = time ? 0.162 * look.x + 0.075 * sin(time * 1.6) : 0;
    pass.rotation.y = (swivel + flip) * PI + depth - 0.145;
    pivot.rotation.z = sway;
    pivot.rotation.x = (time ? look.y * 0.13 : 0) + 0.04 * cos(time * 1.6);
    angle.value = sway;
    const position = new T.Vector3(0, 0, 0);
    pass.localToWorld(position).project(camera);
    bounds.value.set((position.x + 1) * 0.5, (position.y + 1) * 0.5, w, h);
    dark.value = document.body.classList.contains('dusk') ? 1 : 0;
  }
  return { object, update };
}
