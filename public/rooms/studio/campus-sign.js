import * as T from '/vendor/three180/three.module.min.js';

// The cap height and stroke weights are in metres. Leave space for the
// rolled edge of the metal at the ends of the word and along the baseline.
const edge = 0.0175;
const depth = 0.46;
const curveSegments = 24;

function polygon(x, points) {
  return new T.Shape(points.map(([u, v]) => new T.Vector2(x + u, v)));
}

function lausanne() {
  const e = polygon(-2.7825, [
    [0, 0],
    [1.285, 0],
    [1.285, 0.335],
    [0.38, 0.335],
    [0.38, 0.712],
    [1.15, 0.712],
    [1.15, 1.027],
    [0.38, 1.027],
    [0.38, 1.37],
    [1.26, 1.37],
    [1.26, 1.7],
    [0, 1.7],
  ]);
  const x = -1.3175;
  const p = polygon(x, [
    [0, 0],
    [0.38, 0],
    [0.38, 0.54],
    [0.753, 0.54],
  ]);
  p.bezierCurveTo(x + 1.14, 0.54, x + 1.36, 0.75, x + 1.36, 1.12);
  p.bezierCurveTo(x + 1.36, 1.49, x + 1.14, 1.7, x + 0.753, 1.7);
  p.lineTo(x, 1.7);
  const hole = polygon(x, [
    [0.38, 0.86],
    [0.38, 1.38],
    [0.71, 1.38],
  ]);
  hole.bezierCurveTo(x + 0.89, 1.38, x + 0.97, 1.286, x + 0.97, 1.12);
  hole.bezierCurveTo(x + 0.97, 0.954, x + 0.89, 0.86, x + 0.71, 0.86);
  p.holes.push(hole);
  const f = polygon(0.2225, [
    [0, 0],
    [0.38, 0],
    [0.38, 0.654],
    [1.104, 0.654],
    [1.104, 0.97],
    [0.38, 0.97],
    [0.38, 1.37],
    [1.23, 1.37],
    [1.23, 1.7],
    [0, 1.7],
  ]);
  const l = polygon(1.6325, [
    [0, 0],
    [1.15, 0],
    [1.15, 0.335],
    [0.38, 0.335],
    [0.38, 1.7],
    [0, 1.7],
  ]);
  return [e, p, f, l];
}

function lyngby() {
  const x = -2.7825;
  const d = polygon(x, [
    [0, 0],
    [0.816, 0],
  ]);
  d.bezierCurveTo(x + 1.43, 0, x + 1.765, 0.315, x + 1.765, 0.91);
  d.bezierCurveTo(x + 1.765, 1.505, x + 1.43, 1.82, x + 0.816, 1.82);
  d.lineTo(x, 1.82);
  const hole = polygon(x, [
    [0.445, 0.38],
    [0.445, 1.44],
    [0.795, 1.44],
  ]);
  hole.bezierCurveTo(x + 1.14, 1.44, x + 1.306, 1.263, x + 1.306, 0.91);
  hole.bezierCurveTo(x + 1.306, 0.557, x + 1.14, 0.38, x + 0.795, 0.38);
  d.holes.push(hole);
  const t = polygon(-0.8375, [
    [0, 1.43],
    [0.634, 1.43],
    [0.634, 0],
    [1.086, 0],
    [1.086, 1.43],
    [1.72, 1.43],
    [1.72, 1.82],
    [0, 1.82],
  ]);
  const u = polygon(1.0625, [
    [0, 1.82],
    [0, 0.784],
  ]);
  u.bezierCurveTo(1.0625, 0.254, 1.349, 0, 1.9225, 0);
  u.bezierCurveTo(2.496, 0, 2.7825, 0.254, 2.7825, 0.784);
  u.lineTo(2.7825, 1.82);
  u.lineTo(2.3375, 1.82);
  u.lineTo(2.3375, 0.812);
  u.bezierCurveTo(2.3375, 0.522, 2.206, 0.38, 1.9225, 0.38);
  u.bezierCurveTo(1.639, 0.38, 1.5075, 0.522, 1.5075, 0.812);
  u.lineTo(1.5075, 1.82);
  return [d, t, u];
}

// A perpendicular slice through the letters. Its mip levels give a soft
// footprint at several distances without a scene-wide shadow pass.
function section(shapes) {
  const canvas = document.createElement('canvas');
  // Pad the sides so even the widest ambient sample fades to clear.
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(128, 0, 0, 128, 512, 64 + edge * 128);
  ctx.lineWidth = 2 * edge;
  ctx.beginPath();
  for (const shape of shapes) {
    for (const outline of [shape, ...shape.holes]) {
      const [first, ...points] = outline.getPoints(curveSegments);
      ctx.moveTo(first.x, first.y);
      for (const point of points) ctx.lineTo(point.x, point.y);
      ctx.closePath();
    }
  }
  ctx.fill('evenodd');
  ctx.stroke();
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  return texture;
}

const vertexShader = `
  varying vec3 p, n, eye, world;
  void main() {
    p=position;
    n=normal;
    world=(modelMatrix*vec4(position,1.)).xyz;
    eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;

const shared = `
  varying vec3 p, n, eye, world;
  uniform sampler2D section;
  const vec3 sun=vec3(.71,1.,-1.02);
  const float halfDepth=${depth / 2};
  // Match the ellipse projected by the canopy onto the campus paving.
  float daylight() {
    vec2 q=world.xz+vec2(8.08,12.91)-world.y*vec2(.92,-1.);
    return 1.-smoothstep(.997,1.006,length(q/vec2(9.72,12.6)));
  }
  float ink(vec2 q,float level) {
    return textureLod(section,(q+vec2(4.,.5))/vec2(8.,3.),level).a;
  }`;

const enamel =
  shared +
  `
  void main() {
    vec3 N=normalize(n), V=normalize(eye-p);
    float lit=max(dot(N,normalize(sun)),0.)*daylight();
    float face=max(0.,N.z);
    float open=1.;
    if(abs(N.z)<.99) {
      // Indirect shade in counters and the narrow gaps between letters.
      float occlusion=ink(p.xy+.18*N.xy,4.8);
      open-=occlusion*.47*(1.-smoothstep(.03,.25,abs(p.z)));
      if(lit>0.) {
        float reach=max(0.,(p.z+halfDepth)/-sun.z);
        vec2 start=p.xy+.032*N.xy;
        float block=0.;
        for(int i=1;i<=5;i++){
          block=max(block,ink(start+sun.xy*reach*float(i)*.2,2.));
        }
        lit*=1.-block;
      }
    }
    vec3 reflected=reflect(-V,N);
    float fresnel=pow(1.-clamp(dot(V,N),0.,1.),4.);
    float sky=smoothstep(-.13,.44,reflected.y);
    float height=smoothstep(0.,1.95,p.y);
    vec3 c=vec3(.412,.019,.033)+vec3(.34,.024,.023)*face;
    c+=vec3(.59,.126,.069)*lit+.147*height*vec3(1.,.22,.15);
    c+=mix(vec3(.92,.73,.56),vec3(.64,.78,.94),sky)*(.026+.14*fresnel);
    c+=vec3(.21,.137,.106)*pow(max(0.,reflected.y),6.);
    c+=vec3(.33,.27,.21)*pow(max(0.,dot(reflected,normalize(sun))),24.)*lit;
    // Narrow curved highlights catch the pale concrete rim in the red enamel.
    float rim=reflected.y-.176+.06*reflected.x;
    c+=vec3(.146,.114,.101)*(.26+.74*fresnel)/(1.+540.*rim*rim);
    c+=vec3(.163,.089,.045)*exp(-p.y*3.7)*face;
    c*=open*(1.-.33*exp(-p.y*14.));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(c+.017*grain,1.);
  }`;

const pavement =
  shared +
  `
  void main() {
    // March only the short interval in which the sun ray crosses the metal.
    float enter=max(0.,(p.z-halfDepth)/-sun.z);
    float leave=(p.z+halfDepth)/-sun.z;
    float shade=0.;
    float direct=daylight();
    if(leave>0.&&direct>0.) {
      for(int i=0;i<=16;i++) {
        float t=mix(enter,leave,float(i)/16.);
        shade=max(shade,ink(p.xy+t*sun.xy,1.65+t*.72));
      }
    }
    float gap=max(0.,abs(p.z)-halfDepth);
    float foot=ink(vec2(p.x,.042),2.)*exp(-gap*29.);
    float ambient=ink(vec2(p.x,.15),5.6)*exp(-gap*5.);
    float opacity=1.-(1.-.61*shade*direct)*(1.-.64*foot)*(1.-.36*ambient);
    // Indirect colour follows the individual glyph shapes instead of a
    // rectangular tint. The rough stone scatters it close to the feet.
    float red=ink(vec2(p.x,.26),6.35)*exp(-gap*2.9)*.53;
    vec3 shadow=vec3(.072,.056,.063)*opacity;
    float reflected=red*(1.-opacity);
    gl_FragColor=vec4((shadow+reflected*vec3(.75,.115,.085))/max(.001,opacity+reflected),opacity+reflected);
  }`;

function sculpture(shapes) {
  const uniforms = { section: { value: section(shapes) } };
  const geometry = new T.ExtrudeGeometry(shapes, {
    depth,
    bevelSize: edge,
    bevelThickness: edge,
    bevelSegments: 4,
    curveSegments,
  });
  geometry.translate(0, edge, -depth / 2);
  const letters = new T.Mesh(geometry, new T.ShaderMaterial({ vertexShader, fragmentShader: enamel, uniforms }));
  const shadow = new T.PlaneGeometry(8.4, 3.6);
  shadow.rotateX(-Math.PI / 2).translate(-0.9, 0.002, 0.9);
  letters.add(
    new T.Mesh(
      shadow,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader: pavement,
        uniforms,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  return letters;
}

export function campusSign() {
  const object = new T.Group();
  const epfl = sculpture(lausanne());
  const dtu = sculpture(lyngby());
  object.add(epfl, dtu);
  function setSchool(index) {
    dtu.visible = index === 2;
    epfl.visible = !dtu.visible;
  }
  setSchool(0);
  return { object, setSchool };
}
