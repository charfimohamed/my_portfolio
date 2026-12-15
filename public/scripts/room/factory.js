import * as T from '/vendor/three180/three.module.min.js';

// A production line seen from the central aisle. The roof, presses, rails,
// lights and moving loads all share the same four-metre structural bay.
const grain = `
  float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float film(){
    return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  }
  float sq(float x){return x*x;}
`;
const vertex = `
  uniform float clock;
  varying vec3 p,n,eye,q,size;
  varying float part,tint;
  void main(){
    mat3 basis=mat3(instanceMatrix);
    size=vec3(length(basis[0]),length(basis[1]),length(basis[2]));
    part=instanceColor.x;
    tint=instanceColor.y;
    p=(instanceMatrix*vec4(position,1.)).xyz;
    n=normalize(basis*normal);
    q=position;
    float motion=instanceColor.z;
    if(motion>0.){
      p.z+=mod(clock*sign(p.x)*.37+motion,4.)-2.;
    }else if(motion<0.){
      // Three packages per four metre span. The head descends as a
      // package reaches the centre of its inspection station.
      float phase=4.712389*(clock*sign(p.x)*.37-.51);
      p.y-=.375*pow(.5+.5*cos(phase),4.);
    }
    vec4 world=modelMatrix*vec4(p,1.);
    eye=(cameraPosition-world.xyz)*mat3(modelMatrix);
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const fragment =
  grain +
  `
  varying vec3 p,n,eye,q,size;
  varying float part,tint;
  uniform float clock;
  void main(){
    vec3 N=normalize(n),V=normalize(eye);
    vec3 c;
    if(part>10.5){
      float row=floor(6.*(q.y+.5));
      float bars=fract(6.*(q.y+.5));
      float length=.45+.23*sin(4.*row+clock);
      float filterWidth=min(.8,fwidth(q.y)*6.);
      float scan=mix(step(.66,bars),.34,filterWidth);
      float stroke=(1.-smoothstep(.51,.54,abs(q.z*1.26)))*step(q.z+.5,length)*scan;
      c=vec3(.024,.054,.067)+stroke*vec3(.29,.67,.72);
    }else if(part>9.5){
      // Frosted glazing and clerestories. The side panes look out on
      // the blue slope of a ridge behind the works.
      bool endWall=abs(N.z)>.9;
      vec2 uv=abs(N.x)>.5?p.zy:p.xy;
      float haze=noise(uv*vec2(.28,.56))+.35*noise(uv*vec2(4.,1.4));
      c=mix(vec3(.245,.304,.324),vec3(.708,.801,.854),.39+.35*haze);
      if(endWall){
        // Sunlit ground and a distant wooded ridge seen through frosted panes.
        // The parallax is smaller outside the hall than on the mullions.
        vec2 beyond=p.xy-V.xy*(8./max(V.z,.25));
        float crest=2.99+.8*noise(vec2(.28*beyond.x,32.))+.28*noise(vec2(beyond.x,1.));
        float grove=1.64+.56*noise(vec2(.73*beyond.x,2.))+.31*noise(vec2(beyond.x*5.,.3));
        c=mix(vec3(.44,.57,.63),vec3(.94,.953,.95),smoothstep(crest-.37,crest+.43,beyond.y));
        c=mix(vec3(.31,.405,.418),c,smoothstep(grove-.23,grove+.24,beyond.y));
        c+=vec3(.23,.165,.098)*exp(-.25*sq(p.y-2.)-.17*sq(p.x-.84));
        c+=.088*haze+.08*(noise(uv*vec2(23.,4.))-.5);
      }else if(p.y<5.4){
        float ridge=2.6+1.33*noise(vec2(uv.x*.22,.31))+.39*noise(vec2(uv.x*2.5,1.));
        c*=.47+.44*smoothstep(ridge-.12,ridge+.53,p.y);
      }
      c*=tint;
    }else if(part>7.5){
      c=part>8.5 ? vec3(1.2,.23,.047)*(.26+.64*pow(.5+.5*sin(clock*3.+tint*33.),2.)) : vec3(1.35,1.07,.778);
    }else{
      vec3 R=reflect(-V,N);
      float f=pow(1.-clamp(dot(V,N),0.,1.),3.);
      vec3 M=vec3(.124,.139,.147);
      float spec=.34;
      if(part>6.5){M=vec3(.61,.245,.095);spec=.28;}
      else if(part>5.5){M=vec3(.776,.777,.701);spec=.46;}
      else if(part>4.5){M=vec3(.124,.275,.302);spec=.52;}
      else if(part>3.5){M=vec3(.33,.358,.35);spec=.44;}
      else if(part>2.5){M=vec3(.499,.284,.128);spec=.8;}
      else if(part>1.5){M=vec3(.351,.365,.368);spec=.95;}
      else if(part>.5){M=vec3(.061,.066,.070);spec=.05;}
      float shift=p.x>0.?.73:0.;
      float x=abs(p.x)-shift,z=mod(p.z+4.,4.)-2.;
      vec3 L=vec3(sign(p.x)*2.55+shift-p.x,2.66-p.y,-z);
      float power=(p.x<0.?1.23:.975)/(.58+dot(L,L*vec3(1.,1.,.64)));
      L=normalize(L);
      vec3 warm=vec3(1.,.525,.22);
      vec3 cool=vec3(.67,.835,.97);
      float sky=.23+.23*N.y+.19*abs(N.x)-.087*N.z;
      float bounce=.09+.055*max(-N.y,0.);
      float diffuse=max(dot(L,N),0.);
      c=M*(cool*max(.0,sky)+warm*(bounce+power*(.45+1.34*diffuse)));
      float luster=pow(max(0.,dot(R,L)),20.);
      float strip=1./(1.+120.*sq(R.y-L.y)+22.*sq(R.x-L.x));
      c+=spec*warm*power*(.063+.76*luster+.57*strip+.28*f);
      float window=.17*smoothstep(.08,.71,R.y)+.41*smoothstep(.865,1.,-R.z);
      c+=spec*cool*window*(.42+.58*f);
      c+=spec*warm*(.012+.038*max(0.,N.y)*smoothstep(3.,4.7,p.y));
      // Rolled edges at grazing light. One face of a box always has
      // a zero distance. The second-nearest face gives the bevel.
      #ifndef ROUND
        vec3 w=(.5-abs(q))*size;
        float edge=min(max(w.x,w.y),max(w.z,min(w.x,w.y)));
        float rim=1.-smoothstep(.0,max(.004,fwidth(edge)*1.25),edge);
        c+=spec*rim*(cool*.126+warm*power*.7);
        // Analytic rail fasteners save 432 cylinders across the twelve
        // bays. Integrate the specular cap as it shrinks below a pixel.
        if(abs(part-2.)<.5 && size.z>47. && abs(N.x)>.95){
          vec2 cell=vec2(mod(z+.2115,.423)-.2115,p.y-.813);
          float radius=length(cell);
          float aa=max(.002,fwidth(radius));
          float cap=1.-smoothstep(.0,.024+aa,radius);
          float visible=1.-smoothstep(1.74,1.93,abs(z));
          float glint=clamp(.5+25.*cell.y,0.,1.)*cap;
          vec3 steel=vec3(.018,.022,.027)+cool*.28*glint+warm*power*.44*glint;
          c=mix(c,steel,visible*min(1.,.035/aa)*(1.-smoothstep(.02,.024+aa,radius)));
        }
      #endif
      // The skylight leaves a cold, narrow glint on the machinery.
      float blue=.195/(1.+240.*sq(R.y-.21+.16*R.z-.23*R.x));
      c+=cool*spec*blue;
      // A low warm rim from the far glazing and a strip of cold light
      // from the windows along the aisle. Reduce them below the belt.
      float stripLight=1./(1.+155.*sq(R.y-.09));
      c+=spec*stripLight*(.022+.21*abs(R.x))*cool*smoothstep(.48,1.29,p.y);
      c+=spec*vec3(.34,.25,.16)*pow(max(0.,-R.z),16.)*smoothstep(28.,44.,-p.z);
      c+=warm*spec*.13/(1.+35.*sq(z+1.25))*smoothstep(.74,.98,f);
      float ceiling=smoothstep(3.3,4.5,p.y);
      c+=ceiling*spec*warm*max(0.,.49*N.x-.51*N.z-.53*N.y)
         *(.9+sin(p.z*.29+.63*p.x)*.78);
      // Occlusion at the feet, below the belt and under the roof.
      c*=.42+.58*smoothstep(.0,.43,p.y);
      c*=1.-.30*smoothstep(4.8,6.4,p.y);
      c*=1.-.33*smoothstep(2.56,3.32,x)*(1.-smoothstep(.53,1.04,p.y));
      c*=tint;
    }
    // Haze is measured from the moving eye, so each stop retains its
    // foreground contrast. Tie the brighter distant air to the window.
    float distanceToEnd=clamp(length(eye)/47.,0.,1.);
    float fog=.247*distanceToEnd*distanceToEnd+.105*distanceToEnd;
    c=pow(max(vec3(0.),c),vec3(1.08));
    c=mix(c,vec3(.465,.528,.567),fog);
    float shaft=exp(-.14*sq(p.x-.83)-.15*sq(p.y-2.)-.007*sq(p.z+48.));
    c+=vec3(.12,.09,.052)*shaft;
    gl_FragColor=vec4(c+film()*.027,1.);
  }
`;

const slab =
  grain +
  `
  varying vec3 p,eye;
  void main(){
    vec3 V=normalize(eye);
    vec2 uv=p.xz;
    float x=abs(p.x)-(p.x>0.?.73:0.);
    float z=mod(p.z+4.,4.)-2.;
    float soot=noise(uv*vec2(1.15,.79))+.55*noise(uv*vec2(6.,9.))
                 +.33*noise(uv*vec2(22.,43.))+.2*noise(uv*vec2(70.,118.))-.98;
    float bay=(1.-smoothstep(.0,.012+fwidth(p.x),abs(mod(p.x+1.4,2.8)-1.4)));
    bay+=1.-smoothstep(.0,.009+fwidth(p.z),abs(mod(p.z+2.,4.)-2.));
    float shadow=1.-.63*smoothstep(2.,3.2,x);
    shadow*=1.-.38*exp(-sq((x-2.59)*6.)-sq((abs(z)-1.80)*5.));
    float d=clamp(-p.z/48.,0.,1.);
    vec3 c=mix(vec3(.128,.132,.137),vec3(.386,.425,.433),d*d);
    float pool=exp(-.93*sq(x-2.13)-.4*sq(z));
    c+=vec3(.22,.107,.044)*pool;
    // Sun filtered through the end window falls across the final bays.
    vec2 pane=vec2(p.x-.223*(p.z+48.),.41*(p.z+48.));
    vec2 spacing=vec2(.84,1.03);
    vec2 gap=abs(mod(pane+.5*spacing,spacing)-.5*spacing);
    float blur=.046+pane.y*.074;
    float daylight=smoothstep(.0,blur,min(gap.x,gap.y))*
      (1.-smoothstep(1.84,2.62,abs(pane.x)))*(1.-smoothstep(3.1,5.8,pane.y));
    c+=vec3(.27,.225,.157)*daylight;
    float line=1.-smoothstep(.024,.032+fwidth(x),abs(x-1.983));
    c+=vec3(.24,.155,.063)*line*(.76+.16*soot);
    c*=shadow*(1.+soot*.38-.37*bay);
    // A broad penumbra under the lamp reflections, broken by pores.
    vec3 R=vec3(-V.x,V.y,-V.z);
    vec3 q=p+R*2.66/max(.005,V.y);
    q.x+=soot*.19;
    float t=mod(q.z+4.,4.)-2.;
    float glow=exp(-3.9*sq(abs(q.x)-2.55-(q.x>0.?.73:0.))-.19*sq(t));
    c+=vec3(.74,.355,.124)*glow*(.62+soot*.51);
    float rough=clamp(.89-.42*pow(1.-V.y,4.)+soot*.22,.32,.97);
    gl_FragColor=vec4(c+.038*film(),rough);
  }
`;

export function createFactory() {
  const object = new T.Group();
  const uniforms = { clock: { value: 0 } };
  const dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3();
  const boxes = [],
    tubes = [],
    lights = [];
  let seed = 83,
    lineOffset = 0;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function add(batch, x, y, z, w, h, d, m, motion = 0, ax = 0, az = 0) {
    dummy.scale.set(w, h, d);
    dummy.position.set(x + lineOffset, y, z);
    dummy.rotation.set(ax, 0, az);
    dummy.updateMatrix();
    batch.push({ matrix: dummy.matrix.clone(), finish: new T.Color().setRGB(m, 0.84 + random() * 0.23, motion) });
  }
  const box = (x, y, z, w, h, d, m = 0, motion = 0) => add(boxes, x, y, z, w, h, d, m, motion);
  const rod = (x, y, z, r, h, m = 2, axis = 'y', motion = 0) =>
    add(tubes, x, y, z, r, h, r, m, motion, axis === 'z' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0);
  function beam(x, y, z, xx, yy, zz, w, d, m = 0) {
    direction.set(xx - x, yy - y, zz - z);
    dummy.position.set((x + xx) * 0.5, (y + yy) * 0.5, (z + zz) * 0.5);
    dummy.scale.set(w, direction.length(), d);
    dummy.quaternion.setFromUnitVectors(up, direction.normalize());
    dummy.updateMatrix();
    boxes.push({ matrix: dummy.matrix.clone(), finish: new T.Color().setRGB(m, 0.89 + random() * 0.2, 0) });
  }
  const sides = [-1, 1];

  // Frame and glazing. The central strip of sky has a raised ridge.
  for (const side of sides) {
    const s = side;
    box(s * 6.38, 3.13, -24, 0.09, 6.35, 48.15, 10);
    box(s * 6.24, 0.92, -24, 0.23, 1.84, 48, 4);
    for (let y = 2; y < 5.7; y += 0.83) box(s * 6.27, y, -24, 0.11, 0.052, 48);
    for (let z = 0; z >= -48; z--) box(s * 6.24, 3.7, z, 0.11, 3.62, 0.051);
    beam(1.93 * s, 6.54, -24, 0, 7.34, -24, 0.068, 48, 10);
    beam(6.44 * s, 5.44, -24, 1.86 * s, 6.51, -24, 0.12, 48);
    for (let k = 0; k <= 8; k++) {
      const x = 0.765 * k + 0.12;
      const y = x < 1.94 ? 7.32 - 0.42 * x : 6.45 - 0.24 * (x - 1.93);
      box(x * s, y - 0.085, -24, 0.094, 0.136, 48);
    }
    for (let z = 0; z >= -48; z -= 1.33) beam(1.96 * s, 6.51, z, 0, 7.34, z, 0.055, 0.051);
    for (const x of [2.09, 5.42]) {
      box(x * s, 4.82, -24, 0.105, 0.33, 48.12);
      for (const y of [4.66, 4.99]) box(x * s, y, -24, 0.247, 0.04, 48.15, 4);
    }
  }
  for (let z = 0; z >= -48; z -= 4) {
    box(0, 4.98, z, 12.62, 0.163, 0.1);
    for (const y of [4.89, 5.066]) box(0, y, z, 12.65, 0.026, 0.192, 4);
    for (const s of sides) {
      const x = 6.04 * s;
      box(x, 2.71, z, 0.25, 5.42, 0.135);
      for (const dx of [-0.119, 0.119]) box(x + dx, 2.66, z, 0.039, 5.32, 0.328);
      beam(x, 5.22, z, 0, 6.98, z, 0.178, 0.165);
      beam(x, 3.32, z, 4.24 * s, 4.98, z, 0.129, 0.196);
      for (let i = 0; i < 6; i++) {
        const h = 6.92 - (i + 0.5) * 0.287;
        beam(i * s, 5.02, z, (i + 0.5) * s, h, z, 0.111, 0.11);
        beam((i + 1) * s, 5.02, z, (i + 0.5) * s, h, z, 0.111, 0.11);
        if (i % 2 === 0) box(s * i, 5.05, z, 0.25, 0.28, 0.181);
      }
    }
  }
  // Tall transom at the end of the aisle.
  box(0, 3.39, -48.15, 13.1, 8.2, 0.1, 10);
  for (const s of sides) box(4.74 * s, 3.2, -48, 4.48, 7.52, 0.19);
  for (let x = -2.52; x < 2.58; x += 0.84) box(x, 3.13, -47.91, 0.085, 6.32, 0.14);
  for (let y = 0.98; y < 6.9; y += 1.03) box(0, y, -47.98, 5.36, 0.071, 0.18);
  box(0, 6.78, -48, 12.8, 1.73, 0.14);
  for (const s of sides) {
    lineOffset = s > 0 ? 0.73 : 0;
    // Services at ceiling level and the overhead cable tray.
    for (let j = 0; j < (s > 0 ? 3 : 1); j++)
      rod((3.86 + j * 0.32) * s, 4.08, -24, 0.073 + j * 0.033, 48, j === 0 ? 3 : 4, 'z');
    for (const y of [3.85, 3.69]) box(2.76 * s, y, -24, 0.268, 0.078, 48);
    box(2.76 * s, 3.77, -24, 0.109, 0.24, 48);
    // Side line with a raised loading bed.
    box(3.08 * s, 0.819, -24, 1.36, 0.226, 48, 4);
    box(3.04 * s, 0.963, -24, 1.21, 0.07, 48, 1);
    box(2.406 * s, 0.799, -24, 0.085, 0.182, 48, 2);
    for (const y of [0.693, 0.899]) box(2.385 * s, y, -24, 0.079, 0.023, 48, 0);
    for (const y of [1.058, 1.147]) rod(2.495 * s, y, -24, 0.017, 48, 2, 'z');
    rod(2.792 * s, 0.388, -24, 0.039, 48, 2, 'z');
    rod(2.932 * s, 0.424, -24, 0.078, 48, 3, 'z');
    for (let i = 0; i < 12; i++) {
      const z = -2 - 4 * i;
      const left = s < 0;
      const press = (i + (left ? 1 : 0)) % 3 !== 0;
      const m = random() < 0.5 ? 5 : 4;
      if (press) {
        box(4.15 * s, 1.15, z, 1.11, 2.29, 3.85, m);
        box(4.15 * s, 2.34, z, 1.31, 0.154, 3.95);
        box(3.59 * s, 1.748, z, 0.05, 1.017, 3.455, 1);
        box(3.53 * s, 1.718, z, 0.067, 0.79, 3.31, 4);
      } else {
        // An open sorting bay breaks up the line of enclosed presses.
        for (let j = 0; j < 3; j++) {
          const u = z - 0.95 + j * 0.94;
          rod(4.319 * s, 0.841, u, 0.356, 1.682, 2);
          rod(4.319 * s, 1.661, u, 0.374, 0.118, 4);
          rod(4.319 * s, 2.033, u, 0.16, 0.705, 0);
          rod(4.319 * s, 2.354, u, 0.198, 0.084, 3);
        }
      }
      const x = 2.57 * s;
      for (const t of sides) {
        const b = z + t * 1.75;
        box(x, 0.42, b, 0.129, 0.66, 0.129);
        rod(x, 0.095, b, 0.091, 0.186, 2);
        rod(x, 0.028, b, 0.127, 0.056, 1);
        box(2.508 * s, 1.03, b, 0.04, 0.29, 0.04, 4);
        box(2.839 * s, 3.63, b, 0.052, 2.8, 0.05);
        box(3.866 * s, 3.883, b, 1.626, 0.075, 0.086, 4);
        box(3.78 * s, 3.94, b, 0.06, 1.79, 0.046);
        for (let j = 0; j < (s > 0 ? 3 : 1); j++)
          rod((3.86 + j * 0.32) * s, 4.08, b, 0.092 + j * 0.033, 0.064, 2, 'z');
      }
      // Warm task lights at each press.
      for (const t of sides) {
        box(2.585 * s, 3.23, z + t * 0.625, 0.023, 1.063, 0.03, 0);
      }
      box(2.63 * s, 2.735, z, 0.394, 0.167, 1.75, 0);
      box(2.639 * s, 2.646, z, 0.324, 0.024, 1.57, 8);
      lights.push([2.608 * s + lineOffset, 2.608, z]);
      // Motorized press with a row of tools and its status beacon.
      if (press) {
        box(3.028 * s, 2.188, z + 0.51, 0.822, 0.39, 0.627, m);
        box(3.032 * s, 1.747, z + 0.51, 0.816, 0.091, 0.595, 2, -1);
        box(3.035 * s, 1.804, z + 0.51, 0.585, 0.087, 0.485, 0, -1);
        for (let k = -1; k <= 1; k++) {
          rod((3.035 + k * 0.231) * s, 2.077, z + 0.51, 0.048, 0.642, 2, 'y', -1);
          rod((3.035 + k * 0.231) * s, 1.987, z + 0.51, 0.076, 0.219, 3);
        }
      } else {
        box(s * 3.483, 1.651, z, 0.103, 1.47, 0.174);
        box(s * 3.053, 2.353, z, 1.102, 0.119, 0.274, 4);
        for (let j = -1; j <= 1; j++) {
          const u = (3.02 + j * 0.28) * s;
          rod(u, 2.144, z, 0.111, 0.283, 0);
          rod(u, 1.919, z, 0.089, 0.208, 2);
        }
      }
      const a = z - 1.013;
      box(x, 1.862, a, 0.122, 1.975, 0.096, 0);
      box(x, 1.719, a, 0.27, 0.785, 0.489, 4);
      box(x - 0.139 * s, 1.792, a, 0.052, 0.288, 0.38, 1);
      box(x - 0.169 * s, 1.793, a, 0.009, 0.241, 0.319, 11);
      rod(x, 2.95, a, 0.045, 0.26, 1);
      rod(x, 3.127, a, 0.061, 0.134, 9);
      for (let k = 0; k < 3; k++) {
        const offset = (4 / 3) * (k + 0.5);
        const finish = k === 1 ? 7 : 3;
        box(3.064 * s, 1.142, z, 0.72, 0.287, 0.5, finish, offset);
        box(3.064 * s, 1.282, z, 0.736, 0.042, 0.522, finish, offset);
        box(3.064 * s, 1.236, z, 0.736, 0.024, 0.522, 1, offset);
        box(3.064 * s, 1.234, z, 0.743, 0.15, 0.091, 6, offset);
      }
      if (press) {
        for (let j = 0; j < 6; j++) {
          const u = z + 0.321 + j * 0.079;
          box(2.607 * s, 2.232, u, 0.019, 0.185, 0.032, 1);
        }
        box(s * 2.604, 2.025, z + 0.51, 0.021, 0.031, 0.622, 3);
      }
      // Joint plates, venting, drive casing and feed pipes.
      box(2.419 * s, 0.449, a, 0.159, 0.38, 0.53, 5);
      for (let j = 0; j < 5; j++) box(2.332 * s, 0.338 + 0.049 * j, a, 0.032, 0.014, 0.38, 0);
      box(2.508 * s, 0.606, z + 1.26, 0.18, 0.28, 0.462, 0);
      rod(2.503 * s, 0.513, z + 1.26, 0.189, 0.479, 4, 'x');
      rod(2.328 * s, 0.513, z + 1.26, 0.139, 0.191, 0, 'x');
      rod(2.238 * s, 0.513, z + 1.26, 0.09, 0.074, 3, 'x');
      for (let j = 0; j < 4; j++) rod(2.49 * s, 1.487, a + (j - 1.5) * 0.091, 0.026, 0.185, [1, 9, 2, 1][j], 'x');
      if (!press) continue;
      for (let j = 0; j < 5; j++) {
        const b = z - 1.3 + 0.535 * j;
        rod(3.359 * s, 2.24, b, 0.034, 1.87, j % 2 ? 3 : 2);
        rod(3.359 * s, 2.474, b, 0.062, 0.157, 4);
        rod(3.359 * s, 1.504, b, 0.062, 0.157, 4);
      }
      box(3.576 * s, 3.1, z, 0.728, 0.259, 3.38, 4);
      for (const t of sides) box(3.576 * s, 3.1, z + 1.457 * t, 0.809, 0.281, 0.091, 2);
    }
  }

  function install(geometry, batch, round) {
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      defines: round ? { ROUND: 1 } : {},
    });
    function draw(parts) {
      const mesh = new T.InstancedMesh(geometry, material, parts.length);
      parts.forEach(({ matrix, finish }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, finish);
      });
      object.add(mesh);
      return mesh;
    }
    draw(batch);
    // The reflection loses pins and sub-centimetre details in the
    // roughness of the concrete. Only mirror the larger surfaces.
    const reflected = batch.filter(({ matrix }) => {
      const { x, y, z } = direction.setFromMatrixScale(matrix);
      return round ? x > 0.11 : Math.min(x, y, z) > 0.035;
    });
    draw(reflected).scale.y = -1;
  }
  install(new T.BoxGeometry(), boxes, false);
  install(new T.CylinderGeometry(1, 1, 1, 8), tubes, true);

  const ground = new T.Mesh(
    new T.PlaneGeometry(13.4, 48.6),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: true,
      vertexShader: `varying vec3 p,eye;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=vec3(position.x,0.,-position.y-24.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader: slab,
    }),
  );
  ground.position.z = -24;
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -4;
  object.add(ground);
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 uv0;
      void main(){
        uv0=position.xy;
        vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        v.xy+=vec2(1.7,1.32)*uv0;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `varying vec2 uv0;
      void main(){
        vec2 q=uv0*vec2(.72,1.);
        float d=dot(q,q);
        float w=.225*exp(-d*28.)+.36*exp(-d*175.);
        gl_FragColor=vec4(1.,.518,.187,w);
      }`,
    }),
    lights.length,
  );
  lights.forEach(([x, y, z], i) => halos.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, z)));
  object.add(halos);
  return {
    object,
    update(time) {
      uniforms.clock.value = time;
    },
  };
}
