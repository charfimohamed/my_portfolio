import * as T from '/vendor/three180/three.module.min.js';

// Shared display and keyboard registration for the physical project viewer.
const notebook = {
  x: 0.245,
  y: 1.08,
  z: -0.188,
  tilt: -0.193,
  glass: 0.011,
  keys: [0.616, 0.224],
};

// The long side of the studio faces the water. Directions, material colour
// and the baked depth map all use the same local coordinate system.
const vertexShader = `
  varying vec3 p, ray;
  #ifdef INTERIOR
    attribute vec4 finish;
    varying vec4 tint;
    varying vec3 n;
  #endif
  void main(){
    p=position;
    vec4 view=modelViewMatrix*vec4(p,1.);
    ray=view.xyz*mat3(modelViewMatrix);
    #ifdef INTERIOR
      tint=finish;
      n=normal;
    #endif
    gl_Position=projectionMatrix*view;
  }
`;
const common = `
  varying vec3 p, ray;
  const vec3 sun=vec3(.388,.057,-1.);
  float hash(vec2 v){
    vec3 a=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 v){
    vec2 i=floor(v),f=fract(v);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float film(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
  float sq(float v){return v*v;}
`;

const lake =
  common +
  `
  uniform float time;
  float ridge(float x, float s){
    float a=.54;
    float sum=0.;
    for(int i=0; i<7;i++){
      vec2 u=vec2(floor(x),s);
      sum+=a*mix(hash(u),hash(u+vec2(1.,0.)),fract(x));
      a*=.55;
      x=x*2.13+11.6;
    }
    return sum;
  }
  vec3 mountain(vec3 sky, vec2 u,float i,float bottom, vec3 basalt,float height){
    float x=u.x*(5.+i*2.5)+100.*i;
    float profile=ridge(x,i);
    float top=bottom+height*(profile-.18);
    // The setting sun sits in a saddle between the ridges.
    top-=.049*exp(-sq((u.x-.37)*12.));
    float d=top-u.y;
    float strata=noise(vec2(x*27.+d*37.,d*106.))*.55+noise(vec2(x*75.-d*46.,d*141.))*.45;
    float snow=smoothstep(.079,.118,u.y+.031*strata-.29*d);
    vec3 stone=basalt+.098*(strata-.5)-.083*smoothstep(.018,.09,d);
    stone+=vec3(.36,.29,.26)*snow*(.12+.88*strata);
    stone+=.043*exp(-abs(u.y)*55.);
    return mix(sky,stone,smoothstep(-.0013,.0001,d));
  }
  void main(){
    vec3 v=normalize(ray);
    vec2 u=vec2(atan(v.x,-v.z),v.y/max(.01,length(v.xz)));
    float rise=sun.y/length(sun.xz);
    float dx=u.x-atan(sun.x);
    float dist=length(vec2(dx,u.y-rise));
    vec3 peach=vec3(1.,.74,.565);
    vec3 col=mix(peach,vec3(.403,.475,.596),1.-exp(-max(u.y-.033,0.)*9.));
    // Long, wind-sheared cirrus.
    vec2 q=vec2(u.x*5.+time*.003,u.y*74.+.62*sin(5.*u.x));
    float f=.55*noise(q)+.26*noise(q*2.5)+.14*noise(q*6.3)+.05*noise(q*15.);
    float coverage=smoothstep(.425,.70,f)*smoothstep(.046,.082,u.y)*(1.-smoothstep(.112,.32,u.y));
    col=mix(col,vec3(1.,.82,.69)-.78*max(0.,f-.59),coverage*.918);
    col+=vec3(.16,.078,.02)*exp(-9.*dist);
    float coast=-.01+.004*(noise(vec2(23.*u.x,3.))-.5);
    if(u.y<coast){
      float w=abs(u.y);
      // Perspective stretches the ripples near the horizon.
      vec2 t=vec2(dx*4./w,6./w);
      float surf=noise(t+vec2(time*.21,time*.5))*.49+
                 noise(t*vec2(2.6,2.1)-time*.32)*.29+
                 noise(t*vec2(5.,4.3)+time*.62)*.22;
      float trough=surf-.51;
      col=mix(vec3(.699,.626,.586),vec3(.28,.35,.408),smoothstep(.0,.145,w));
      col+=trough*.246;
      float ripples=exp(-sq((dx+trough*.09)/(.014+.15*w)));
      float flash=smoothstep(.43,.6,surf);
      col+=vec3(1.,.69,.32)*ripples*(.1+flash)*1.5;
      col+=vec3(.37,.170,.04)*exp(-abs(dx)*19.)+vec3(.10,.06,.03)*flash*exp(-abs(dx)*2.);
      col+=.095*exp(-100.*abs(u.y-coast));
    }else{
      col=mountain(col,u,1.,.023,vec3(.60,.535,.549),.124);
      col=mountain(col,u,2.,.005,vec3(.439,.425,.46),.10);
      col=mountain(col,u,3.,.002,vec3(.317,.317,.356),.067);
      float trees=.009*noise(vec2(46.*u.x,.2))+.003*hash(vec2(floor(u.x*652.),0.));
      if(u.y<coast+trees){
        col=vec3(.314,.325,.34)+.09*noise(u*610.);
        if(u.y<coast+.006)col+=vec3(.44,.33,.226)*smoothstep(.72,.86,noise(u*vec2(1100.,530.)));
      }
      col+=vec3(.147,.084,.03)*exp(-sq(dx*5.)-sq(u.y*7.));
    }
    float a=atan(dx,u.y-rise);
    float spokes=pow(abs(cos(a*5.)),20.)+.63*pow(abs(cos(9.*a)),30.);
    col+=vec3(1.,.54,.156)*(.25*exp(-25.*dist)+.72*exp(-77.*dist)+1.02*spokes*exp(-87.*dist));
    col+=vec3(1.,.92,.82)*(1.-smoothstep(.0045,.0055,dist));
    gl_FragColor=vec4(col+.018*film(),1.);
  }
`;

const interior =
  common +
  `
  uniform sampler2D shadowMapStudio;
  varying vec4 tint;
  varying vec3 n;
  float tap(vec2 coord,float depth) {
    return 1.-smoothstep(.001,.006,texture2D(shadowMapStudio,coord).r-depth);
  }
  float visibility(vec3 point){
    vec2 uv=(point.xy+point.z*sun.xy+vec2(15.,1.25))/vec2(30.,6.25);
    float depth=-point.z/12.;
    vec2 s=vec2(.00026,.00049);
    return .25*(tap(uv+s,depth)+tap(uv-s,depth)+tap(uv+s*vec2(1.,-1.),depth)+tap(uv+s*vec2(-1.,1.),depth));
  }
  float contact(vec2 a,vec2 width){
    vec2 d=(p.xz-a)/width;
    return exp(-dot(d,d));
  }
  float blades(float x,float first,float last){
    float strip=abs(fract((x-first)/.26+.5)-.5);
    return (1.-smoothstep(.08,.32,strip))*step(first-.1,x)*step(x,last+.1);
  }
  void main(){
    vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(ray);
    vec3 r=reflect(v,normal);
    float sunlit=visibility(p);
    vec3 color=tint.rgb;
    float direct=max(0.,dot(normal,normalize(sun)));
    float sky=clamp(.45+.36*normal.y-.31*normal.z,.0,1.);
    float bounce=clamp(.68+p.y*.48,.64,1.);
    vec3 glow=vec3(1.,.611,.29);
    vec3 col=color*(vec3(.64,.60,.58)*(.53+sky*.55)*bounce);
    col+=color*vec3(1.29,.93,.62)*direct*sunlit;
    if(tint.a<.5){
      // Honed concrete, warm pools of light, and reflections of the glazing.
      float fleck=noise(p.xz*59.)-.5;
      float patina=noise(p.xz*1.8)*.38+noise(p.xz*7.)*.28+.34*noise(p.xz*21.);
      vec2 tile=abs(fract((p.xz+vec2(.45,.15))*.76)-.5);
      float seam=smoothstep(.496,.499,max(tile.x,tile.y));
      float ao=1.-.61*contact(vec2(4.42,-5.74),vec2(.72,.72))
                 -.58*contact(vec2(2.37,-5.87),vec2(.67,.74))
                 -.43*contact(vec2(3.25,-4.91),vec2(.6,.64))
                 -.59*contact(vec2(-3.74,-7.17),vec2(1.95,.72))
                 -.57*contact(vec2(-5.05,-9.6),vec2(.55,.5));
      col=vec3(.292,.274,.269)+.12*(patina-.5)+fleck*.034-seam*.046;
      col*=.69+.31*smoothstep(.0,1.8,p.z+11.);
      col+=vec3(.30,.17,.056)*sunlit;
      vec3 rr=r+vec3((patina-.5)*.045,.014*fleck,0.);
      vec3 hit=p+rr*((-11.-p.z)/min(-.02,rr.z));
      float strips=blades(hit.x,1.28,4.4)+blades(hit.x,-9.,-5.1)+blades(hit.x,8.3,11.94);
      float window=(1.-smoothstep(3.67,4.96,hit.y))*(1.-smoothstep(8.,11.,abs(hit.x)));
      col+=vec3(.157,.157,.171)*window*(1.-.41*strips);
      col+=vec3(.36,.238,.104)*exp(-sq((rr.x+.388*rr.z)*13.)-sq((rr.y+.057*rr.z)*6.));
      // Low-pile woven rug under the reading chairs.
      vec2 rug=abs(p.xz-vec2(3.39,-5.51))-vec2(1.975,1.49);
      float edge=max(rug.x,rug.y);
      float weave=noise(p.xz*162.)-.5;
      float border=1.-smoothstep(.018,.035,abs(edge+.078));
      vec3 wool=vec3(.327,.216,.154)+vec3(.367,.243,.114)*sunlit;
      wool+=weave*.13+.064*(patina-.5)+border*.021;
      col=mix(col,wool,1.-smoothstep(-.009,.0,edge+.01*weave));
      col*=ao*(1.-.36*exp(-abs(edge-.012)*83.));
    }else{
      float metal=float(abs(tint.a-2.)<.5);
      float fresnel=pow(max(0.,1.-abs(dot(normal,v))),3.);
      float window=smoothstep(.02,.17,-r.z)*smoothstep(-.18,.0,r.y)*(1.-smoothstep(.2,.69,r.y));
      col+=mix(vec3(.28,.25,.24),color*.95,metal)*(window*(.14+.69*metal)+fresnel*.52);
      col+=glow*pow(max(0.,dot(r,normalize(sun))),32.+metal*92.)*(.26+metal*.88)*sunlit;
      col+=glow*sunlit*(.075+.15*fresnel);
      col+=color*.06*noise(p.xy*vec2(77.,9.)+p.z*37.);
      if(metal>.5) {
        float band=exp(-sq((r.x+.52*r.z)*12.));
        col+=vec3(.23,.145,.078)*band*(.3+window);
      }
      if(p.x>1.7&&p.x<5.2&&p.z< -5.16&&p.z> -6.6&&tint.a<1.5){
        // Soft self-shadowing where the chair cushions meet.
        float crease=exp(-sq((p.y-.49)*23.));
        col*=1.-.25*crease*(1.-smoothstep(.3,.75,abs(normal.y)));
        col+=vec3(.045,.021,.012)*noise(p.xz*373.+p.y*280.);
      }
      if(tint.a>2.5) {
        // Inverse desk transform. Light and contact patches stay attached
        // to the furniture even when the camera circles the workbench.
        vec2 local=mat2(.93937,.34290,-.34290,.93937)*(p.xz+vec2(3.74,7.17));
        vec2 beam=local-vec2(-.385,.055);
        float task=exp(-dot(beam*vec2(1.52,2.5),beam*vec2(1.52,2.5)));
        if(tint.a<3.5){
          col=tint.rgb;
        }else if(tint.a<4.5){
          bool table=p.x>0.;
          vec2 uv=table?p.xz:local;
          float knots=noise(uv*vec2(3.1,9.4));
          float grain=noise(vec2(uv.x*3.,uv.y*185.+knots*9.));
          float curl=noise(vec2(uv.x*1.68,uv.y*31.+knots*4.));
          float woodTone=1.+.27*(grain-.5)+.22*(curl-.5);
          if(table){
            float vase=length(p.xz-vec2(3.007,-4.89));
            float books=length((p.xz-vec2(3.536,-4.99))*vec2(.89,1.));
            float contact=(1.-.59*exp(-max(0.,vase-.08)*29.))*(1.-.51*exp(-max(.0,books-.134)*23.));
            col=(col+.019*sky)*woodTone*contact;
          }else{
            // Close-set shadows below the notebook, stack of books and lamp.
            vec2 edge=abs(local-vec2(.245,.091))-vec2(.363,.225);
            vec2 stack=abs(local-vec2(-.476,.016))-vec2(.174,.134);
            float shadows=.77*exp(-35.*length(max(vec2(0.),edge)))+
              .83*exp(-32.*length(max(vec2(0.),stack)))+
              .74*exp(-40.*max(0.,length(local-vec2(-1.09,.04))-.155));
            col=(col*vec3(.83,.8,.76)+task*vec3(.37,.241,.119))*woodTone*(1.-shadows*.94);
          }
        }else if(tint.a<5.5){
          float rim=fresnel;
          col=tint.rgb*(vec3(.43,.405,.40)+.29*sky)+glow*.20*task;
          col+=rim*vec3(.19,.22,.27)+vec3(.21,.184,.161)*window+.032*film();
          col*=.68+.32*smoothstep(.833,.86,p.y);
          if(normal.y>.98){
            // Recessed speakers on either side of the keyboard and
            // falloff where the lid meets the aluminum deck.
            vec2 plate=abs(local-vec2(.245,.009));
            float grille=1.-smoothstep(.012,.016,abs(plate.x-.343));
            col*=1.-.29*grille*(1.-smoothstep(.109,.113,plate.y));
            col*=.66+.34*smoothstep(-.146,-.068,local.y);
          }
        }else{
          col*=.95+.15*(hash(vec2(floor(p.y*450.),11.))-.5);
          col+=vec3(.25,.163,.094)*task*max(.1,normal.y);
        }
      }
    }
    float aura=length(v-normalize(sun));
    col+=glow*.295*exp(-23.*aura);
    gl_FragColor=vec4(col+.019*film(),1.);
  }
`;

// One orthographic depth field for the static studio, shared by the window
// mullions, chairs and floor. It needs no render pass or global light setup.
function bakeLight(pos, index) {
  const w = 1536,
    h = 1024;
  const field = new Uint8Array(w * h);
  const points = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const z = pos[i + 2];
    points[i] = ((pos[i] + 0.388 * z + 15) * w) / 30 - 0.5;
    points[i + 1] = ((pos[i + 1] + 0.057 * z + 1.25) * h) / 6.25 - 0.5;
    points[i + 2] = (-255 * z) / 12;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const x = points[a],
      y = points[a + 1],
      z = points[a + 2];
    const bx = points[b] - x,
      by = points[b + 1] - y,
      bz = points[b + 2] - z;
    const cx = points[c] - x,
      cy = points[c + 1] - y,
      cz = points[c + 2] - z;
    const determinant = bx * cy - by * cx;
    if (Math.abs(determinant) < 0.00001) continue;
    const left = Math.max(0, Math.ceil(x + Math.min(0, bx, cx)));
    const right = Math.min(w - 1, Math.floor(x + Math.max(0, bx, cx)));
    const top = Math.max(0, Math.ceil(y + Math.min(0, by, cy)));
    const bottom = Math.min(h - 1, Math.floor(y + Math.max(0, by, cy)));
    for (let row = top; row <= bottom; row++)
      for (let col = left; col <= right; col++) {
        const u = ((col - x) * cy - (row - y) * cx) / determinant;
        const v = ((row - y) * bx - (col - x) * by) / determinant;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const j = row * w + col;
        field[j] = Math.max(field[j], Math.round(z + u * bz + v * cz));
      }
  }
  const map = new T.DataTexture(field, w, h, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function studio() {
  const positions = [],
    normals = [],
    indices = [],
    finishes = [];
  const V = T.Vector3;
  const boxShape = new T.BoxGeometry();
  const rodShape = new T.CylinderGeometry(1, 1, 1, 12);
  const diskShape = new T.CylinderGeometry(1, 1, 1, 48);
  const form = new T.Object3D();
  const parent = new T.Matrix4(),
    matrix = new T.Matrix4(),
    transformNormal = new T.Matrix3();
  const v = new V();
  const wood = 0x79412a,
    brass = 0x9f703e,
    iron = 0x312d2b,
    oak = 0x915e3b;
  function solid(geometry, hex, kind = 1) {
    form.updateMatrix();
    matrix.multiplyMatrices(parent, form.matrix);
    transformNormal.getNormalMatrix(matrix);
    const attr = geometry.attributes,
      start = positions.length / 3;
    for (let i = 0; i < attr.position.count; i++) {
      v.fromBufferAttribute(attr.position, i).applyMatrix4(matrix);
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(attr.normal, i).applyNormalMatrix(transformNormal);
      normals.push(v.x, v.y, v.z);
      finishes.push((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, kind);
    }
    for (const idx of geometry.index.array) indices.push(start + idx);
  }
  function box(x, y, z, w, h, d, color, kind = 1, rx = 0, ry = 0, rz = 0) {
    form.position.set(x, y, z);
    form.rotation.set(rx, ry, rz);
    form.scale.set(w, h, d);
    solid(boxShape, color, kind);
  }
  function rod(a, b, r, color, kind = 1, shape = rodShape) {
    const dir = new V().subVectors(b, a);
    form.position.addVectors(a, b).multiplyScalar(0.5);
    form.scale.set(r, dir.length(), r);
    form.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize());
    solid(shape, color, kind);
  }
  function disk(x, y, z, r, h, color, kind = 1, shape = diskShape) {
    rod(new V(x, y - h / 2, z), new V(x, y + h / 2, z), r, color, kind, shape);
  }
  function place(x, z, rot) {
    parent.makeRotationY(rot).setPosition(x, 0, z);
  }
  function cushion(x, y, z, w, h, d, angle, leather) {
    const shape = new T.BoxGeometry(w, h, d, 10, 6, 8);
    const { position, normal } = shape.attributes;
    const radius = Math.min(w, h, d) * 0.42;
    const hi = new V(w / 2 - radius, h / 2 - radius, d / 2 - radius),
      lo = hi.clone().negate();
    const q = new V();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      q.copy(v).clamp(lo, hi);
      v.sub(q).normalize();
      normal.setXYZ(i, v.x, v.y, v.z);
      q.addScaledVector(v, radius);
      position.setXYZ(i, q.x, q.y, q.z);
    }
    form.position.set(x, y, z);
    form.rotation.set(angle, 0, 0);
    form.scale.setScalar(1);
    solid(shape, leather);
    // A welt follows the tangent between the front panel and corner roll.
    const upright = h > d,
      face = upright ? h : d;
    const line = new T.CurvePath();
    const outline = new T.Path();
    const a = w / 2 - radius * 0.84,
      b = face / 2 - radius * 0.84,
      corner = radius * 0.92;
    outline.moveTo(-a + corner, -b);
    outline.absarc(a - corner, -b + corner, corner, -Math.PI / 2, 0);
    outline.absarc(a - corner, b - corner, corner, 0, Math.PI / 2);
    outline.absarc(-a + corner, b - corner, corner, Math.PI / 2, Math.PI);
    outline.absarc(-a + corner, -b + corner, corner, Math.PI, Math.PI * 1.5);
    const points = outline.getPoints(4).map((p) => (upright ? new V(p.x, p.y, d / 2) : new V(p.x, h / 2, p.y)));
    for (let i = 1; i < points.length; i++) line.add(new T.LineCurve3(points[i - 1], points[i]));
    const welt = new T.TubeGeometry(line, 88, 0.0041, 5, true);
    solid(welt, 0xa66845);
    welt.dispose();
  }
  function lounge(x, z, turn, tone) {
    place(x, z, turn);
    for (const d of [-1, 1]) {
      const side = d * 0.418;
      rod(new V(side, 0.012, 0.39), new V(side, 0.607, 0.265), 0.021, oak);
      rod(new V(side, 0.012, -0.5), new V(side, 0.453, -0.21), 0.025, oak);
      rod(new V(side, 0.37, -0.27), new V(side, 0.84, -0.49), 0.016, wood);
      box(side, 0.32, -0.01, 0.044, 0.066, 0.77, wood, 1, -0.125);
      box(side, 0.59, 0, 0.076, 0.038, 0.77, oak, 1, -0.038);
      rod(new V(side, 0.38, 0.3), new V(d * 0.449, 0.38, 0.3), 0.012, brass, 2);
    }
    box(0, 0.304, -0.02, 0.807, 0.049, 0.733, wood, 1, -0.125);
    box(0, 0.693, -0.456, 0.747, 0.687, 0.055, wood, 1, -0.34);
    cushion(0, 0.417, 0.009, 0.78, 0.152, 0.756, -0.131, tone);
    cushion(0, 0.732, -0.369, 0.736, 0.694, 0.156, -0.34, tone);
    place(0, 0, 0);
  }
  let seed = 34125;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Tapered leaves with a raised central vein instead of faceted solids.
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -1, -0.83, 0.32, -0.34, 0, 1, -0.34, 0.83, 0.39, -0.34, -0.69, -0.16, 0.27, 0, 0.61, 0.27, 0.65,
        0.11, 0.27, 0, -1.36, 1,
      ],
      3,
    ),
  );
  leaf.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 5, 5, 7, 6]);
  leaf.computeVertexNormals();
  function plant(x, y, z, scale) {
    const stems = scale > 1 ? 9 : 6;
    const count = scale > 1 ? 15 : 8;
    const origin = new V(x, y, z);
    for (let i = 0; i < stems; i++) {
      const a = rand() * 6.28;
      const delta = new V(Math.cos(a) * 0.31, 0.47 + rand() * 0.47, Math.sin(a) * 0.36).multiplyScalar(scale);
      const head = origin.clone().add(delta);
      const joint = origin.clone().lerp(head, 0.41);
      joint.x += (rand() - 0.5) * 0.128 * scale;
      rod(origin, joint, 0.0055 * scale, wood);
      rod(joint, head, 0.0029 * scale, wood);
      for (let j = 0; j < count; j++) {
        const direction = rand() * 6.28;
        const base = joint.clone().lerp(head, rand());
        const end = base
          .clone()
          .addScaledVector(new V(0.164 * Math.cos(direction), rand() * 0.08, 0.164 * Math.sin(direction)), scale);
        rod(base, end, 0.00198 * scale, wood);
        for (let k = 0; k < 6; k++) {
          const rot = direction + (k % 2 ? 1 : -1) * (0.48 + rand() * 0.67);
          const slope = rand() * 0.72 - 0.29;
          const len = (0.024 + rand() * 0.031) * scale;
          form.rotation.set(slope, Math.PI / 2 - rot, rand() - 0.5, 'YXZ');
          form.position.set(0, 0, len).applyQuaternion(form.quaternion);
          form.position.add(base).addScaledVector(v.subVectors(end, base), 0.21 + 0.143 * k);
          form.scale.set((0.012 + rand() * 0.009) * scale, 0.004 * scale, len);
          solid(leaf, [0x39412a, 0x636038, 0x999154, 0x545439][k % 4]);
        }
      }
    }
  }
  // Flat surfaces with radiused corners. Keep the rolled edge in the same
  // static mesh as the table so it can catch a thin strip of window light.
  function plate(x, y, z, w, h, d, radius, hex, kind, tilt = -Math.PI / 2) {
    const shape = new T.Shape();
    const a = w / 2,
      b = h / 2,
      r = radius;
    shape.moveTo(-a + r, -b);
    shape.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
    shape.absarc(a - r, b - r, r, 0, Math.PI / 2);
    shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
    shape.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
    const edge = Math.min(0.0028, d * 0.24);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d - edge * 2,
      bevelSize: edge,
      bevelThickness: edge,
      bevelSegments: 2,
      curveSegments: 4,
    });
    geo.translate(0, 0, edge - d / 2);
    geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    form.position.set(x, y, z);
    form.rotation.set(tilt, 0, 0);
    form.scale.setScalar(1);
    solid(geo, hex, kind);
    geo.dispose();
  }
  // Paper block between cloth covers with a raised spine and foil bands.
  function volume(x, base, z, width, depth, height, angle, cloth, spine) {
    const dx = (slot, along) => x + slot * Math.cos(angle) + along * Math.sin(angle);
    const dz = (slot, along) => z - slot * Math.sin(angle) + along * Math.cos(angle);
    const mid = base + height / 2;
    for (const offset of [0.003, height - 0.003])
      box(x, base + offset, z, width, 0.006, depth, cloth, 1, 0, angle);
    box(x, mid, z, width - 0.013, height - 0.011, depth - 0.015, 0xe2c9a5, 6, 0, angle);
    const side = spine * (depth / 2 - 0.006);
    box(dx(0, side), mid, dz(0, side), width, height, 0.013, cloth, 1, 0, angle);
    if (spine > 0)
      for (const offset of [-0.426, -0.401, 0.401, 0.426]) {
        box(
          dx(offset * width, side + 0.007),
          mid,
          dz(offset * width, side + 0.007),
          0.003,
          height - 0.004,
          0.002,
          0xd2aa6e,
          2,
          0,
          angle,
        );
      }
  }

  // Glazing, walnut screens and overhead beams.
  box(0, 4.685, -5.44, 24, 0.21, 11.6, 0x55463b);
  for (let i = -9; i <= 9; i++) box(i * 1.17, 4.56, -5.53, 0.046, 0.071, 11, 0x362a25);
  for (const x of [-10, -5.42, -2.1, 1.17, 5.86, 8.45, 10.4]) box(x, 2.32, -11, 0.095, 4.64, 0.142, iron, 2);
  for (const y of [0.014, 4.18, 4.51]) box(0, y, -11, 24, y < 0.1 ? 0.028 : 0.082, 0.14, iron, 2);
  for (const side of [-11.9, 11.9]) {
    for (const z of [-11, -8.4, -5.8, -3.2, -0.6]) box(side, 2.32, z, 0.15, 4.64, 0.13, iron, 2);
    for (const y of [0.014, 4.18, 4.51]) box(side, y, -5.5, 0.14, y < 0.1 ? 0.028 : 0.082, 11, iron, 2);
  }
  for (const [start, end] of [
    [-9, -5.1],
    [1.28, 4.4],
    [8.3, 11.94],
  ]) {
    for (let x = start; x < end + 0.01; x += 0.26) box(x, 2.3, -10.62, 0.054, 4.6, 0.16, oak, 1, 0, -0.26);
  }
  for (let i = 0; i < 16; i++) box(0, 4.54, -10.93 + 0.114 * i, 24, 0.088, 0.084, wood);
  box(0, 4.512, -9.07, 24, 0.024, 0.036, 0xffd798, 3);
  // Reading nook.
  lounge(4.42, -5.74, -0.96, 0xa6653d);
  lounge(2.37, -5.87, 1.31, 0x81462c);
  disk(3.25, 0.031, -4.91, 0.29, 0.056, brass, 2);
  disk(3.25, 0.255, -4.91, 0.076, 0.44, brass, 2);
  disk(3.25, 0.167, -4.91, 0.29, 0.24, brass, 2, new T.CylinderGeometry(0.26, 1, 1, 40));
  disk(3.25, 0.49, -4.91, 0.732, 0.048, brass, 2);
  disk(3.25, 0.473, -4.91, 0.734, 0.006, 0xdeac6b, 2);
  disk(3.25, 0.52, -4.91, 0.727, 0.027, 0x5a4033, 4);
  disk(3.007, 0.687, -4.89, 0.084, 0.31, brass, 2);
  disk(3.007, 0.547, -4.89, 0.086, 0.014, 0xb88a53, 2);
  disk(3.007, 0.845, -4.89, 0.052, 0.042, 0xac7b44, 2);
  disk(3.007, 0.867, -4.89, 0.055, 0.006, 0xd9a775, 2);
  disk(3.007, 0.8705, -4.89, 0.047, 0.002, 0x241809);
  plant(3.007, 0.856, -4.89, 0.83);
  for (let i = 0; i < 3; i++)
    volume(
      3.536,
      0.5335 + 0.051 * i,
      -4.99,
      0.38,
      0.245,
      0.051,
      0.72 + i * 0.18,
      [iron, wood, oak][i],
      i === 1 ? 1 : -1,
    );
  // Workbench and angled drawing lamp beside the far window.
  place(-3.74, -7.17, 0.35);
  for (const x of [-1.21, 1.21]) {
    for (const d of [-1, 1]) rod(new V(x, 0.0, 0.42 * d), new V(x, 0.81, 0.18 * d), 0.025, iron, 2);
    box(x, 0.208, 0, 0.044, 0.064, 0.702, wood);
  }
  box(0, 0.785, 0, 2.85, 0.091, 0.88, oak, 4);
  box(0, 0.753, 0, 2.89, 0.018, 0.898, wood);
  const { x, y, z, tilt, keys } = notebook;
  // Laptop deck, dark rubber feet, trackpad reveal, keyboard well, hinge.
  plate(x, 0.833, 0.091, 0.725, 0.451, 0.005, 0.024, 0x1c1b1a, 1);
  plate(x, 0.847, 0.091, 0.756, 0.49, 0.024, 0.024, 0xd8d7d4, 5);
  plate(x, 0.859, 0.232, 0.286, 0.155, 0.001, 0.012, 0x625b57, 1);
  plate(x, 0.8596, 0.232, 0.281, 0.15, 0.001, 0.011, 0xb5b3ac, 5);
  plate(x, 0.859, 0.009, keys[0] + 0.005, keys[1] + 0.006, 0.003, 0.011, 0x1a1a1a, 1);
  rod(new V(x - 0.274, 0.862, -0.143), new V(x + 0.274, 0.862, -0.143), 0.01, 0x2d2c2c, 2);
  plate(x, y, z, 0.737, 0.444, 0.016, 0.019, 0xc5c5c2, 5, tilt);
  plate(x, y + 0.0018, z + 0.008, 0.737, 0.444, 0.003, 0.019, 0x131519, 1, tilt);
  const lens = new V(0, 0.209, 0.0106).applyAxisAngle(new V(1, 0, 0), tilt);
  rod(new V(x, y + lens.y, z + lens.z), new V(x, y + lens.y, z + lens.z + 0.001), 0.0052, 0x234052, 2);
  const shades = [0x243144, 0x9a4d2e, 0x254745, 0xb99068];
  for (let i = 0; i < 4; i++)
    volume(-0.476, 0.8305 + i * 0.049, 0.016, 0.35, 0.269, 0.049, -0.093 * i, shades[i], i === 2 ? -1 : 1);
  disk(-1.09, 0.847, 0.04, 0.161, 0.038, iron);
  disk(-1.09, 0.862, 0.04, 0.162, 0.006, brass, 2);
  disk(-1.09, 0.884, 0.04, 0.039, 0.044, 0xad8553, 2);
  // Pivoting task light with visible pins at its articulated elbows.
  const hinges = [new V(-1.09, 0.882, 0.04), new V(-1.34, 1.45, 0.04), new V(-0.799, 1.679, 0.04)];
  for (let i = 0; i < hinges.length; i++) {
    const a = hinges[i];
    if (i > 0)
      for (const dz of [-0.017, 0.017]) {
        const offset = new V(0, 0, dz);
        rod(hinges[i - 1].clone().add(offset), a.clone().add(offset), 0.011, brass, 2);
      }
    rod(new V(a.x, a.y, 0.011), new V(a.x, a.y, 0.069), 0.034, iron, 2);
    rod(new V(a.x, a.y, 0.069), new V(a.x, a.y, 0.076), 0.023, brass, 2);
    rod(new V(a.x, a.y, 0.076), new V(a.x, a.y, 0.08), 0.008, iron, 2);
  }
  // Build the shade and its rim on a common axis to keep the luminous
  // diffuser flush, including when looking edge-on across the lake.
  const pivot = hinges[2];
  const axis = new V(0.56, -0.794, 0.238).normalize();
  const at = (d) => pivot.clone().addScaledVector(axis, d);
  rod(pivot, at(0.205), 0.211, iron, 1, new T.CylinderGeometry(1, 0.25, 1, 48));
  rod(at(0.201), at(0.211), 0.214, brass, 2, diskShape);
  rod(at(0.211), at(0.213), 0.206, 0xffdeb0, 3, diskShape);
  place(0, 0, 0);
  disk(-5.05, 0.337, -9.6, 0.416, 0.674, 0x9f8168, 1, new T.CylinderGeometry(1, 0.746, 1, 48));
  disk(-5.05, 0.679, -9.6, 0.416, 0.017, 0xa88c72);
  disk(-5.05, 0.689, -9.6, 0.384, 0.004, 0x3d2f21);
  plant(-5.05, 0.65, -9.6, 3.162);
  const shadowMapStudio = { value: bakeLight(positions, indices) };
  box(0, -0.06, -5.57, 24, 0.12, 11.14, 0x999999, 0);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('finish', new T.Float32BufferAttribute(finishes, 4));
  geometry.setIndex(indices);
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      defines: { INTERIOR: 1 },
      uniforms: { shadowMapStudio },
      side: T.DoubleSide,
      vertexShader,
      fragmentShader: interior,
    }),
  );
}

export function createLakeside() {
  const object = new T.Group();
  object.userData.notebook = notebook;
  const time = { value: 0 };
  const panorama = new T.Mesh(
    new T.BoxGeometry(48, 42, 46),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { time },
      vertexShader,
      fragmentShader: lake,
    }),
  );
  panorama.renderOrder = 2;
  object.add(studio(), panorama);
  return {
    object,
    update(t) {
      time.value = t;
    },
  };
}
