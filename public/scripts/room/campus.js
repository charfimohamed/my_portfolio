import * as T from '/vendor/three180/three.module.min.js';

// An open courtyard. An undulating elliptical canopy, the curtain wall behind it
// and the light projected on the pavement all use the same plan.
const plan = new T.Vector4(0.15, -16.1, 8.1, 10.5);
const vertexShader = `
  varying vec3 v, eye;
  varying vec2 st;
  void main(){
    v=position;
    st=uv;
    eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const shared = `
  varying vec3 v, eye;
  varying vec2 st;
  uniform vec4 plan;
  float hash(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float grain(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
  vec2 seam(vec2 p){
    vec2 dd=max(fwidth(p),vec2(.0001));
    return (1.-smoothstep(vec2(.001),dd*.72+.0025,abs(fract(p+.5)-.5)))*min(vec2(1.),.0065/dd);
  }
  float stone(vec2 p) {
    // Filter the grain in world space as the paving recedes. Subpixel
    // flecks would otherwise sparkle during the lateral camera move.
    float footprint=max(fwidth(p.x),fwidth(p.y));
    float fleck=mix(noise(p*107.),.5,smoothstep(.004,.016,footprint));
    float fine=(noise(p*32.)-.5)*(1.-smoothstep(.015,.05,footprint));
    float pores=smoothstep(.86,.96,fleck);
    return ((noise(p*1.6)-.5)*.037+(noise(p*8.)-.5)*.026+
           fine*.047+(fleck-.5)*.055-.08*pores)*.7+.025*grain();
  }
  float occlusion(vec2 p){
    return length((p-plan.xy)/plan.zw);
  }
  vec3 sky(vec3 d){
    float h=max(0.,d.y);
    vec3 col=mix(vec3(.577,.648,.702),vec3(.119,.235,.37),1.-exp(-3.9*h));
    // Thin cloud streaks and a warm edge towards the same sun as the letters.
    vec2 p=d.xz/(h+.09)*vec2(1.3,5.7);
    p.y+=noise(p*.35)*1.38;
    float haze=(noise(p*.45)+noise(p*.97)*.5+noise(p*2.3)*.29+noise(p*4.2)*.15)*.52;
    float disc=max(0.,dot(d,normalize(vec3(.92,1.,-1.))));
    col+=vec3(1.,.905,.775)*(.18*pow(disc,5.)+.24*pow(disc,38.));
    return col+vec3(1.,.96,.92)*(.16*smoothstep(.49,.91,haze)*smoothstep(.03,.2,h)+.014*grain());
  }
`;

const roof = `
 void main() {
   vec2 p=v.xz-plan.xy;
   vec2 n=normalize(-p/(plan.zw*plan.zw));
   float direct=smoothstep(-.08,.85,dot(n,vec2(.96,-.28)));
   float span=st.x*8.7;
   float row=st.y;
   vec2 surface=vec2(span,row);
   vec3 c=mix(vec3(.62,.6,.58),vec3(.995,.955,.895),sqrt(direct));
   vec2 joint=seam(vec2(span/2.26,row/1.05));
   c-=joint.x*.116+joint.y*.096;
   c+=.011*hash(floor(vec2(span/2.26,row/1.05)));
   c+=.014*(noise(surface*vec2(40.,.3))-.5);
   vec2 tie=abs(fract(surface/vec2(2.26,1.05))-vec2(.5));
   float plug=length((tie-vec2(.406,.33))*vec2(2.26,1.05));
   c-=.19*(1.-smoothstep(.011,.019+fwidth(plug),plug))*min(1.,.02/fwidth(plug));
   c+=.064*(1.-smoothstep(0.,.035,row));
   c-=.092*exp(-row*23.);
   c+=stone(surface);
   gl_FragColor=vec4(c,1.);
 }`;
// Butt-jointed low-iron glass along the inner edge of the roof walk.
// Use the arc length for the glass seams so they follow the rising roof.
const balustrade = `
 void main(){
   vec3 D=normalize(v-eye);
   vec3 N=normalize(cross(dFdx(v),dFdy(v)));
   vec3 R=reflect(D,N);
   float fresnel=pow(1.-abs(dot(N,D)),3.);
   float joint=abs(fract(st.x+.5)-.5);
   float jointAA=max(.003,fwidth(st.x));
   float seam=(1.-smoothstep(.001,jointAA+.002,joint))*min(1.,.007/jointAA);
   float pixel=max(fwidth(st.y),.002);
   float rail=smoothstep(.957-pixel,.957+pixel,st.y);
   float base=1.-smoothstep(.035-pixel,.035+pixel,st.y);
   float lit=max(0.,dot(N,normalize(vec3(.92,1.,-1.))));
   vec3 reflection=mix(vec3(.57,.63,.695),vec3(.8,.86,.91),smoothstep(-.18,.15,R.y));
   vec3 c=mix(reflection,vec3(.21,.33,.365),seam);
   vec3 metal=vec3(.25,.29,.31)+.32*lit+.38*smoothstep(.977-pixel,.977+pixel,st.y);
   c=mix(c,metal,rail);
   c=mix(c,vec3(.29,.303,.314)+.28*lit,base);
   gl_FragColor=vec4(c,.092+.27*fresnel+.52*seam+.89*max(base,rail));
 }`;
const soffit = `
 void main(){
   float r=occlusion(v.xz);
   float band=exp(-9.*max(0.,r-1.));
   vec3 c=mix(vec3(.286,.255,.225),vec3(.589,.55,.50),band);
   vec2 board=seam(vec2(st.x*4.,st.y*.97));
   c-=board.x*.1+board.y*.065;
   c+=stone(v.xz)*.84+.022*noise(v.xz*.47);
   gl_FragColor=vec4(c,1.);
 }`;
const windows = `
 void main(){
   vec3 d=normalize(v-eye);
   vec3 N=normalize(cross(dFdx(v),dFdy(v)));
   vec3 r=reflect(d,N);

   // Ray-intersect the opposite side of the courtyard for the reflection.
   // The seams in the bent wall break it into individually oriented panes.
   vec2 scale=plan.zw+1.28;
   vec2 p=(v.xz-plan.xy)/scale;
   vec2 incidence=r.xz/scale;
   float span=-2.*dot(p,incidence)/dot(incidence,incidence);
   vec2 back=p+incidence*span;
   
   float h=v.y+r.y*span;
   float angle=atan(-back.y,-back.x);
   float crown=2.91+4.6*pow(max(.0,.5-.5*sin(angle+.4)),3.);
   float opening=smoothstep(crown-.05,crown+.05,h);
   float frame=1.-smoothstep(.016,.052,abs(fract(6.9*angle)-.5));
   vec3 reflected=mix(vec3(.11,.127,.13),vec3(.076,.08,.086),frame);
   vec3 bounce=mix(vec3(.36,.34,.305),vec3(.986,.92,.803),smoothstep(.5,.9,back.x+.36));
   reflected=mix(reflected,bounce,smoothstep(crown-1.1,crown-1.,h));
   reflected=mix(reflected,vec3(.58,.68,.775)-.29*r.y,opening);
   vec2 hit=v.xz-r.xz*v.y/min(-.002,r.y);
   float sun=1.-smoothstep(.95,1.05,occlusion(hit+vec2(6.2,-6.8)));
   vec3 floorReflection=mix(vec3(.355,.36,.365),vec3(.91,.865,.784),sun);
   reflected=mix(floorReflection,reflected,smoothstep(-.065,.1,h));

   // Shelving, a row of columns and fine strip lights set behind the glass.
   vec3 inner=v+d*(3.4/max(.22,abs(dot(d,N))));
   float rack=length(inner.xz-plan.xy);
   float col=1.-smoothstep(.035,.054,abs(fract(rack*.77)-.5));
   float strip=1.-smoothstep(.005,.027,abs(fract(rack*1.67)-.5));
   float lines=1.-smoothstep(.035,.075,abs(fract(inner.y*3.)-.5));
   float lit=smoothstep(1.7,2.5,inner.y)*strip;
   float interior=.078+.027*sin(rack*4.)-.043*col+.1*lit;
   interior+=.021*lines*(1.-smoothstep(1.35,1.4,inner.y))*step(.0,inner.y);
   float fres=pow(1.-abs(dot(d,N)),3.);
   vec3 c=reflected*(.36+.42*fres)+vec3(1.,.87,.74)*interior*(1.-fres);
   c+=.027*hash(floor(vec2(st.x,5.)));
   c+=vec3(.10,.13,.15)*smoothstep(1.68,2.21,h);
   // Narrow reflected light at each insulated pane edge and a warm band
   // from the recessed luminaires above the reading area.
   float border=abs(fract(st.x+.5)-.5);
   c+=vec3(.096,.12,.133)*exp(-border*29.)*smoothstep(.3,1.1,v.y);
   float lightBand=abs(st.y-.32);
   c+=vec3(1.,.78,.54)*(.22*exp(-lightBand*109.)+.037*exp(-lightBand*5.));
   c*=1.-.37*exp(-st.y*8.);
   c*=.46+.54*(1.-exp(-max(0.,st.y)*5.));
   float sill=1.-smoothstep(.03,.056,v.y);
   c=mix(c,vec3(.054,.051,.045),sill);
   c+=.18*(1.-smoothstep(.002,.013,abs(v.y-.045)));
   gl_FragColor=vec4(c+.019*grain(),1.);
 }`;
const returns = `
 void main(){
   vec2 p=st;
   float corner=smoothstep(.0,.36,p.x)*smoothstep(.0,.28,p.y)*smoothstep(.0,.24,v.y);
   float afternoon=.21+.43*smoothstep(.0,3.,p.x+.73*v.y-2.95);
   vec2 joint=seam(p/vec2(1.8,2.2));
   vec3 colour=vec3(1.,.948,.881)*afternoon*(.65+.35*corner);
   colour+=stone(p)*.83-.11*(joint.x+joint.y);
   gl_FragColor=vec4(colour,1.);
 }`;
const ground = `
 void main(){
   vec2 p=v.xz;
   vec2 q=p+vec2(6.2,-6.8);
   float sun=1.-smoothstep(.997,1.006,occlusion(q));
   float wall=length((p-plan.xy)/(plan.zw+1.28))*smoothstep(4.,12.,-p.y);
   sun*=1.-smoothstep(.89,.958,wall);
   float indirect=1.-.75*exp(-10.*max(.0,1.-wall))-.25*exp(-128.*max(.0,1.-wall));
   vec2 joints=seam(p*vec2(.72,.93));
   vec3 colour=mix(vec3(.359,.352,.341),vec3(.905,.855,.792),sun);
   colour*=.31+.69*indirect;
   colour+=.039*exp(-dot(p-vec2(-1.,-10.),p-vec2(-1.,-10.))*.019);
   colour-=.13*(joints.x+joints.y);
   colour+=.049*dot(seam((p-.008)*vec2(.72,.93)),vec2(1.));
   colour+=vec3(.066,.057,.042)*sun*pow(1.-abs(normalize(eye-v).y),5.);
   colour+=stone(p);
   colour+=.02*hash(floor(p*vec2(.72,.93)));
   gl_FragColor=vec4(colour,1.);
 }`;

// A parametrically swept ruled surface. The glass can be more coarsely
// subdivided than the cast shell so each pane has its own reflection.
function ribbon(segmentCount, start, end, profile) {
  const points = [],
    uv = [],
    indices = [];
  for (let i = 0; i <= segmentCount; i++) {
    const u = start + ((end - start) * i) / segmentCount;
    for (let k = 0; k < 2; k++) {
      const [x, y, z, s, t] = profile(u, k, i);
      points.push(x, y, z);
      uv.push(s, t);
    }
    const j = i * 2;
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(indices);
  return geom;
}

function canopy(a, offset = 0) {
  return [
    plan.x - (plan.z + offset) * Math.cos(a),
    2.91 + 4.6 * ((1 - Math.sin(a + 0.4)) * 0.5) ** 3,
    plan.y - (plan.w + offset) * Math.sin(a),
  ];
}

// Small figures along the roof walk give the atrium a human scale. Each shoe
// plants for half a stride. Solve the knee from the planted ankle and the hip.
function pedestrians(object) {
  const mesh = new T.SphereGeometry(1, 10, 7);
  const material = new T.MeshBasicMaterial();
  const scale = 0.8;
  const coats = [0x202126, 0x323535, 0x282522];
  const walkers = coats.map(() => {
    const body = new T.InstancedMesh(mesh, material, 21);
    body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 1.2);
    body.instanceMatrix.setUsage(T.DynamicDrawUsage);
    body.scale.setScalar(scale);
    object.add(body);
    return body;
  });
  const proxy = new T.Object3D();
  const colour = new T.Color();

  return function walk(t) {
    for (let i = 0; i < walkers.length; i++) {
      const body = walkers[i];
      const a = 0.11 + Math.PI * (t / 36 + (2 * i) / 3);
      const [x, y, z] = canopy(a, 0.61);
      body.position.set(x, y, z);
      body.rotation.y = Math.atan2((plan.w + 0.61) * Math.cos(a), (plan.z + 0.61) * Math.sin(a));
      // Approximate distance along the oval. The gait and the foot contact
      // follow the changing radius and incline of the walkway.
      const arc = 9.95 * a + 0.6 * Math.sin(2 * a);
      const phase = (Math.PI * arc) / (0.694 * scale);
      const grade =
        (-6.9 * ((1 - Math.sin(a + 0.4)) * 0.5) ** 2 * Math.cos(a + 0.4)) / (9.95 + 1.2 * Math.cos(2 * a));
      const swing = Math.sin(phase);
      const hip = 0.896 - 0.041 * Math.cos(phase * 2);
      let index = 0;
      const coat = coats[i];
      const slacks = 0x18191a,
        boot = 0x151314,
        skin = 0x875e49;
      function oval(x, y, z, w, h, d, angle, c) {
        proxy.position.set(x, y, z);
        proxy.scale.set(w, h, d);
        proxy.rotation.z = angle;
        proxy.updateMatrix();
        if (!body.userData.painted) body.setColorAt(index, colour.set(c));
        body.setMatrixAt(index++, proxy.matrix);
      }
      function limb(x, y, u, v, z, width, c) {
        const dx = u - x,
          dy = v - y;
        oval((x + u) * 0.5, (y + v) * 0.5, z, width, 0.61 * Math.hypot(dx, dy), width, Math.atan2(-dx, dy), c);
      }
      oval(0.026, hip + 0.258, 0, 0.145, 0.36, 0.212, -0.105, coat);
      oval(0.026, hip + 0.111, 0, 0.141, 0.203, 0.185, -0.094, coat);
      oval(-0.135, hip + 0.285, 0, 0.109, 0.246, 0.174, -0.188, 0x171716);
      oval(0.084, hip + 0.575, 0, 0.073, 0.106, 0.081, -0.102, skin);
      oval(0.132, hip + 0.697, 0, 0.098, 0.129, 0.092, -0.103, skin);
      oval(0.105, hip + 0.754, 0, 0.119, 0.104, 0.112, 0.114, boot);
      oval(0.044, hip + 0.69, 0, 0.068, 0.09, 0.103, -0.21, boot);
      for (let j = 0; j < 2; j++) {
        const dir = j ? 1 : -1;
        const depth = dir * 0.095;
        const stride = phase + j * Math.PI;
        const progress = (((stride / Math.PI) % 2) + 2) % 2;
        const f = progress - 1;
        const toe = progress < 1 ? 0.5 - progress : f + 0.5 * f * (1 - f) * (2 * f - 1) - 0.5;
        const ankleX = 0.694 * toe;
        const ankleY = 0.082 + grade * ankleX + (progress < 1 ? 0 : 0.139 * Math.sin(f * Math.PI));
        const d = Math.hypot(ankleX, ankleY - hip);
        const bend = Math.sqrt(Math.max(0, 0.447 ** 2 - 0.25 * d * d)) / d;
        const kneeX = ankleX * 0.5 + (hip - ankleY) * bend;
        const kneeY = (hip + ankleY) * 0.5 + ankleX * bend;
        limb(0, hip, kneeX, kneeY, depth, 0.095, slacks);
        limb(kneeX, kneeY, ankleX, ankleY, depth, 0.073, slacks);
        oval(kneeX, kneeY, depth, 0.078, 0.087, 0.078, 0, slacks);
        oval(
          ankleX + 0.048,
          ankleY - 0.031,
          depth,
          0.137,
          0.054,
          0.063,
          Math.atan(grade) + (progress < 1 ? 0 : -0.28 * Math.sin(f * Math.PI)),
          boot,
        );

        const elbowX = -0.045 - 0.35 * ankleX;
        const elbowY = hip + 0.238 + 0.026 * swing * swing;
        const cuffX = 0.074 - 0.67 * ankleX;
        const cuffY = hip - 0.007 - 0.088 * ankleX;
        limb(0.047, hip + 0.451, elbowX, elbowY, dir * 0.182, 0.075, coat);
        limb(elbowX, elbowY, cuffX, cuffY, dir * 0.197, 0.056, coat);
        oval(cuffX + 0.016, cuffY - 0.045, dir * 0.197, 0.037, 0.065, 0.033, 0.22, skin);
      }
      body.userData.painted = true;
      body.instanceMatrix.needsUpdate = true;
    }
  };
}

export function createCampus() {
  const object = new T.Group();
  object.scale.setScalar(1.2);
  object.position.set(-0.82, 0, -1.75);
  function add(geometry, fragment) {
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader: shared + fragment,
      uniforms: { plan: { value: plan } },
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(geometry, material);
    object.add(mesh);
    return mesh;
  }
  const cap = new T.SphereGeometry(75, 28, 14);
  add(cap, 'void main(){gl_FragColor=vec4(sky(normalize(v-eye)),1.);}');
  const a0 = -Math.PI / 2,
    a1 = a0 + Math.PI * 2;
  add(
    ribbon(222, a0, a1, (a, k) => {
      const [x, y, z] = canopy(a);
      return [x, y - k * 1.05, z, a, 1.05 * k];
    }),
    roof,
  );
  add(
    ribbon(222, a0, a1, (a, k) => {
      const [x, y, z] = canopy(a, k * 5.25);
      return [x, y - 1.05, z, a, k * 5.25];
    }),
    soffit,
  );
  add(
    ribbon(37, -0.76, 3.99, (a, k, i) => {
      const [x, y, z] = canopy(a, 1.28);
      return [x, k ? y - 0.93 : -0.34, z, i, k ? 0 : y - 0.59];
    }),
    windows,
  );

  // Recessed concrete returns close off the glazed facade at the entrance.
  for (const a of [-0.76, 3.99]) {
    add(
      ribbon(1, 0, 8, (t, k) => {
        const [x, y, z] = canopy(a, t + 1.28);
        return [x, k ? y - 0.97 : -0.34, z, t, k ? 0 : y - 0.63];
      }),
      returns,
    );
  }

  const mullions = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      vertexShader: `
      varying vec3 colour;
      void main(){
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        float sun=max(0.,dot(n,vec3(-.74,.0,.6)));
        colour=mix(vec3(.038,.036,.033),vec3(.55,.506,.452),sun*sun);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: 'varying vec3 colour;void main(){gl_FragColor=vec4(colour,1.);}',
    }),
    38,
  );
  const proxy = new T.Object3D();
  for (let i = 0; i < 38; i++) {
    const a = -0.76 + (i * 4.75) / 37;
    const [x, y, z] = canopy(a, 1.263);
    proxy.position.set(x, 0.5 * (y - 0.93), z);
    proxy.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
    proxy.scale.set(0.081, y - 0.93, 0.042);
    proxy.updateMatrix();
    mullions.setMatrixAt(i, proxy.matrix);
  }
  object.add(mullions);
  const plane = new T.PlaneGeometry(98, 100);
  plane.rotateX(-Math.PI / 2);
  add(plane, ground);
  const guard = add(
    ribbon(222, a0, a1, (a, k) => {
      const [x, y, z] = canopy(a, 0.062);
      return [x, y + k * 0.87, z, (a - a0) * 36 / (2 * Math.PI), k];
    }),
    balustrade,
  );
  guard.material.transparent = true;
  guard.material.depthWrite = false;
  guard.material.forceSinglePass = true;
  const walk = pedestrians(object);
  let previous;
  function update(time) {
    if (previous === time) return;
    previous = time;
    walk(time);
  }
  update(0);
  return { object, update };
}
