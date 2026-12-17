import * as T from '/vendor/three180/three.module.min.js';

// DTU Lyngby, Grønnegården. The glass hall, its pool and the concrete
// galleries share a local frame aligned with the long side of the hall.
// Colour values are in display space, as on the campus sign.
const utilities = `
  uniform float time;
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
  float seam(float t,float w) {
    float aa=fwidth(t)+.0001;
    return (1.-smoothstep(w*.5,w*.5+aa*.67,abs(fract(t+.5)-.5)))*min(1.,w/aa);
  }
  vec3 sky(vec3 d) {
    float y=max(.0,d.y);
    vec3 c=mix(vec3(.973,.946,.875),vec3(.26,.51,.754),1.-exp(-3.9*y));
    vec2 p=d.xz/(y+.047)*vec2(2.3,5.8);
    float cloud=.58*noise(p)+.27*noise(p*2.3)+.15*noise(p*6.);
    c+=vec3(.92,.90,.85)*(.28*smoothstep(.49,.94,cloud));
    float sun=max(0.,dot(d,normalize(vec3(.97,.76,-.9))));
    return c+vec3(1.,.76,.45)*(.14*pow(sun,6.)+.63*pow(sun,31.))+.013*grain();
  }
`;

const surfaces = `
  varying vec3 p, n, tint;
  varying float type;
  void main(){
    vec3 v=normalize(p-cameraPosition);
    vec3 r=reflect(v,n);
    float sun=max(0.,dot(n,normalize(vec3(.95,1.,-.55))));
    float f=pow(1.-abs(dot(v,n)),3.);
    vec3 c=tint*(.58+.14*n.y+sun*.54);
    float x=dot(p.xz,vec2(.9,.435));
    float depth=dot(p.xz-vec2(-1.,-26.),vec2(-.435,.9));
    if(n.x>.6)x=depth;
    vec2 wall=vec2(x,p.y);
    if(type<.5){
      // Light limestone cladding and its narrow vertical joints.
      float line=seam(x*.65,.007);
      c+=.054*(noise(wall*vec2(1.,4.))-.5)+.052*grain()-.106*line;
      c*=.68+.32*smoothstep(.01,.88,p.y);
      c+=.075*f;
      if(p.y>.26 && p.y<3.0 && abs(n.y)<.1) {
        c*=.57+.43*(1.-exp((p.y-3.)*1.62))*(1.-exp((.26-p.y)*8.));
      }
    }else if(type<1.5){
      // Fluted glass around the upper hall catches long vertical
      // reflections of the tree line on the other side of the water.
      float panel=x+r.z*3.;
      float ribs=x*11.;
      float profile=cos(6.283*ribs)*(1.-smoothstep(.3,.9,fwidth(ribs)));
      float trees=noise(vec2(panel*.47,r.y))*.135+noise(vec2(panel*1.7,r.y*5.))*.067;
      float edge=.088+trees+.034*noise(vec2(panel*7.,r.y*22.))+.017*profile;
      float reflectance=smoothstep(edge-.04,edge+.03,r.y);
      vec3 reflected=mix(vec3(.084,.127,.126),vec3(.38,.47,.54),reflectance);
      float side=smoothstep(.1,.9,n.x);
      c=mix(reflected,vec3(.10,.16,.185),.35);
      c=mix(c,vec3(.16,.20,.21)+.15*smoothstep(.21,.29,r.y+.014*profile+trees*.42),side*.54);
      c*=1.-.26*side;
      c+=.041*profile+.039*(hash(vec2(floor(ribs),2.))-.5)+.013*grain();
      c+=.059*f+.092*exp(-abs(p.y-3.08)*3.);
      c+=vec3(.65,.46,.24)*exp(-abs(p.y-7.67)*14.)*(.13+.81*exp(-abs(depth+3.28)*1.46));
      c-=.05*seam(x*.65,.012);
    }else if(type<2.5){
      // Office glazing. Lighting varies from one bay to the next.
      float bay=floor((x-.6)*.65);
      float lit=hash(vec2(bay,floor(p.y*.29)));
      float offices=noise(vec2(x*4.2, floor(p.y*.29)));
      float louvre=sin(p.y*54.)*(1.-smoothstep(.05,.16,fwidth(p.y)));
      float tree=noise(vec2(x*.35,r.y*4.))*.16+noise(vec2(x*1.6,r.y*12.))*.05;
      c=mix(vec3(.115,.15,.144),vec3(.37,.47,.55),smoothstep(tree+.014,tree+.036,r.y));
      if(lit>.54) {
        vec3 glow=vec3(.94,.66,.34)*(.7+.13*offices+.23*sin(x*3.6)+.096*louvre);
        c=mix(c,glow,.44+.21*smoothstep(.13,.25,r.y));
      }else{
        c+=vec3(.13,.13,.12)*offices*(.5+smoothstep(.0,.06,r.y));
      }
      c*=.72+.28*smoothstep(.08,.62,mod(p.y,3.74));
      c-=.088*exp(-abs(mod(p.y,3.74)-2.86)*3.8);
      c+=.036*grain()+.09*f;
      c-=.08*smoothstep(.3,.7,r.y);
    }else if(type<3.5){
      c=tint;
    }else if(type<4.5){
      c+=.09*f+.036*grain();
    }
    gl_FragColor=vec4(c,1.);
  }
`;

const plaza = `
  float shadeTree(vec2 a,vec2 root){
    vec2 m=a-root;
    vec2 d=vec2(-.66,.75);
    float along=clamp(dot(m,d),0.,1.81);
    float contact=.62*exp(-length(m)*1.8);
    float branch=1.-smoothstep(.07,.16+along*.06,distance(m,d*along));
    return max(contact,.48*branch);
  }
  varying vec3 p;
  void main(){
    vec2 a=p.xz;
    vec2 uv=mat2(.9,-.435,.435,.9)*(a-vec2(-1.,-26.));
    vec3 d=normalize(p-cameraPosition);
    vec3 c;
    if(uv.y < 4.8 && uv.y>-.4) {
      // Restrict the rippled reflection to the narrow pool.
      vec2 water=a*vec2(4.,25.);
      float ripple=noise(water+time*.61)-.5;
      float lamp=sin(uv.x*2.03+ripple*.55);
      c=mix(vec3(.143,.17,.175),vec3(.574,.437,.28),smoothstep(.05,.31,lamp+ripple*.26));
      c+=.16*ripple+.044*grain();
    }else{
      vec2 slabs=uv/vec2(1.23,.81);
      float joint=max(seam(slabs.x,.006),seam(slabs.y,.009));
      c=vec3(.827,.786,.705)-.19*joint+.047*(hash(floor(slabs))-.5);
      c+=.045*(noise(a*9.)-.5)+.044*(noise(a*1.5)-.5)+.044*grain();
      float lawn=smoothstep(6.36,6.39,uv.y)*(1.-smoothstep(9.08,9.11,uv.y));
      if(uv.y<-.4) c*=.61+.13*noise(a*.41);
      lawn=max(lawn,smoothstep(16.55,16.59,uv.y+grain()*.045));
      float contact=max(shadeTree(a,vec2(-7.46,-19.47)),shadeTree(a,vec2(2.93,-15.14)));
      contact=max(contact,shadeTree(a,vec2(7.66,-13.)));

      contact=max(contact,shadeTree(a,vec2(-13.2,-22.12)));
      vec3 green=mix(vec3(.336,.421,.168),vec3(.545,.578,.25),noise(a*1.5))+.158*grain()+.105*(noise(a*13.)-.5);
      c=mix(c,green,lawn);
      c*=1.-contact;
      c-=.044*exp(-abs(uv.y-9.1)*14.);
      float occlusion=exp(-abs(uv.y-5.16)*3.);
      float shadow=noise(a*.88)+.55*noise(a*4.6)+.29*noise(a*12.);
      float crown=max(1.-smoothstep(.86,3.06,distance(a,vec2(-.3,-11.7))),
                      1.-smoothstep(1.8,4.85,distance(a,vec2(4.2,-15.))));
      crown=max(crown,1.-smoothstep(.96,4.26,distance(a,vec2(-10.,-16.7))));
      float shade=smoothstep(.64,1.14,shadow)*crown;
      c*=1.-vec3(.41,.35,.26)*shade-.28*occlusion;
      c+=.046*(1.-smoothstep(.0,.15,-d.y));
    }
    gl_FragColor=vec4(c,1.);
  }
`;

// Low-branching magnolias. Flower clusters share one indexed canopy,
// while bark and branches use the same draw as the rest of the structure.
function magnolia(x, z, scale, random, beam, foliage) {
  const base = new T.Vector3(x, 0, z);
  function branch(start, vector, radius, depth) {
    const end = start.clone().add(vector);
    beam(start, end, radius, 0x5f4e3c);
    if (depth > 0) {
      const theta = random() * 6.28;
      for (let i = 0; i < 3; i++) {
        const a = theta + i * 2.094 + random() * 0.5;
        const direction = new T.Vector3(Math.sin(a), random() * 1.38 - 0.14, Math.cos(a));
        direction.addScaledVector(vector.clone().normalize(), i === 0 ? 1.65 : 0.61);
        branch(end, direction.setLength(vector.length() * (0.6 + random() * 0.22)), radius * 0.49, depth - 1);
      }
    } else {
      for (let i = 0; i < 33; i++) {
        const t = random();
        const xx = end.x - vector.x * t + (random() - 0.5) * 0.36;
        const yy = end.y - vector.y * t + (random() - 0.5) * 0.29;
        const zz = end.z - vector.z * t + (random() - 0.5) * 0.29;
        const sun = Math.min(1, 0.64 + (yy / scale) * 0.082 + 0.18 * (random() - 0.5));
        const petal = random() > 0.31;
        const color = petal ? [sun, sun * 0.968, sun * 0.922] : [sun * 0.48, sun * 0.58, sun * 0.245];
        const size = scale * (0.014 + random() * 0.041);
        const angle = random() * Math.PI;
        const dx = Math.cos(angle) * size,
          dy = Math.sin(angle) * size;
        foliage.xyz.push(
          xx - dx * 0.66,
          yy - dy * 0.66,
          zz,
          xx + dy * 0.52,
          yy - dx * 0.52,
          zz,
          xx + dx,
          yy + dy,
          zz,
          xx - dy * 0.52,
          yy + dx * 0.52,
          zz,
        );
        const k = foliage.xyz.length / 3 - 4;
        foliage.triangles.push(k, k + 1, k + 2, k, k + 2, k + 3);
        for (let j = 0; j < 4; j++) foliage.rgb.push(...color);
      }
    }
  }
  const root = new T.Vector3(0.052, 0.83 * scale, -0.04);
  beam(base, base.clone().add(root), 0.23 * scale, 0x534130);
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05;
    const s = scale * (0.68 + random() * 0.91);
    const vec = new T.Vector3(Math.cos(angle) * s * 0.69, s, Math.sin(angle) * s * 0.69);
    branch(base.clone().add(root), vec, 0.115 * scale, 3);
  }
}

export function createLyngby() {
  const object = new T.Group();
  const time = { value: 0 };
  const boxes = [];
  const dummy = new T.Object3D();
  const center = new T.Vector3(-1, 0, -26);
  const yaw = -0.45;
  const up = new T.Vector3(0, 1, 0);
  let seed = 101;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function add(geometry, vertexShader, fragmentShader, options) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: { time },
        vertexShader,
        fragmentShader: utilities + fragmentShader,
        ...options,
      }),
    );
    object.add(mesh);
    return mesh;
  }
  const groundVertex = `
    varying vec3 p;
    void main(){
      p=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`;
  add(
    new T.SphereGeometry(85, 36, 20),
    groundVertex,
    `
    varying vec3 p;
    void main(){gl_FragColor=vec4(sky(normalize(p-cameraPosition)),1.);}`,
    { side: T.BackSide },
  );
  add(new T.PlaneGeometry(112, 110).rotateX(-Math.PI / 2).translate(0, 0, -18), groundVertex, plaza);

  function push(hex, kind) {
    dummy.updateMatrix();
    boxes.push({ matrix: dummy.matrix.clone(), color: new T.Color(hex).convertLinearToSRGB(), kind });
  }
  function box(x, y, z, w, h, d, color, kind = 0) {
    dummy.position.set(x, y, z).applyAxisAngle(up, yaw).add(center);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(w, h, d);
    push(color, kind);
  }
  const branches = [];
  function beam(a, b, w, color) {
    dummy.position.addVectors(a, b).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    dummy.scale.set(w, a.distanceTo(b) + w * 0.25, w);
    dummy.updateMatrix();
    branches.push({ matrix: dummy.matrix.clone(), color: new T.Color(color).convertLinearToSRGB(), kind: 6 });
  }

  const stone = 0xd6d2c4,
    slate = 0x303439,
    glass = 0x293741;
  // Upper volume and aluminium flashings.
  box(-12, 5.36, -7.5, 24, 4.66, 15, glass, 1);
  box(-12, 7.73, -7.5, 24.06, 0.092, 15.06, slate, 4);
  box(-12, 3.035, -7.5, 24.08, 0.066, 15.08, slate, 4);
  box(-12, 2.92, -7.5, 23.95, 0.16, 14.95, 0xb38a58, 3);
  box(-12, 0.13, -7.5, 24, 0.26, 15, stone);
  box(-12, 0.265, -7.5, 23.9, 0.035, 14.9, 0x815034, 3);
  box(-12, 1.48, -14.65, 24, 2.81, 0.14, 0x976443, 5);
  for (let i = 0; i < 9; i++) {
    box(-i * 3, 1.58, -0.18, 0.275, 2.87, 0.42, stone);
    if (i < 6) box(-0.16, 1.58, -i * 3, 0.32, 2.87, 0.32, stone);
  }
  for (let i = 0; i < 12; i++) {
    box(-1 - i * 2, 2.82, -7.45, 0.047, 0.044, 14.8, 0xfff5c6, 3);
    box(-12, 2.81, -0.33 - i * 1.2, 23.78, 0.055, 0.065, 0xffda8f, 3);
    box(-0.02, 1.48, -0.23 - i * 1.22, 0.056, 2.71, 0.048, slate, 4);
  }
  for (let i = 0; i < 16; i++) box(-0.74 - i * 1.5, 1.48, -0.07, 0.042, 2.71, 0.06, slate, 4);

  // Rows of chairs are visible through the glass below the fluted shell.
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 29; i++) {
      const x = -1 - i * 0.78,
        z = -1.25 - j * 1.14;
      box(x, 0.75, z, 0.51, 0.073, 0.51, 0x614033, 4);
      box(x, 0.956, z - 0.24, 0.51, 0.39, 0.05, 0x886454, 4);
      for (const side of [-1, 1]) box(x + side * 0.206, 0.52, z, 0.038, 0.5, 0.34, slate, 4);
    }
  }
  // The gallery wrapping the courtyard, recessed windows and projecting
  // concrete spandrels. The main public entrance is beyond the far corner.
  for (let floor = 0; floor < 2; floor++) {
    const y = 3.74 * floor;
    box(0, y + 1.73, -15.49, 99, 3.51, 0.45, glass, 2);
    box(0, y + 3.43, -15.03, 99, 1.1, 1.32, stone);
    for (let j = -29; j < 30; j++) {
      box(j * 1.54, y + 1.46, -15.13, 0.14, 3, 0.48, slate, 4);
      if (j % 2 === 0) box(j * 1.54, y + 2.97, -14.32, 0.24, 0.47, 0.21, 0xa29c8d);
      if (j % 5 === 2) box(j * 1.54 - 0.77, y + 2.68, -15.23, 1.27, 0.085, 0.09, 0xffd286, 3);
    }
  }
  // Bench, kerb, pond and lawn borders.
  box(0, 0.055, 4.78, 94, 0.11, 0.22, stone);
  box(0, 0.49, 5.03, 70, 0.145, 0.58, 0xada697);
  for (let j = -13; j < 14; j++) box(j * 2.62, 0.24, 5.03, 0.235, 0.48, 0.38, stone);
  box(0, 0.011, 6.35, 94, 0.022, 0.08, slate);
  box(0, 0.011, 9.1, 94, 0.022, 0.08, slate);
  for (const x of [2.9, 5.87]) {
    box(x, 0.985, -9, 0.053, 1.89, 0.053, stone);
    box(x, 0.985, -6, 0.053, 1.89, 0.053, stone);
    box(x, 1.42, -8, 0.052, 0.052, 11, stone);
  }
  box(4.38, 0.265, -8.49, 3.15, 0.38, 12.98, stone);
  for (let j = 1; j <= 3; j++) {
    box(4.38, 0.365 - j * 0.11, -2.2 + j * 0.36, 3.13, 0.13, 0.39, stone);
  }
  for (const x of [2.9, 5.87]) {
    box(x, 0.985, -2.51, 0.053, 1.89, 0.053, stone);
    box(x, 0.985, -13.51, 0.053, 1.89, 0.053, stone);
    box(x, 1.02, -8, 0.042, 0.042, 11, stone);
  }
  box(4.38, 0.26, 1.7, 1.46, 0.52, 1.46, 0x92765a);
  box(4.38, 0.524, 1.7, 1.31, 0.017, 1.31, 0x4e4335);

  // A few dozen narrow arcs provide the shallow jet in the reflecting pool.
  const drops = [];
  for (let i = 0; i < 90; i++) drops.push(random(), random(), random());
  const spray = new T.BufferGeometry();
  spray.setAttribute('position', new T.Float32BufferAttribute(drops, 3));
  const fountain = new T.Points(
    spray,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time },
      vertexShader: `
      uniform float time;
      varying float glint;
      void main(){
        float u=fract(position.x+time*1.35);
        float radius=.029+.225*u*position.y;
        float theta=6.283*position.z;
        vec3 droplet=vec3(radius*cos(theta),3.7*u*(1.-u)*(1.-.52*position.y),radius*sin(theta));
        glint=.37+.23*sin(position.x*90.+time*9.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(droplet,1.);
        gl_PointSize=1.2+1.3*position.y;
      }`,
      fragmentShader: `
      varying float glint;
      void main(){
        gl_FragColor=vec4(1.,.986,.94,glint);
      }`,
    }),
  );
  fountain.position.set(4.38, 0.54, 1.7).applyAxisAngle(up, yaw).add(center);
  object.add(fountain);

  const foliage = { xyz: [], rgb: [], triangles: [] };
  magnolia(-7.46, -19.47, 1.13, random, beam, foliage);
  magnolia(2.93, -15.14, 1.03, random, beam, foliage);
  magnolia(-13.2, -22.12, 1.23, random, beam, foliage);
  magnolia(7.66, -13, 1.24, random, beam, foliage);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(foliage.xyz, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(foliage.rgb, 3));
  geometry.setIndex(foliage.triangles);
  add(
    geometry,
    `
    uniform float time;
    attribute vec3 color;
    varying vec3 hue;
    void main(){
      hue=color;
      vec3 p=position;
      p.x+=.031*sin(p.y*3.+p.z*2.+time*1.37);
      p.y+=.019*cos(p.x*6.+p.z*.26+time*1.84);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    `
    varying vec3 hue;
    void main(){gl_FragColor=vec4(hue,1.);}`,
    { side: T.DoubleSide },
  );

  const material = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      attribute float kind;
      varying float type;
      varying vec3 p, n, tint;
      void main(){
        type=kind;
        tint=instanceColor;
        p=(instanceMatrix*vec4(position,1.)).xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: utilities + surfaces,
  });
  function batch(shape, parts) {
    shape.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(parts.map((b) => b.kind)), 1));
    const instances = new T.InstancedMesh(shape, material, parts.length);
    parts.forEach(({ matrix, color }, i) => {
      instances.setMatrixAt(i, matrix);
      instances.setColorAt(i, color);
    });
    object.add(instances);
  }
  batch(new T.BoxGeometry(), boxes);
  batch(new T.CylinderGeometry(0.34, 0.55, 1, 6, 1, true), branches);

  // Reflections on ground-floor glazing soften only the hall interior.
  const pane = new T.PlaneGeometry(24, 2.74);
  const windows = add(
    pane,
    `
    varying vec3 p, n;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      n=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    `
    varying vec3 p,n;
    void main(){
      vec3 d=normalize(p-cameraPosition);
      vec3 r=reflect(d,n);
      float fresnel=pow(1.-abs(dot(n,d)),3.);
      float x=dot(p.xz,vec2(.9,.435));
      float shade=noise(vec2(x*.6,r.y*18.))+.48*noise(vec2(x*3.2,r.y*76.));
      float leaves=smoothstep(.12,.16,r.y+.116*shade);
      vec3 c=mix(vec3(.156,.183,.135),vec3(.56,.58,.55),leaves);
      c+=.061*grain()+.17*smoothstep(.85,1.32,shade);
      gl_FragColor=vec4(c,.31+.34*fresnel+.13*leaves);
    }`,
    { transparent: true, depthWrite: false },
  );
  windows.rotation.y = yaw;
  windows.position.set(-12, 1.57, -0.048).applyAxisAngle(up, yaw).add(center);
  const wrap = windows.clone();
  wrap.scale.x = 15 / 24;
  wrap.rotation.y = yaw + Math.PI / 2;
  wrap.position.set(-0.014, 1.57, -7.5).applyAxisAngle(up, yaw).add(center);
  object.add(wrap);
  return {
    object,
    update(t) {
      time.value = t;
    },
  };
}
