import * as T from '/vendor/three180/three.module.min.js';

// The Rolex Learning Center from the lawn by the EPFL letters. Two parallel
// shells rise over a pedestrian passage. The glazing sits between the shells.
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
`;

// Sweep one strip of the roof, floor or curtain wall along the façade.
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

// Small figures on the path behind the letters give the building a human scale. Each shoe
// plants for half a stride. Solve the knee from the planted ankle and the hip.
function pedestrians(object, path) {
  const mesh = new T.SphereGeometry(1, 10, 7);
  const material = new T.MeshBasicMaterial();
  const scale = 0.95;
  const coats = [0x3d4044, 0x8b4637, 0x19313c];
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

  const starts = [27, 22, 43];
  return function walk(t) {
    for (let i = 0; i < walkers.length; i++) {
      const body = walkers[i];
      const dir = i === 1 ? -1 : 1;
      const s = (t * 1.07 + starts[i]) % 72;
      body.position.set((s - 36) * dir, -0.267, -20.4 - i * 0.54);
      body.rotation.y = dir < 0 ? Math.PI : 0;
      path[i].set(body.position.x, body.position.z);
      const phase = (Math.PI * s) / (0.694 * scale);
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
        oval(
          (x + u) * 0.5,
          (y + v) * 0.5,
          z,
          width,
          0.61 * Math.hypot(dx, dy),
          width,
          Math.atan2(-dx, dy),
          c,
        );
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
        const ankleY = 0.082 + (progress < 1 ? 0 : 0.139 * Math.sin(f * Math.PI));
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
          progress < 1 ? 0 : -0.28 * Math.sin(f * Math.PI),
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

// Build all the mountain layers from the same viewing direction. The summit
// line stays fixed in the glass as the visitor moves past the sculpture.
const panorama = `
  float ridge(float x) {
    vec2 p=vec2(x,1.);
    return noise(p*5.)*.068 + noise(p*19.)*.045 + noise(p*52.)*.018 +
           noise(p*110.)*.011 + noise(p*258.)*.005;
  }
  vec3 sky(vec3 d) {
    float h=max(d.y,0.);
    float warm=pow(max(0.,dot(d,normalize(vec3(.54,.27,-1.)))),8.);
    vec3 zenith=mix(vec3(.23,.367,.526),vec3(.428,.538,.707),warm);
    vec3 colour=mix(vec3(1.,.862,.704),zenith,smoothstep(.013,.50,h));
    vec2 uv=d.xz/(h+.11)*vec2(1.9,8.);
    float cloud=.58*noise(uv)+.29*noise(uv*2.2)+.13*noise(uv*4.5);
    colour+=vec3(1.,.73,.59)*warm*.17;
    colour=mix(colour,vec3(1.,.91,.826),.32*smoothstep(.37,.83,cloud));
    return colour;
  }
  vec3 alps(vec3 d) {
    float u=atan(d.x,-d.z);
    float crest=.13+.72*ridge(u)+.055*exp(-pow(abs(u-.45)*6.,2.));
    crest+=.006*noise(vec2(u*345.,.5))+.004*noise(vec2(u*843.,.5));
    float height=crest-d.y;
    float edge=max(.001,fwidth(height));
    vec3 colour=sky(d);
    vec2 slope=vec2(u,d.y);
    float rock=noise(slope*105.);
    vec2 scree=mat2(.832,.554,-.554,.832)*slope;
    float gully=noise(scree*vec2(152.,94.)+rock*1.38);
    float screeMask=noise(scree*vec2(312.,151.)+1.5*gully);
    float facets=noise(scree*vec2(42.,18.)+screeMask*.22);
    float cracks=noise((slope-.002*screeMask)*vec2(544.,267.));
    float exposure=gully*.27+screeMask*.44+facets*.53+cracks*.54-.41;
    float frost=smoothstep(.182,.199,d.y-.041*rock+.049*exposure-height*.31);
    vec3 granite=mix(vec3(.227,.298,.41),vec3(.566,.504,.501),exposure);
    vec3 snow=mix(vec3(.517,.604,.769),vec3(1.,.912,.853),smoothstep(.34,.85,exposure));
    granite=mix(granite,snow,frost);
    granite+=vec3(.21,.082,.037)*smoothstep(.164,.181,d.y+rock*.01)*facets;
    granite=mix(granite,vec3(.961,.763,.683),.26*(1.-smoothstep(.003,.013,abs(d.y-.183+.005*rock))));
    granite=mix(granite,vec3(.524,.552,.66),.24);
    colour=mix(colour,granite,smoothstep(-edge,edge,height));
    float shoulder=.06+.96*ridge(u*.69+1.9);
    colour=mix(colour,vec3(.276,.318,.404)+rock*.046+cracks*.028,smoothstep(-.002,.002,shoulder-d.y));
    colour=mix(colour,vec3(.126,.174,.159)+rock*.063,smoothstep(-.007,.007,.03+.16*gully*.15-d.y));
    return colour+.022*grain();
  }
`;

const glass = `
 void main() {
   vec3 dir=normalize(v-eye);
   vec3 n=normalize(cross(dFdx(v),dFdy(v)));
   float pane=floor(st.x);
   float coord=fract(st.x);
   float seamDist=min(coord,1.-coord);
   float paneNoise=hash(vec2(pane,1.));
   float tilt=(paneNoise-.5)*.021;
   // Tiny changes in orientation at the glazing joints break up the skyline.
   vec3 r=reflect(dir,normalize(n+vec3(tilt+.011*coord,.17*tilt,.0)));
   float a=atan(r.x,r.z);
   float peak=.015+.078*noise(vec2(7.1*a,1.))+.018*noise(vec2(55.*a,1.))+.009*noise(vec2(159.*a,1.));
   float f=max(.002,fwidth(r.y));
   float ridge=1.-smoothstep(peak-f,peak+f,r.y);
   float sun=pow(max(.0,dot(r,normalize(vec3(.21,.146,1.)))),20.);
   vec3 sky=mix(vec3(.85,.679,.54),vec3(.56,.669,.741),smoothstep(.06,.34,r.y));
   sky+=sun*vec3(.24,.084,.012);
   vec3 reflection=mix(sky,vec3(.065,.111,.122)+.12*noise(r.xy*37.),ridge);
   reflection+=.048*(noise(vec2(a*66.,r.y*49.))-.5);
   float fres=pow(1.-abs(dot(dir,n)),3.);
   // The internal drapes sit behind the glazing. Project them beyond each
   // joint for parallax and use different curtain positions in adjoining bays.
   float depth=3.7/max(.14,abs(dot(dir,n)));
   vec3 inner=v+dir*depth;
   float x=inner.x*.61+.27*inner.z;
   float curtain=smoothstep(.14,.32,hash(vec2(6.,floor(x))));
   float fold=sin(61.*x+.084*inner.y)+.38*sin(x*121.);
   vec3 cloth=mix(vec3(.094,.115,.124),vec3(.478,.465,.359)+fold*.076,curtain);
   cloth*=.68+.32*smoothstep(.0,.22,st.y);
   float blinds=1.-smoothstep(.22,.34,paneNoise);
   float slats=.5+.5*cos(121.*v.y)*(1.-smoothstep(.014,.03,fwidth(v.y)));
   cloth=mix(cloth,vec3(.553,.476,.387)*(.86+.19*slats),blinds);
   float column=1.-smoothstep(.01,.047,abs(fract(x+.5)-.5));
   cloth*=1.-column*.45;
   vec3 c=mix(cloth,reflection,.49+.28*fres+.23*paneNoise);
   c+=vec3(.13,.063,.029)*sun+.027*paneNoise;
   float streak = noise(vec2(a*8.4, r.y*19. + .7*noise(r.xy*14.)));
   c+=vec3(.182,.134,.085)*streak*(1.-ridge) + .055*ridge*streak;
   float strip=1.-smoothstep(.0,.011,abs(st.y-.89+.001*paneNoise));
   c+=vec3(.21,.142,.066)*strip*step(.12,seamDist)*step(.5,paneNoise);
   float base=1.-smoothstep(.02,.04,st.y);
   c=mix(c,vec3(.102,.107,.115),base);
   c*=1.-.29*exp(-11.*(1.-st.y))-.31*exp(-12.*st.y);
   c+=vec3(.15,.142,.126)*exp(-seamDist*58.);
   gl_FragColor=vec4(c+.018*grain(),1.);
 }`;
const shell = `
 void main() {
   vec3 n=normalize(cross(dFdx(v),dFdy(v)));
   float up=abs(n.y);
   float down=up*step(n.y,.0);
   float direct=clamp(dot(n,normalize(vec3(.53,.684,.41))),.0,1.);
   float span=st.x;
   vec3 c=mix(vec3(.73,.727,.685),vec3(1.,.957,.873),sqrt(direct));
   vec3 shadow=mix(vec3(.105,.114,.119),vec3(.46,.411,.366),exp(-abs(st.y)*.5));
   c=mix(c,shadow,smoothstep(.145,.65,down));
   vec2 joint=seam(vec2(span,st.y*.67));
   c-=.12*joint.x+.09*joint.y;
   c+=stone(vec2(span,st.y))*.78;
   c-=.27*exp(-abs(st.y)*91.);
   float border=abs(st.y-.36);
   c-=.075*(1.-smoothstep(.0,.021+fwidth(border),border));
   gl_FragColor=vec4(c,1.);
 }`;
const ground = `
 uniform vec2 walkers[3];
 uniform sampler2D terraceShadow;
 void main() {
   vec2 p=v.xz;
   vec2 lawn=(p-vec2(-3.,-14.8))/vec2(11.75,5.2);
   float ring=length(lawn);
   vec2 paving=p*vec2(.71,.81);
   float shadow=smoothstep(-27.,-21.8,p.y);
   float band=abs(p.x+1.8)*.084;
   shadow*=smoothstep(-25.6,-23.8,p.y+1.27*exp(-band*band));
   vec2 joint=seam(paving);
   vec3 c=vec3(.716,.714,.705)+stone(p)*1.18+.024*hash(floor(paving));
   c-=.139*(joint.x+joint.y);
   // Rows of dark aggregate inlays in the forecourt.
   vec2 tile=p*1.08;
   tile.x+=.5*mod(floor(tile.y),2.);
   float dotDist=length(fract(tile)-.5);
   c-=.153*(1.-smoothstep(.26,.26+max(.002,fwidth(dotDist)),dotDist))*step(-8.96,p.y);
   float turf=1.-smoothstep(.994,1.,ring);
   // Filter blades as they recede so they stay stable during the camera move.
   float specks = noise(p*vec2(145.,51.));
   specks = mix(specks,.5,smoothstep(.009,.065,fwidth(p.y)));
   float blades=.31*noise(p*4.)+.43*specks+.26*noise(p*21.);
   vec3 green=mix(vec3(.131,.239,.128),vec3(.532,.56,.265),blades);
   green*=.95+.05*sin(p.x*1.75+p.y*.33);
   c=mix(c,green,turf);
   c*=1.-.42*exp(-abs(ring-1.023)*137.);
   vec2 q=p-vec2(-1.6,-14.5);
   q=mat2(.993,.115,-.115,.993)*q;
   float base=length(max(vec2(0.),abs(q)-vec2(3.17,.55)));
   c*=1.-.73*exp(-base*9.7);
   float shade=length(max(vec2(0.),abs(q+vec2(.21,-.26))-vec2(3.15,.53)));
   c*=1.-.45*exp(-shade*41.);
   c*=.36+.64*shadow;
   if (p.y < -18.1) {
     // Look up the furniture's projected shadow and move the three narrow
     // contact patches with the pedestrians, following the afternoon sun.
     c*=1.-.71*texture2D(terraceShadow,(p+vec2(28.,28.))/vec2(44.,10.)).a;
     for (int i=0;i<3;i++) {
       vec2 w=p-walkers[i];
       w.x+=w.y*.84;
       w.y-=.65;
       float shade=length(w*vec2(4.2,1.13));
       c*=1.-.52*(1.-smoothstep(.4,1.,shade));
     }
   }
   c*=1.-.31*exp(-abs(p.y+28.23+.05149*p.x)*4.);
   c*=1.-.63*exp(-max(0.,abs(p.y + 24.3)-.55)*1.4)*smoothstep(8.,9.,abs(p.x+2.));
   gl_FragColor=vec4(c+.025*grain(),1.);
 }`;

export function createCampus() {
  const object = new T.Group();
  function add(geometry, fragment) {
    const material = new T.ShaderMaterial({
      vertexShader,
      fragmentShader: shared + fragment,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(geometry, material);
    object.add(mesh);
    return mesh;
  }
  // Shade clouds and distant ridges only in pixels without foreground geometry.
  const sky = add(
    new T.SphereGeometry(141, 40, 18),
    panorama + 'void main(){gl_FragColor=vec4(alps(normalize(v-eye)),1.);}',
  );
  sky.renderOrder = 2;
  const slab = new T.PlaneGeometry(159, 130);
  slab.rotateX(-Math.PI / 2).translate(0, -0.285, -23);
  const path = Array.from({ length: 3 }, () => new T.Vector2());
  const paving = add(slab, ground);
  paving.renderOrder = 1;
  paving.material.uniforms.walkers = { value: path };
  paving.material.uniforms.terraceShadow = { value: landscaping(object) };
  const base = new T.BoxGeometry(6.39, 0.29, 1.08);
  base.rotateY(0.115).translate(-1.6, -0.145, -14.5);
  add(
    base,
    `
    void main() {
      float lit=smoothstep(.01,.05,normalize(cross(dFdx(v),dFdy(v))).y);
      vec3 c=mix(vec3(.47,.453,.43),vec3(.852,.826,.774),lit);
      c+=stone(v.xz+vec2(0.,v.y));
      c*=1.-.36*exp(-max(0.,v.y+.29)*17.);
      gl_FragColor=vec4(c,1.);
    }`,
  );
  for (const edge of [true, false]) {
    add(
      ribbon(144, 0, Math.PI * 2, (a, k) => {
        const r = edge ? 1.024 : 1 + k * 0.024;
        return [
          -3 + 11.75 * r * Math.cos(a),
          edge ? -0.28 + k * 0.12 : -0.16,
          -14.8 + 5.2 * r * Math.sin(a),
          a * 7,
          k * 0.24,
        ];
      }),
      shell,
    );
  }

  const posts = [];
  function post(x, y, z, w, h, d) {
    const dummy = new T.Object3D();
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    posts.push(dummy.matrix);
  }

  // The roof and floor share a grade so the glass height stays constant
  // across the entry arch. Glass, metal cap and concrete each have their own reveal.
  const wave = (x) =>
    3.13 * Math.exp(-(((x + 2) / 9.3) ** 2)) - 0.134 + 1.69 * Math.exp(-(((x + 32) / 10.5) ** 2));
  function facade(x, z, dx, dz, panels) {
    const strip = (divisions, y1, y2, edge1, edge2, material) =>
      add(
        ribbon(divisions, 0, 1, (u, k) => {
          const edge = k ? edge2 : edge1;
          const a = x + dx * u + edge * dz;
          const b = z + dz * u - edge * dx;
          return [a, wave(a) + (k ? y2 : y1), b, u * panels, k + (edge2 - edge1) * k * Math.hypot(dx, dz)];
        }),
        material,
      );
    strip(panels * 4, 4.39, 4.94, 0, 0, shell);
    strip(panels * 4, 4.39, 4.39, 0, 0.009, shell);
    strip(panels * 4, -0.29, 0.26, 0, 0, shell);
    strip(panels * 4, -0.29, -0.29, 0, 0.35, shell);
    strip(panels * 4, 0.26, 0.26, 0, 0.009, shell);
    strip(panels * 4, 0.22, 4.45, 0.006, 0.006, glass);
    for (let i = 0; i <= panels; i++) {
      const a = x + (dx * i) / panels + 0.0048 * dz;
      const b = z + (dz * i) / panels - 0.0048 * dx;
      post(a, wave(a) + 2.36, b, 0.065, 4.46, 0.065);
    }
  }
  facade(-53, -27, 67, -3.45, 33);
  facade(14, -30.45, 1.4, -27, 14);
  post(13.95, wave(14) + 2.36, -30.55, 0.22, 4.43, 0.23);

  // Recessed glass and columns in the shade of the raised entrance.
  for (let i = 0; i < 22; i++) post(-28 + i * 2.04, 1.15, -39, 0.082, 3, 0.082);
  add(
    ribbon(1, -48, 15, (x, k) => [x, -0.32 + k * 3.56, -39.05, x * 0.5, k]),
    `
    void main(){
      float bar=1.-smoothstep(.03,.08,abs(fract(st.x)-.5));
      vec3 c=vec3(.075,.095,.114)+vec3(.23,.21,.17)*smoothstep(.2,.73,st.y);
      c*=.57+.43*bar;
      c+=vec3(.096,.078,.055)*smoothstep(.2,.24,st.y)*(1.-smoothstep(.24,.26,st.y));
      c+=vec3(.51,.34,.16)*exp(-59.*abs(st.y-.63))*smoothstep(.1,.23,fract(st.x));
      gl_FragColor=vec4(c,1.);
    }`,
  );
  const mullions = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      vertexShader: `
      varying vec3 colour;
      void main(){
        float sun=max(0.,dot(normal,vec3(-.74,.0,.6)));
        colour=mix(vec3(.073,.065,.054),vec3(.694,.613,.494),sun*sun);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: 'varying vec3 colour;void main(){gl_FragColor=vec4(colour,1.);}',
    }),
    posts.length,
  );
  posts.forEach((matrix, i) => mullions.setMatrixAt(i, matrix));
  object.add(mullions);
  const walk = pedestrians(object, path);
  let previous;
  function update(time) {
    if (previous === time) return;
    previous = time;
    walk(time);
  }
  update(0);
  return { object, update };
}

// Young trees, planting and the terrace. Batch silhouettes into a small
// number of instanced draws. Vary branch positions deterministically.
function landscaping(object) {
  const atlas = document.createElement('canvas');
  atlas.width = 1024;
  atlas.height = 256;
  const ctx = atlas.getContext('2d');
  ctx.setTransform(1024 / 44, 0, 0, 25.6, 28 * (1024 / 44), 28 * 25.6);
  function footprint(x, z, w, d, alpha) {
    ctx.fillStyle = 'rgba(3,3,3,' + alpha + ')';
    ctx.beginPath();
    ctx.ellipse(x, z, w, d, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  let seed = 1718;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const geometry = new T.BoxGeometry();
  const items = [];
  const proxy = new T.Object3D();
  function box(x, y, z, w, h, d, hex, az = 0, lean = 0) {
    proxy.position.set(x, y, z);
    proxy.scale.set(w, h, d);
    proxy.rotation.set(0, az, lean);
    proxy.updateMatrix();
    items.push([proxy.matrix.clone(), new T.Color(hex)]);
  }
  const leaves = [];
  const litLeaf = new T.Color(0xd29934);
  // Branches taper and split at different heights. Warm lit tips against the glass.
  function tree(x, z, h) {
    const trunk = h * 0.67;
    if (z > -28) {
      footprint(x, z, 0.53, 0.39, 0.72);
      footprint(x - 0.42, z + 0.68, 0.25, 0.71, 0.43);
      for (let i = 0; i < 45; i++)
        footprint(x - 2.26 + 1.25 * Math.sin(i * 7), z + 3.2 + Math.cos(i * 29), 0.5, 0.54, 0.14);
    }
    box(x, trunk * 0.5 - 0.28, z, 0.109, trunk, 0.109, 0x4b3527);
    for (let i = 0; i < 23; i++) {
      const angle = i * 2.4;
      const q = i / 23;
      const rise = h * (0.31 + 0.3 * q);
      const length = h * (0.183 + 0.175 * rand());
      const lean = (0.45 + 0.41 * rand()) * (1.13 - 0.83 * q);
      const y = rise + length * Math.cos(lean) * 0.5;
      const dx = -Math.cos(angle) * length * Math.sin(lean);
      const dz = Math.sin(angle) * length * Math.sin(lean);
      box(x + dx * 0.5, y - 0.29, z + dz * 0.5, 0.037, length, 0.037, 0x654637, angle, lean);
      for (let j = 0; j < (z < -30 ? 15 : 82); j++) {
        const t = 0.5 + 0.5 * rand();
        const end = rise + length * Math.cos(lean) * t;
        const offset = 0.25 + 0.42 * rand();
        const ly = end - 0.28 + offset * (rand() - 0.26);
        const lx = x + dx * t + offset * (rand() - 0.5);
        const lz = z + dz * t + offset * (rand() - 0.5);
        const light = rand() * 0.49 + t * 0.27 + (lx - x) * 0.11 - (lz - z) * 0.16;
        const tint = new T.Color(0x172414).lerp(litLeaf, Math.min(1, light * light));
        proxy.position.set(lx, ly, lz);
        proxy.rotation.set(rand() * 5, rand() * 5, rand() * 5);
        proxy.scale.set(0.056 + 0.044 * rand(), 0.1 + 0.05 * rand(), 1);
        proxy.updateMatrix();
        leaves.push([proxy.matrix.clone(), tint]);
      }
    }
  }
  tree(-7.2, -24.5, 5.25);
  tree(11.3, -25, 5.71);
  tree(-20.6, -25.3, 6.17);
  for (let i = 0; i < 7; i++) tree(16.1 + rand() * 23, -39 - rand() * 14, 5.5 + 4 * rand());
  for (let i = 0; i < 1270; i++) {
    const sign = i % 2 ? -1 : 1;
    const h = 0.26 + 0.43 * rand();
    box(
      -2 + sign * (8.2 + rand() * 18),
      -0.28 + h * 0.5,
      -24.7 + rand() * 0.79,
      0.023,
      h,
      0.023,
      rand() < 0.74 ? 0x856f47 : 0x4f442a,
      rand() * 3,
      rand() * 0.84 - 0.42,
    );
  }
  for (const [x, z] of [
    [-12.6, -23.8],
    [-9.65, -23.45],
    [-4.8, -24.21],
    [2.67, -23.56],
  ]) {
    footprint(x - 0.23, z + 0.26, 1.36, 0.43, 0.6);
    footprint(x, z, 0.38, 0.29, 0.78);
    box(x, 0.426, z, 0.82, 0.055, 0.82, 0xadb389);
    box(x, 0.083, z, 0.07, 0.72, 0.07, 0x515334);
    box(x, -0.253, z, 0.52, 0.05, 0.52, 0x303830);
    for (const d of [-1, 1]) {
      const color = rand() > 0.54 ? 0xd26936 : 0xcda83b;
      footprint(x + d * 0.72, z, 0.34, 0.33, 0.61);
      box(x + d * 0.72, 0.171, z, 0.47, 0.052, 0.481, color);
      box(x + d * 0.96, 0.393, z, 0.032, 0.416, 0.466, color, 0, -d * 0.18);
      for (let k = 0; k < 4; k++) {
        box(
          x + d * 0.72 + ((k % 2) - 0.5) * 0.4,
          -0.084,
          z + (k < 2 ? -0.2 : 0.2),
          0.036,
          0.43,
          0.036,
          0x939091,
        );
      }
    }
  }
  for (const [base, batch] of [
    [geometry, items],
    [new T.PlaneGeometry(), leaves],
  ]) {
    const mesh = new T.InstancedMesh(base, new T.MeshBasicMaterial({ side: T.DoubleSide }), batch.length);
    batch.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    object.add(mesh);
  }
  const projection = new T.CanvasTexture(atlas);
  projection.flipY = false;
  return projection;
}
