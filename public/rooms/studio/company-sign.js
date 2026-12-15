import * as T from '/vendor/three180/three.module.min.js';

// One mask per sign. Separate channels let the warm station numbers and
// white lettering bloom independently without extra lights or passes.
function lettering(name, index) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(640, 180);
  ctx.textAlign = 'center';
  ctx.font = 'bold 78px Menlo, monospace';
  ctx.fillStyle = '#0f0';
  ctx.fillText(String(index + 1).padStart(2, '0'), -562, 28);
  ctx.fillRect(-490, -81, 3, 162);

  ctx.fillStyle = '#f00';
  ctx.font = '700 180px "Helvetica Neue", Arial, sans-serif';
  ctx.letterSpacing = name.length <= 5 ? '7px' : '-2px';
  const width = (s) => ctx.measureText(s).width;
  const words = name.trim().split(/\s+/);
  let lines = [name];
  if (words.length > 1 && width(name) > 1320) {
    let best = Infinity;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const longest = Math.max(...pair.map(width));
      if (longest < best) {
        best = longest;
        lines = pair;
      }
    }
  }
  const top = ctx.measureText(lines[0]).actualBoundingBoxAscent;
  const bottom = ctx.measureText(lines.at(-1)).actualBoundingBoxDescent;
  const leading = 187;
  const height = top + bottom + (lines.length - 1) * leading;
  const scale = Math.min(908 / Math.max(...lines.map(width)), (lines.length > 1 ? 240 : 151) / height);
  ctx.scale(scale, scale);
  lines.forEach((s, i) => ctx.fillText(s, 0, top - height / 2 + i * leading));
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}

// The housing, recess, fasteners and suspension share the same geometry
// across all six stations. Batch the fixed parts into one draw per sign.
function housing() {
  const positions = [],
    normals = [],
    finishes = [];
  const paint = 0,
    steel = 1,
    rubber = 2,
    glass = 3,
    brass = 4,
    diffuser = 5;
  function add(shape, finish, x, y, z) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    positions.push(...g.attributes.position.array);
    normals.push(...g.attributes.normal.array);
    finishes.push(...new Array(g.attributes.position.count).fill(finish));
  }
  function outline(w, h, r) {
    const a = w / 2 - r,
      b = h / 2 - r;
    const shape = new T.Shape();
    shape.absarc(a, b, r, 0, Math.PI / 2);
    shape.absarc(-a, b, r, Math.PI / 2, Math.PI);
    shape.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
    shape.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    return shape;
  }
  function panel(w, h, r, depth, edge, z, finish, inset = 0) {
    const shape = outline(w - edge * 2, h - edge * 2, r - edge);
    if (inset) shape.holes.push(outline(w - inset * 2, h - inset * 2, r - inset));
    const plate = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: edge,
      bevelThickness: edge,
      bevelSegments: 3,
      curveSegments: 4,
    });
    add(plate, finish, 0, 0, z);
  }
  panel(2.65, 0.8, 0.077, 0.12, 0.015, -0.079, paint);
  panel(2.644, 0.794, 0.074, 0.028, 0.007, 0.05, steel, 0.021);
  panel(2.601, 0.751, 0.053, 0.026, 0.006, 0.049, rubber, 0.017);
  panel(2.56, 0.72, 0.038, 0.012, 0.003, 0.055, glass);
  for (const side of [-1, 1]) {
    const x = 0.96 * side;
    const post = (r, h, y, finish, sides = 16) => add(new T.CylinderGeometry(r, r, h, sides), finish, x, y, 0);
    post(0.009, 4, 2.4, steel);
    post(0.073, 0.025, 0.409, paint);
    post(0.052, 0.035, 0.438, steel, 6);
    post(0.029, 0.119, 0.511, paint);
    post(0.032, 0.023, 0.56, brass);
    post(0.018, 0.06, 0.6, steel);
    for (const y of [-0.294, 0.294]) {
      const bolt = (r, z, finish, sides) =>
        add(new T.CylinderGeometry(r, r, 0.006, sides).rotateX(Math.PI / 2), finish, side * 1.214, y, z);
      bolt(0.027, 0.072, rubber, 18);
      bolt(0.02, 0.078, steel, 12);
      bolt(0.009, 0.082, rubber, 6);
    }
  }
  // Louvered end cap and a recessed strip on the underside.
  for (let j = -3; j <= 3; j++) {
    add(new T.BoxGeometry(0.133, 0.019, 0.008), rubber, 1.13, j * 0.04, 0.073);
    add(new T.BoxGeometry(0.133, 0.006, 0.013), paint, 1.13, j * 0.04 + 0.009, 0.074);
  }
  add(new T.BoxGeometry(1.78, 0.005, 0.083), rubber, 0, -0.399, 0);
  add(new T.BoxGeometry(1.7, 0.005, 0.044), diffuser, 0, -0.4, 0);

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('finish', new T.Float32BufferAttribute(finishes, 1));
  return g;
}

const vertexShader = `
  attribute float finish;
  varying float part;
  varying vec3 p, n, eye;
  void main(){
    part=finish;
    p=position;
    n=normal;
    vec4 world=modelMatrix*vec4(position,1.);
    eye=(cameraPosition-world.xyz)*mat3(modelMatrix);
    gl_Position=projectionMatrix*viewMatrix*world;
  }`;

// Use the factory's cool skylight, warm task lights and screen-space grain.
const fragmentShader = `
  uniform sampler2D letters;
  varying float part;
  varying vec3 p, n, eye;
  const vec3 cold=vec3(.67,.835,.97);
  const vec3 warm=vec3(1.,.525,.22);
  void main(){
    vec3 N=normalize(n), V=normalize(eye), R=reflect(-V,N);
    float f=pow(1.-clamp(dot(V,N),0.,1.),3.);
    float sky=.16+.19*N.y+.09*abs(N.x);
    float streak=R.y-.21+.16*R.z-.23*R.x;
    float glint=.23/(1.+190.*streak*streak);
    float lamps=pow(max(0.,dot(R,normalize(vec3(.63,-.39,.5)))),12.);
    vec3 rim=cold*(glint+.33*smoothstep(.1,.74,R.y)+.17*f)+warm*(.1+.26*lamps+.31*f);
    vec3 c=vec3(.14,.17,.2)*(cold*sky+warm*(.28-.09*N.y))+.33*rim;
    if(part>4.5){
      c=vec3(1.,.76,.43);
    }else if(part>3.5){
      c=vec3(.59,.34,.13)*(.58+sky)+rim*warm;
    }else if(part>2.5){
      vec2 uv=p.xy/vec2(2.56,.72)+.5;
      vec2 ink=texture2D(letters,uv).rg;
      vec2 bloom=textureLod(letters,uv,4.5).rg;
      vec2 edge=vec2(1.28,.36)-abs(p.xy);
      c=vec3(.031,.046,.061)+.145*rim+.025*cold*uv.y;
      // Reflected skylight on the protective glass and a much warmer
      // highlight along its lower bevel from the lamps in the aisle.
      float skyStrip=R.x*.91-R.y*.36+R.z*.12;
      float reflection=smoothstep(.27,.32,skyStrip)*(1.-smoothstep(.35,.45,skyStrip));
      c+=cold*.034*reflection+warm*.077*exp(-edge.y*49.);
      c*=.56+.44*smoothstep(0.,.04,min(edge.x,edge.y));
      c+=vec3(1.,.988,.948)*(ink.r*.99+.126*bloom.r);
      c+=vec3(1.,.62,.23)*(ink.g*1.12+.34*bloom.g);
    }else if(part>1.5){
      c=vec3(.018,.022,.024)+.036*rim;
    }else if(part>.5){
      c=vec3(.35,.37,.39)*(cold*sky+warm*.29)+.86*rim;
      c*=1.-.32*smoothstep(.6,3.8,p.y);
    }
    float film=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(c+.023*film,1.);
  }`;

let geometry;
export function companySign(name, index) {
  geometry ??= housing();
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { letters: { value: lettering(name, index) } },
  });
  const sign = new T.Group();
  sign.name = name;
  sign.add(new T.Mesh(geometry, material));
  return sign;
}
