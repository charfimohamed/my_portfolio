import * as T from '/vendor/three180/three.module.min.js';

// A continuous blown-glass profile. Keep the outer wall and the return lip
// on the same mesh so the bright edge holds up even in the opening macro shot.
const vertexShader = `
varying vec3 P, N, V;
void main(){
  vec4 pos = modelViewMatrix * vec4(position,1.);
  P = position;
  N = normalMatrix * normal;
  V = -pos.xyz;
  gl_Position = projectionMatrix * pos;
}`;

const studio = `
varying vec3 P, N, V;
uniform float power;
float grain(vec2 p) { return fract(52.982 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }
float spec(vec3 r, vec3 p, vec3 scale) {
  vec3 v = (r - normalize(p)) * scale;
  return exp(-dot(v,v));
}
`;
const glass =
  studio +
  `
void main(){
  float angle = atan(P.x,P.z);
  float t = (P.y - .35) / .42;
  float rib = sin(angle * 78.);
  float ripple = sin(angle * 78. + .7) * .5 + .5;
  vec3 n = normalize(N);
  vec3 d = normalize(V);
  float rim = pow(1. - abs(dot(n,d)), 2.4);
  vec3 r = reflect(-d, n);
  float band = 1.-smoothstep(-.1,.98,t);
  float lit = .16 + .84*power;
  float heat = lit * pow(band,1.36) * (1.-.63*rim);
  vec3 c = mix(vec3(.54,.158,.038), vec3(1.,.405,.057),lit);
  c = mix(c, vec3(1.15,.775,.268), heat*1.5);
  c += vec3(.11,.24,.3) * pow(heat, 3.) * 2.6;
  c += vec3(.03,.072,.054)*ripple*(.16 + .84*band);
  c += vec3(.07,.045,.01) * n.y;
  c += vec3(.38,.48,.58)*spec(r,vec3(-.94,.75,-.6),vec3(3.,5.,1.4))*(.73+.27*rib);
  c += vec3(.46,.5,.6)*spec(r,vec3(-.96,.5,-.25),vec3(6.,4.,14.))*(.6+.4*rib);
  c += vec3(.26,.25,.2)*spec(r,vec3(1.,.7,-.65),vec3(5.,2.,8.));
  c += vec3(.1,.17,.2)*spec(r,vec3(-.64,.8,.9),vec3(3.,12.,6.));
  c += vec3(.4,.5,.56)*spec(r,vec3(-.39,1.,.18),vec3(8.,4.,18.));
  c += .35 * rim * vec3(.4,.71,.9) * smoothstep(.1,1.,n.y);
  c += vec3(.08,.24,.27) * exp(-pow((P.y-.362)*120.,2.));
  c *= mix(vec3(.39,.48,.59),vec3(1.),smoothstep(.05,.56,power));
  c += .024 * grain(gl_FragCoord.xy);
  gl_FragColor = vec4(c,1.);
}`;
const bronze =
  studio +
  `
void main() {
  vec3 n = normalize(N), d = normalize(V);
  vec3 r = reflect(-d,n);
  float y = P.y;
  float rim = pow(1.-abs(dot(d,n)),3.);
  float band = .42+.58*cos(atan(r.x,r.z)*6.+.5);
  vec3 c = vec3(.09,.065,.045) + vec3(.27,.15,.054) * (band * band + .18 * n.x);
  c += vec3(.98,.81,.55)*spec(r,vec3(-.79,.1,.6),vec3(10.,.78,8.));
  c += vec3(.62,.72,.83)*spec(r,vec3(-.82,.2,-.6),vec3(5.,1.,3.));
  c += vec3(.62,.72,.83)*spec(r,vec3(1.,.4,-.4),vec3(2.,.76,7.));
  c += vec3(1.,.69,.27) * power * (smoothstep(.0,.34,y)*.68 + smoothstep(.28,.83,n.y)*.8);
  c += vec3(.84,.55,.25) * smoothstep(.48,.94,r.y) * power;
  c += vec3(.25,.3,.3) * rim;
  c += .034*grain(gl_FragCoord.xy);
  gl_FragColor = vec4(c,1.);
}`;
const slate =
  studio +
  `
uniform float fade;
uniform vec2 turn;
void main(){
  vec2 axis = vec2(dot(turn,P.xy), dot(vec2(-turn.y,turn.x),P.xy));
  float radius = length(P.xy);
  float falloff = 1.-smoothstep(.52,2.95,radius);
  float pool = exp(-pow(radius/.67,1.6));
  float grain1 = grain(gl_FragCoord.xy + .41);
  vec3 c = vec3(.028,.082,.086) + vec3(.05,.17,.19) * smoothstep(.4,1.6, -axis.x+.4*axis.y);
  float a = smoothstep(-.11,.24,-axis.y);
  float shine = a * exp(-abs(axis.x*6.)) * exp(-abs((axis.y+.16)*1.38));
  c += vec3(.64,.292,.082)*power*pool;
  c += vec3(1.,.54,.16) * power * shine * (.8+grain1);
  c *= .04 + .96 * smoothstep(.163,.265, radius);
  c += (.085*grain1 + .014*grain(gl_FragCoord.xy)) * (.35 + .65*pool);
  gl_FragColor = vec4(c, fade * falloff);
}`;

export function makeLamp(parent, glow) {
  const power = { value: 0.7 },
    fade = { value: 1 },
    turn = { value: new T.Vector2() };
  const shader = (fragmentShader, transparent = false) =>
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { power, fade, turn },
      transparent,
      side: T.DoubleSide,
      depthWrite: !transparent,
    });
  const group = new T.Group();
  parent.add(group);
  const spun = shader(bronze);
  function lathe(points, mat, steps = 192, fluted = false) {
    const profile = points.map((p) => new T.Vector2(...p));
    const shape = new T.LatheGeometry(profile, steps);
    if (fluted) {
      const pos = shape.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const h = pos.getY(i);
        const r =
          1 +
          0.0026 *
            Math.sin((Math.floor(i / profile.length) * 78 * Math.PI * 2) / steps) *
            Math.max(0, Math.min(1, (0.755 - h) * 9, (h - 0.37) * 80));
        pos.setXYZ(i, pos.getX(i) * r, h, pos.getZ(i) * r);
      }
      shape.computeVertexNormals();
    }
    const mesh = new T.Mesh(shape, mat);
    group.add(mesh);
    return mesh;
  }
  lathe(
    [
      [0, 0.001],
      [0.161, 0.001],
      [0.168, 0.004],
      [0.17, 0.01],
      [0.17, 0.025],
      [0.166, 0.029],
      [0.135, 0.031],
      [0.119, 0.033],
      [0.102, 0.037],
      [0.088, 0.043],
      [0.076, 0.052],
      [0.066, 0.064],
      [0.059, 0.08],
      [0.054, 0.104],
      [0.051, 0.14],
      [0.05, 0.172],
      [0.051, 0.236],
      [0.054, 0.262],
      [0.061, 0.288],
      [0.073, 0.31],
      [0.098, 0.331],
      [0.136, 0.348],
      [0.175, 0.37],
      [0, 0.37],
    ],
    spun,
  );
  lathe(
    [
      [0.166, 0.006],
      [0.171, 0.008],
      [0.171, 0.01],
      [0.167, 0.012],
    ],
    new T.MeshBasicMaterial({ color: 0x28221b }),
  );
  lathe(
    [
      [0.048, 0.143],
      [0.052, 0.144],
      [0.052, 0.147],
      [0.048, 0.149],
    ],
    spun,
  );
  lathe(
    [
      [0.048, 0.15],
      [0.052, 0.151],
      [0.052, 0.154],
      [0.048, 0.156],
    ],
    spun,
  );
  lathe(
    [
      [0.104, 0.38],
      [0.276, 0.373],
      [0.398, 0.357],
      [0.41, 0.357],
      [0.417, 0.362],
      [0.42, 0.371],
      [0.42, 0.385],
      ...Array.from({ length: 49 }, (_, i) => {
        const a = (i * Math.PI) / 96;
        return [0.42 * Math.cos(a), 0.39 + 0.37 * Math.sin(a)];
      }),
    ],
    shader(glass),
    468,
    true,
  );
  lathe(
    [
      [0.373, 0.36],
      [0.407, 0.353],
      [0.415, 0.356],
      [0.417, 0.359],
      [0.413, 0.362],
    ],
    spun,
  );
  lathe(
    [
      [0, 0.354],
      [0.27, 0.354],
      [0.377, 0.356],
      [0.393, 0.368],
    ],
    new T.MeshBasicMaterial({ color: 0xffefbd, side: T.DoubleSide }),
  );
  const mat = new T.Mesh(new T.PlaneGeometry(6, 6), shader(slate, true));
  mat.rotation.x = -Math.PI / 2;
  mat.renderOrder = -10;
  group.add(mat);
  const aureole = glow(group, 0, 0.51, 0, 2.08, 0xff7210, 0.2);
  const spill = glow(group, 0, 0.355, 0.01, 0.92, 0xffbd53, 0.28);
  const dot = glow(group, 0, 0.31, 0.01, 0.32, 0xffd597, 0.34);
  return (amount, stage, angle) => {
    power.value = amount;
    fade.value = stage;
    mat.visible = stage > 0.001;
    turn.value.set(Math.cos(angle), Math.sin(angle));
    aureole.material.opacity = 0.23 * amount;
    spill.material.opacity = 0.48 * amount;
    dot.material.opacity = 0.39 * amount;
  };
}
