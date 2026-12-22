import { furniture } from './furniture.js';
import { pane } from './window.js';
import { shower } from '/scripts/room/shower.js';
import * as T from '/vendor/three180/three.module.min.js';

// Put the same window in the polished metal as on the wall. The light cards
// are outside the view, and the diffuse floor is warm enough to tint the stand.
function environment(renderer) {
  // PMREMGenerator requires a renderable half-float texture. Keep the
  // direct lights and LDR reflections on devices without that support.
  if (!renderer.extensions.has('EXT_color_buffer_float') &&
      !renderer.extensions.has('EXT_color_buffer_half_float')) return null;
  const room = new T.Scene();
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 point; void main(){ point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
    varying vec3 point;
    float rect(vec2 p,vec2 center,vec2 radius){
      vec2 edge=smoothstep(radius-.01,radius+.01,abs(p-center));return (1.-edge.x)*(1.-edge.y);
    }
    void main(){
     vec3 n=normalize(point);
     vec3 col=mix(vec3(.21,.13,.081),vec3(.88,.8,.667),smoothstep(-.68,.7,n.y));
     vec2 u=n.zy/max(-n.x,.001);
     float panes=rect(u,vec2(.54,.37),vec2(1.02,1.01));
     panes*=smoothstep(.013,.04,abs(fract((u.x+.48)/.51)-.5));
     panes*=smoothstep(.0,.023,abs(u.y-.64));
     vec2 k=n.xy/max(n.z,.001);
     col*=1.-.88*rect(k,vec2(.12,0),vec2(.51,.31));
     col*=1.-.72*rect(k,vec2(-.885,.1),vec2(.17,1.22));
     col+=vec3(1.,.907,.802)*(rect(k,vec2(-.529,.35),vec2(.127,.88))*2.7+rect(k,vec2(.82,.67),vec2(.54,.091))*2.);
     col+=vec3(.84,.91,1.)*panes*4.6;
     col+=vec3(1.,.87,.67)*pow(max(dot(n,normalize(vec3(-.87,.74,.355))),0.),156.)*7.;
     col+=vec3(.85,.94,1.)*rect(n.zy/max(.001,n.x),vec2(.498,.24),vec2(.139,1.57))*2.8;
     gl_FragColor=vec4(col,1.);
    }`,
  });
  const box = new T.Mesh(new T.BoxGeometry(9, 9, 9), shader);
  room.add(box);
  const gen = new T.PMREMGenerator(renderer);
  const env = gen.fromScene(room, 0.008, 0.01, 20, { size: 128 });
  shader.dispose();
  box.geometry.dispose();
  gen.dispose();
  return env.texture;
}

// A soft gobo for branches outside the studio. No photographs of the room.
function foliage() {
  let seed = 79237;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1024, 1024);
  c.lineCap = 'round';
  c.fillStyle = c.strokeStyle = '#090909';
  function branch(x, y, angle, len, w, level) {
    const ax = x + Math.cos(angle) * len,
      ay = y + Math.sin(angle) * len;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      (ax + x) / 2 + len * (rand() - 0.5) * 0.36,
      (ay + y) / 2 + len * (rand() - 0.5) * 0.36,
      ax,
      ay,
    );
    c.stroke();
    if (level < 4) {
      for (let i = 0; i < 7; i++) {
        const th = angle + (i % 2 ? 1 : -1) * (0.28 + 0.91 * rand()),
          size = (14 + rand() * 28) * (1 - 0.07 * level);
        const dx = ax + Math.cos(th) * size + rand() * 33 - 14,
          dy = ay + Math.sin(th) * size + rand() * 26 - 9;
        c.beginPath();
        c.ellipse(dx, dy, size, size * (0.14 + rand() * 0.17), th, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (!level) return;
    for (const side of [-1, 1])
      branch(
        ax,
        ay,
        angle + side * (0.17 + 0.56 * rand()),
        len * (0.57 + rand() * 0.32),
        w * 0.63,
        level - 1,
      );
  }
  branch(-50, 1020, -0.91, 298, 21, 6);
  branch(1070, 960, -2, 278, 16, 6);
  branch(940, -60, 2.33, 201, 15, 5);
  branch(24, -50, 1, 174, 13, 4);
  branch(-20, 428, -0.28, 159, 9, 5);
  branch(55, 646, -0.56, 126, 9, 4);
  branch(486, 1108, -0.86, 251, 13, 5);
  branch(966, 439, -2.62, 132, 10, 4);
  const soft = document.createElement('canvas');
  soft.width = soft.height = 512;
  const b = soft.getContext('2d');
  b.filter = 'blur(5px)';
  b.fillStyle = '#fff';
  b.fillRect(0, 0, 512, 512);
  b.drawImage(canvas, -20, -20, 552, 552);
  const t = new T.CanvasTexture(soft);
  return t;
}
const lightCode = `
  varying vec3 studioP;
  uniform sampler2D leaves;
  uniform float seconds, illumination, dusk;
  uniform int shadowTaps;
  uniform vec3 screenTint;
  uniform vec2 sunlightSlope;
  uniform vec4 phoneLight;
  // The projection is constant along the sun vector. Slats of a venetian
  // blind throw soft, slightly uneven bands across the plaster and joinery.
  float sunbeam(vec3 p){
    vec2 uv=p.xz+sunlightSlope*p.y;
    float height=(.012*uv.x-uv.y)/(.012*sunlightSlope.x-sunlightSlope.y);
    float axis=uv.x+.35*uv.y;
    vec2 st=vec2(.46+.417*axis,.39+.42*uv.y);
    st+=.004*vec2(sin(.61*seconds+st.y*11.),cos(.4*seconds+st.x*7.));
    float tree=texture2D(leaves,st).r;
    float shade=mix(.36,1.,tree);
    float blade=abs(fract(7.47*height+.021*cos(28.*height)+.87)-.5);
    float penumbra=.095+.116*smoothstep(-.79,.72,uv.x);
    float gap=smoothstep(.251-penumbra,.251+penumbra,blade);
    float openTop=smoothstep(-.9,-.69,axis)*(1.-smoothstep(1.05,1.52,axis));
    float blind=mix(.008,1.,gap)*openTop*shade;
    blind*=1.-.33*smoothstep(.59,.91,axis);
    blind*=.42+.58*smoothstep(-.16,.51,height-.98);
    float patchLight=1.-smoothstep(.49,.79,abs(axis+.086));
    float pane=smoothstep(.013,.063,abs(fract((uv.x+.61*uv.y)*1.45+.12)-.5));
    float desk=patchLight*pane*mix(.125,1.,tree)*(.17+.91*gap);
    float light=mix(desk,blind,smoothstep(-.03,.76,height));
    float feather=smoothstep(.31,.72,height)*(1.-smoothstep(.97,1.31,height));
    light+=feather*gap*(.31+.69*tree)*(1.-smoothstep(-.73,-.285,axis))*.91;
    return mix(.006+.994*light,.17+.23*light,dusk);
  }
  float rounded(vec2 p,vec2 r,float radius){
    vec2 d=abs(p)-r+radius;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
  }
  float ao(float d,float sharp,float soft){
    return (1.-.72*exp(-max(d,0.)*sharp))*(1.-.44*exp(-max(d,0.)*soft));
  }
`;
// Soft shadows on the desk. Estimate the distance from receiver to blocker,
// then integrate over the projected sun disc. A pencil touches its own shadow,
// while the same light wraps around the display and the high leaves.
const penumbra = `
    vec2 noise = fract(gl_FragCoord.xy * vec2(.754877666,.569840296));
    float start = 6.2831853 * fract(noise.x + noise.y + shadowPhase);
    vec2 ray = vec2(cos(start),sin(start));
    mat2 turn = mat2(-.737369,.67549,-.67549,-.737369);
    float block=0., count=0.;
    vec2 uv=shadowCoord.xy;
    for(int i=0;i<9;i++){
      vec2 tap=ray * (float(i)*.00093);
      float gap=shadowCoord.z-unpackRGBAToDepth(texture2D(shadowMap,uv+tap));
      if(gap>.0004){block+=gap; count++;}
      ray=turn*ray;
    }
    float radius=clamp(.0011+block/max(count,1.)*.081,.0011,.017);
    float occ=0.;
    for(int i=0;i<shadowTaps;i++){
      vec2 tap=radius*ray*sqrt((float(i)+.5)/float(shadowTaps));
      occ+=texture2DCompare(shadowMap,uv+tap,shadowCoord.z);
      ray=turn*ray;
    }
    return mix(1.,occ/float(shadowTaps),shadowIntensity);
`;
// Transform the receiver into the moving notebook's frame. The band and
// pencil can touch either the cover or the desk during the handoff.
const bookLight = `
  uniform vec2 notebookCenter;
  uniform vec4 graphite;
  uniform float bandX, coverGap;
  vec2 bookSpace(vec2 p){
    return mat2(.98046,.19671,-.19671,.98046)*(p-notebookCenter);
  }
  float pencilShade(vec2 p){
    vec2 v=mat2(graphite.w,graphite.z,-graphite.z,graphite.w)*(p-graphite.xy);
    float d=length(vec2(v.x,max(0.,abs(v.y+.004)-.060)));
    return 1.-.67*exp(-d*d*36000.);
  }
`;
function daylight(material, uniforms, kind = 'prop') {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      'varying vec3 studioP;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    vec4 realPosition = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      realPosition = instanceMatrix * realPosition;
    #endif
    studioP = (modelMatrix * realPosition).xyz;
  `,
      );
    s.fragmentShader = lightCode + (kind === 'wall' ? pane : '') + s.fragmentShader;
    if (kind === 'desk') {
      const chunk = T.ShaderChunk.shadowmap_pars_fragment;
      s.fragmentShader = s.fragmentShader.replace(
        '#include <shadowmap_pars_fragment>',
        chunk.replace('if ( frustumTest ) {', 'if ( frustumTest ) {{' + penumbra + '}'),
      );
    }
    // Apply the window mask to the key only. Skylight and the screen can
    // still illuminate objects inside its shadow.
    const lights = T.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      `getDirectionalLightInfo( directionalLight, directLight );
       #if UNROLLED_LOOP_INDEX == 0
          directLight.color *= sunlight;
       #endif`,
    );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      'float sunlight=sunbeam(studioP);\n' + lights,
    );
    const desk = `
    vec2 q=studioP.xz;
    // The orthographic visibility bake excludes the moving notebook.
    vec2 uvDesk = vec2((q.x+.7225)/1.235,(.348-q.y)/.655);
    float skyVisibility = baked ? texture2D(occlusionMap,uvDesk).r : 1.;
    float ambient=.075+.925*pow(skyVisibility,1.68);
    vec2 book=bookSpace(q);
    vec2 board=vec2(.05,.075);
    float lower=rounded(book,board,.004);
    float upper=rounded(book+vec2(.0992,0.),board,.004);
    float bookDistance=min(lower,max(upper,0.)+coverGap);
    ambient*=ao(bookDistance,301.,34.);
    if(book.x>.046 && book.x<.11 && abs(book.y)<.098){
      ambient*=mix(1.,pencilShade(book),smoothstep(.054,.069,graphite.x));
      float strap=rounded(book-vec2(bandX,0.),vec2(.0025,.072),.001);
      ambient*=1.-.53*exp(-max(0.,strap)*920.)*smoothstep(.05,.054,bandX);
    }
    // Broad bounced light under the display and a grazing sheen across the grain.
    vec3 view=normalize(cameraPosition-studioP);
    float sheen=pow(1.-max(.0,view.y),3.);
    float sky=.014+.17*exp(-pow(abs(view.x-.42)*3.5,2.));
    // Soft grounding in the region where the monitor blocks the skylight.
    float shade=exp(-pow(abs(q.y+.026)*6.2,2.)-pow(abs(q.x-.09)*2.61,4.));
    ambient*=1.-.26*shade;
    outgoingLight+=mix(vec3(.92,.94,1.),vec3(.057,.114,.24),dusk)*sheen*sky*1.44;
    // Combine a wide lobe of diffuse spill with the reflected room.
    float lobe=exp(-2.12*pow(abs(q.x+.032)*2.63,2.)-pow(abs(q.y-.19)*6.17,2.));
    vec3 spill=screenTint*mix(.46,.21,smoothstep(-.28,.033,q.x));
    outgoingLight+=spill*illumination*(.21+1.4*detail)*lobe*(.66*dusk+.174);
    vec4 samplePoint=mirrorView*vec4(studioP,1.);
    vec2 st=.5*samplePoint.xy/samplePoint.w+.5;
    float frost=1.61+1.19*smoothstep(.07,.315,q.y)+detail*.68;
    vec4 reflected=textureLod(mirrorMap,st,frost);
    vec4 nearField=textureLod(mirrorMap,st,1.);
    // Sharper reflections close to an object, diffuse out on the open desk.
    float contact=1.-smoothstep(.22,.78,min(skyVisibility,ambient));
    reflected=mix(reflected,nearField,.27+.45*contact);
    float fresnel=(.084+.38*sheen)*(.91+2.0*detail);
    outgoingLight+=fresnel*(reflected.rgb-outgoingLight*reflected.a);
    // A little warmth from the notebook.
    outgoingLight+=vec3(.19,.021,.004)*exp(-max(0.,bookDistance)*53.)*(1.-.93*dusk);
    // A low amber bounce follows the edge of the timber panelling.
    float warmth=exp(-length((q-vec2(.364,-.226))*vec2(5.9,3.54)));
    outgoingLight+=vec3(.58,.142,.021)*warmth*(dusk+.124)*(.33+1.7*detail);
    outgoingLight*=ambient;
  `;
    const wall = `
    vec2 plaster=studioP.xy*1365.;
    float textureGrain=fract(52.982*fract(dot(floor(plaster),vec2(.06711056,.00583715))));
    float shade=.89+.11*smoothstep(.0,.4,studioP.y)+.077*(textureGrain-.5);
    shade*=1.-.25*exp(-length((studioP.xy-vec2(-.02,.42))*vec2(13.,.64)));
    shade*=1.-.11*smoothstep(.45,1.,studioP.y);
    shade*=1.-.27*exp(-max(.0,studioP.y+.15)*12.);
    shade*=1.-.14*exp(-length((studioP.xy-vec2(.11,.31))*vec2(2.7,3.4)));
    float wash=1.-smoothstep(-1.07,-.31,studioP.x);
    outgoingLight+=vec3(.383,.348,.319)*(1.-dusk)*(.27+.73*wash);
    outgoingLight*=shade;
    vec2 wall=studioP.xy;
    float accent=exp(-abs(wall.x+.039)*9.3)*smoothstep(.0,.34,wall.y);
    float edge=exp(-length((wall-vec2(-.013,.167))*vec2(6.1,3.5)));
    float blue=exp(-length((wall-vec2(-.41,.23))*vec2(2.4,3.8)));
    vec3 twilight=vec3(.021,.051,.113)*blue+vec3(.046,.068,.156)*pow(sunlight,3.);
    twilight*=mix(1.,.17,smoothstep(.1,.969,wall.y));
    outgoingLight*=mix(vec3(1.),vec3(.22,.33,.65),dusk);
    outgoingLight+=dusk*shade*(twilight*.62+vec3(.92,.21,.052)*(.32*accent+.90*edge));
    outgoingLight=glazing(wall,outgoingLight);
  `;
    const slats = `
    float x=studioP.x;
    float grain=texture2D(finishMap, vec2(x*1.36,studioP.y*.358)).r;
    float groove=abs(fract((x+.026)/.053+.5)-.5);
    outgoingLight *= (.236+2.35*grain) * (1.-.41*smoothstep(.32,.462,groove));
    outgoingLight+=vec3(.59,.277,.098)*pow(sunlight,2.)*smoothstep(.22,.57,studioP.y)*(1.-dusk);
    outgoingLight *= mix(vec3(.29,.23,.175),vec3(1.),smoothstep(-.855,-.810,studioP.z));
    outgoingLight+=vec3(1.,.496,.263)*pow(sunlight,1.95)*smoothstep(.25,.59,studioP.y)*(1.-dusk)*1.08;
    outgoingLight += vec3(.485,.084,.009)*dusk*exp(-length((studioP.xy-vec2(.25,.17))*vec2(4.5,3.4)))*smoothstep(-.855,-.81,studioP.z);
    `;
    const cabinet = `
    float flute=abs(fract((studioP.x+2.418)/.01715+.5)-.5);
    outgoingLight*=1.-.51*smoothstep(.32,.5,flute)*(1.-smoothstep(-.156,-.15,studioP.y));
    outgoingLight*=.26+.74*smoothstep(-.95,-.136,studioP.y);
    float shade=exp(-max(.0,-studioP.y-.144)*5.);
    outgoingLight*=1.-.56*shade*smoothstep(-.87,-.31,studioP.x);
    float edgeAO=smoothstep(-.878,-.749,studioP.z);
    outgoingLight*=.66+.34*edgeAO;
    outgoingLight+=vec3(.312,.26,.204)*smoothstep(-.177,-.138,studioP.y)*(1.-dusk);
    `;
    const floor = `
    float fade=smoothstep(-.87,.17,studioP.z);
    vec2 legs=abs(studioP.xz-vec2(-.105,.0195))-vec2(.536,.2305);
    float occlusion=ao(rounded(legs,vec2(.018),.0034),142.,10.);
    outgoingLight*=(.14+.38*fade)*occlusion;
    `;
    const enamel = `
    outgoingLight+=vec3(.38,.029,.0015)*(.16+.84*sunlight)*smoothstep(-.025,-.014,studioP.y)*(1.-.89*dusk);
    `;
    const prop = `
   // The upright blocks the sky at the bend in the foot. Its far edge
   // also receives the cool bounce from the screen side of the enclosure.
   float pedestal=(1.-smoothstep(.009,.107,studioP.y))*(1.-smoothstep(.067,.071,abs(studioP.x)))
     *(1.-smoothstep(.067,.077,studioP.z));
   float bend=1.-smoothstep(.0,.042,abs(studioP.z+.052));
   float inShade=.45*(1.-smoothstep(-.119,.074,studioP.z))+.13+.21*bend;
   outgoingLight*=1.-pedestal*inShade;
   outgoingLight+=pedestal*vec3(.021,.012,.01)*smoothstep(-.028,.059,studioP.z);
 `;
    const cloth = `
      vec2 p=bookSpace(studioP.xz);
      outgoingLight*=mix(pencilShade(p),1.,smoothstep(.044,.06,graphite.x));
      outgoingLight*=1.-.34*exp(-abs(p.x-bandX)*308.);
    `;
    // Indirect light scattered through the ivory sheets keeps the ink
    // legible under the window slats and in the evening light.
    const page = `
      vec3 paper=diffuseColor.rgb*mix(vec3(.96,.94,.9),vec3(.74,.64,.51),dusk);
      outgoingLight=mix(outgoingLight,paper,.59);
    `;
    if (kind === 'desk' || kind === 'cloth') s.fragmentShader = bookLight + s.fragmentShader;
    if (kind === 'slats') s.fragmentShader = 'uniform sampler2D finishMap;\n' + s.fragmentShader;
    if (kind === 'desk') {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec2 grain=studioP.zx/vec2(.91,1.34)+vec2(.172,.355);
     vec3 wood=texture2D(finishMap,grain).rgb;
     float detail=dot(wood,vec3(.36,.44,.2));
     vec3 oak=mix(vec3(.765,.696,.627),vec3(.95,.921,.877),clamp(.17+(detail-.139)*5.5,0.,1.));
     diffuseColor.rgb*=oak;
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(.367-(detail-.139)*.72,.29,.44);
   `,
        );
      s.fragmentShader =
        'uniform sampler2D finishMap, mirrorMap, occlusionMap; uniform mat4 mirrorView; uniform bool baked; uniform float shadowPhase;\n' + s.fragmentShader;
    }
    // A soft reflection of the lower OLED on the porcelain and the table.
    // Keep it in the existing surface pass and let it recede with the phone.
    const phone = `
      if (phoneLight.w>0. && studioP.x>.14 && studioP.z>.05) {
        vec3 delta=phoneLight.xyz-studioP;
        float light=smoothstep(.0,.065,-delta.z)*(1.-smoothstep(.042,.192,length(delta)));
        vec3 surfaceN=inverseTransformDirection(normal,viewMatrix);
        float edge=max(.0,dot(surfaceN,normalize(delta)));
        outgoingLight+=phoneLight.w*vec3(.036,.048,.106)*light*edge;
      }
    `;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      ({ desk, wall, prop, cloth, page, slats, cabinet, floor, enamel }[kind] || '') +
        (kind === 'desk' || kind === 'prop' ? phone : '') + '\n#include <opaque_fragment>',
    );
  };
  material.customProgramCacheKey = () => kind + '-daylight';
}
export function oakFinish(renderer) {
  const loader = new T.TextureLoader();
  const occlusion = loader.load('/rooms/studio/desk-occlusion.webp');
  const wood = loader.load('/rooms/studio/wood-table.jpg');
  occlusion.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  wood.wrapS = wood.wrapT = T.RepeatWrapping;
  wood.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return {
    grain: wood,
    occlusion,
    get version() {
      return wood.version + occlusion.version;
    },
  };
}
export function buildRoom(renderer, scene, items, wood) {
  const uniforms = {
    leaves: { value: foliage() },
    finishMap: { value: wood.grain },
    occlusionMap: { value: wood.occlusion },
    baked: { value: false },
    shadowPhase: { value: 0 },
    seconds: { value: 0 },
    shadowTaps: { value: 24 },
    notebookCenter: { value: new T.Vector2(-0.336, 0.158) },
    graphite: { value: new T.Vector4(-0.007, 0, Math.sin(-0.39), Math.cos(-0.39)) },
    bandX: { value: 0.037 },
    coverGap: { value: 0.13 },
    illumination: { value: 0 },
    dusk: { value: 0 },
    wet: { value: 0 },
    sunlightSlope: { value: new T.Vector2(1.47, -0.54) },
    phoneLight: { value: new T.Vector4(0, 0, 0, 0) },
    screenTint: { value: new T.Vector3() },
  };
  // PMREM is a render target with no CPU image. Recreate it when a
  // suspended browser restores the GL context.
  scene.environment = environment(renderer);
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    // The lost context has already released its buffers and textures.
    scene.environment = environment(renderer);
  });
  scene.environmentIntensity = 0.21;
  const finishes = { 'Linen cover': 'cloth', 'Desk sketch': 'page', 'Guest code': 'page', Flyleaf: 'page' };
  for (const obj of items) {
    scene.add(obj);
    obj.traverse((m) => {
      if (!m.isMesh) return;
      if (m.name === 'Steam') m.material.uniforms.dusk = uniforms.dusk;
      const group = [].concat(m.material);
      if (group.every((mt) => !mt.transparent) && !group[0].isShaderMaterial)
        m.castShadow = m.receiveShadow = true;
      for (const material of group) {
        if (material.isMeshStandardMaterial && !Object.hasOwn(material, 'onBeforeCompile'))
          daylight(material, uniforms, finishes[m.name]);
      }
    });
  }
  furniture(scene, (material, kind) => daylight(material, uniforms, kind));
  const sun = new T.DirectionalLight(0xffe5ce, 8.9);
  sun.position.set(-1.45, 1.09, 0.556);
  sun.target.position.set(0.02, 0.09, 0.016);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -1.08,
    right: 1.08,
    top: 0.91,
    bottom: -0.91,
    near: 0.1,
    far: 3.64,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00018;
  sun.shadow.normalBias = 0.0008;
  const bounce = new T.DirectionalLight(0xffe2b9, 0.27);
  bounce.position.set(0.34, -0.8, 0.73);
  const rim = new T.DirectionalLight(0xd7e8ff, 0.21);
  rim.position.set(0.81, 0.62, -0.39);
  const hemi = new T.HemisphereLight(0xf0f7ff, 0xe6bd9a, 0.46);
  const card = new T.DirectionalLight(0xf5f8ff, 0.69);
  card.position.set(-0.32, 0.02, 1);
  // A small source inside the active screen illuminates the deck on
  // wake-up. A second source is tucked into the fluted wall behind the books.
  const lcd = new T.PointLight(0xff9e73, 0, 0.69, 1.8);
  lcd.position.set(-0.038, 0.227, 0.037);
  const strip = new T.PointLight(0xffa04d, 0, 1.2, 1.7);
  strip.position.set(0.327, 0.281, -0.506);
  const lights = { Sun: sun, Bounce: bounce, Rim: rim, Sky: hemi, Card: card, LCD: lcd, Cove: strip };
  for (const [name, lamp] of Object.entries(lights)) {
    lamp.name = name;
    scene.add(lamp);
  }
  scene.add(sun.target);
  const colors = [
    [sun, 0x99aaff],
    [hemi, 0x89a4ff],
    [bounce, 0xce7355],
    [rim, 0xa4c3ff],
    [card, 0xa9c1ff],
  ].map(([light, hex]) => [light, light.color.clone(), new T.Color(hex)]);
  const { lerp } = T.MathUtils;
  const monitor = document.getElementById('mac');
  const low = new T.Color(0xffbf83), high = new T.Color(0xffebdb);
  const slope = uniforms.sunlightSlope.value;
  const sunColor = colors[0][1];
  const handset = scene.getObjectByName('Phone');
  const oled = new T.Vector3();
  let palette, lastAngle, elevation;
  function illuminate(time, power, dusk = 0) {
    const now = Date.now();
    // Move both the window projection and the sun together. A 20-second
    // change is below one texel in the shadow map. Reuse it in between.
    const angle = Math.floor(now / 20000);
    const sunMoved = lastAngle !== angle;
    if (sunMoved) {
      lastAngle = angle;
      const local = new Date(now);
      const hours = local.getHours() + local.getMinutes() / 60 + local.getSeconds() / 3600;
      const arc = ((hours - 13) * Math.PI) / 12;
      elevation = Math.max(0, Math.cos(arc));
      slope.set(1.63 - 0.25 * elevation, -0.54 - 0.079 * Math.sin(arc));
      sun.position.set(-slope.x, 1, -slope.y).add(sun.target.position);
      sunColor.lerpColors(low, high, elevation);
    }
    const rain = time ? shower(now) : 0;
    uniforms.wet.value = rain;
    const wallpaper = monitor?.dataset.wallpaper || 'ember';
    if (palette !== wallpaper) {
      palette = wallpaper;
      // Warm glass, turquoise Pacific, and violet twilight each light the
      // keyboard and the satin top differently at night.
      lcd.color.setHex(palette === 'ember' ? 0xff9970 : palette === 'coast' ? 0x91dbff : 0xb6baff);
      uniforms.screenTint.value.set(lcd.color.r, lcd.color.g, lcd.color.b);
    }
    uniforms.baked.value = wood.occlusion.version > 0;
    uniforms.seconds.value = time;
    uniforms.dusk.value = dusk;
    if (handset && dusk > 0.01) {
      handset.getWorldPosition(oled);
      uniforms.phoneLight.value.set(oled.x, oled.y - 0.034, oled.z + 0.01,
        dusk * (1 - T.MathUtils.smoothstep(oled.y, 0.09, 0.157)));
    } else uniforms.phoneLight.value.w = 0;
    uniforms.illumination.value = power * lerp(1, 2.3, dusk);
    for (const [light, day, night] of colors) light.color.lerpColors(day, night, dusk);
    scene.environmentIntensity = lerp(0.156, 0.021, dusk);
    sun.intensity = lerp(10.7 + 2.24 * elevation, 0.15, dusk) * (1 - 0.77 * rain);
    bounce.intensity = lerp(0.19, 0.051, dusk);
    hemi.intensity = lerp(0.331 + rain * 0.31, 0.077 + rain * 0.015, dusk);
    rim.intensity = lerp(0.21, 0.38, dusk);
    card.intensity = lerp(0.28, 0.041, dusk);
    strip.intensity = 0.07 * dusk;
    lcd.intensity = power * lerp(0.049, 0.25, dusk);
    return sunMoved;
  }
  illuminate.uniforms = uniforms;
  return illuminate;
}
