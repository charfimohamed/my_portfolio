import * as T from '/vendor/three180/three.module.min.js';

// Put the same window in the polished metal as on the wall. The light cards
// are outside the view, and the diffuse floor is warm enough to tint the chin.
function environment(renderer) {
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
  return env;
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
      branch(ax, ay, angle + side * (0.17 + 0.56 * rand()), len * (0.57 + rand() * 0.32), w * 0.63, level - 1);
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
  uniform vec2 mouseTravel;
  // Project the mullions on the desk and back wall from a single direction.
  float frame(vec2 p){
    float side=abs(fract(p.x*1.37+.49)-.5);
    float edge=.068+.932*smoothstep(.009,.043,side);
    return edge*(.26+.74*smoothstep(.006,.033,abs(p.y-.04)));
  }
  float sunbeam(vec3 p){
    vec2 uv=vec2(p.x+1.56*p.y,p.z-.334*p.y);
    uv.x+=.73*uv.y+.004*sin(.182*seconds);
    float aperture=smoothstep(-1.07,-.99,uv.x)*(1.-smoothstep(.74,.86,uv.x));
    vec2 st=vec2(.395+uv.x*.635, .781+uv.y*.804);
    st+=.005*vec2(sin(.6*seconds+st.y*11.),cos(.41*seconds+st.x*7.));
    float tree=texture2D(leaves,st).r;
    float direct=aperture*frame(uv)*mix(.015,1.,tree);
    // A second gap between leaves falls across the cup and the keyboard.
    float spot = smoothstep(.02,.19,uv.x)*(1.-smoothstep(.24,.37,uv.y));
    direct=max(direct,spot*(.74+.26*tree)*smoothstep(.065,.117,uv.y)*frame(uv));
    // Cool skylight and the display are diffuse sources after sunset.
    return mix(.015+.985*direct,.62+.38*direct,dusk);
  }
  float rounded(vec2 p,vec2 r,float radius){
    vec2 d=abs(p)-r+radius;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
  }
  float ao(float d,float sharp,float soft){
    return (1.-.61*exp(-max(d,0.)*sharp))*(1.-.38*exp(-max(d,0.)*soft));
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
    studioP=(modelMatrix*vec4(transformed,1.)).xyz;
  `,
      );
    s.fragmentShader = lightCode + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    #include <lights_fragment_end>
    float sunlight=sunbeam(studioP);
    reflectedLight.directDiffuse*=sunlight;
    reflectedLight.indirectDiffuse*=.89+.11*sunlight;
    reflectedLight.directSpecular*=sunlight;
  `,
    );
    const desk = `
    vec2 q=studioP.xz;
    vec2 foot=q-vec2(0.,-.0115);
    float ambient=ao(rounded(foot,vec2(.065,.0735),.0054),274.,19.);
    ambient*=ao(rounded(q-vec2(.4,.005),vec2(.112,.078),.005),230.,19.);
    ambient*=ao(length(q-vec2(.302,.172))-.044,171.,20.);
    ambient*=.99-.51*exp(-length((q-vec2(0.,-.04))*vec2(3.,9.)));
    ambient*=.99-.23*exp(-max(0.,q.y+.398)*10.);
    // Broad bounced light under the display and a grazing sheen across the grain.
    vec3 view=normalize(cameraPosition-studioP);
    float sheen=pow(1.-max(.0,view.y),3.);
    float sky=.014+.17*exp(-pow(abs(view.x+.46)*3.5,2.));
    // Soft grounding in the region where the monitor blocks the skylight.
    float shade=exp(-pow(abs(q.y+.056)*5.7,2.)-pow(abs(q.x-.09)*2.71,4.));
    ambient*=1.-.37*shade;
    outgoingLight+=mix(vec3(.92,.94,1.),vec3(.057,.114,.24),dusk)*sheen*sky*.91;
    // Intersect the mirror ray with the front glass. A broad lobe from
    // the satin varnish lets the colour bleed into the grain at grazing angles.
    vec3 ray=vec3(-view.x,view.y,-view.z);
    vec3 hit=studioP+ray*((studioP.z+.087*(studioP.y-.302))/max(.2,-ray.z-.087*ray.y));
    float across=1.-smoothstep(.209,.334,abs(hit.x));
    float rail=smoothstep(.036,.09,hit.y)*(1.-smoothstep(.134,.19,hit.y));
    float screen=smoothstep(.088,.22,hit.y)*(1.-smoothstep(.375,.604,hit.y));
    vec3 picture=mix(vec3(.155,.029,.056),vec3(.027,.091,.312),smoothstep(-.18,.133,hit.x));
    // A broad spectral lobe from the saturated lower part of the display.
    float lobe=exp(-2.12*pow(abs(q.x+.032)*2.63,2.)-pow(abs(q.y-.182)*6.17,2.));
    vec3 spill=mix(vec3(.198,.063,.168),vec3(.039,.142,.424),smoothstep(-.28,.033,q.x));
    outgoingLight+=spill*illumination*(.17+1.4*detail)*lobe*(dusk+.09);
    float gloss=1.15+1.74*detail;
    outgoingLight+=across*gloss*sheen*(vec3(.07,.071,.074)*rail+picture*screen*illumination);
    // Contact shadows of the long back edge of the keyboard and the curved mouse shell.
    // A low amber bounce follows the edge of the timber panelling.
    float warmth=exp(-length((q-vec2(.59,-.39))*vec2(4.8,2.67)));
    outgoingLight+=vec3(.64,.19,.036)*warmth*dusk*(.54+2.9*detail);
    vec2 keyboard=mat2(.999,-.044,.044,.999)*(q-vec2(-.016,.211));
    ambient*=1.-.25*exp(-max(0.,rounded(keyboard,vec2(.137,.056),.011))*109.);
    vec2 mouse=mat2(.993,-.12,.12,.993)*(q-vec2(.195,.223)-mouseTravel);
    ambient*=1.-.31*exp(-max(0.,rounded(mouse,vec2(.026,.049),.021))*78.);
    outgoingLight*=ambient;
  `;
    const wall = `
    vec2 plaster=studioP.xy*1365.;
    float textureGrain=fract(52.982*fract(dot(floor(plaster),vec2(.06711056,.00583715))));
    float shade=.89+.11*smoothstep(.0,.4,studioP.y)+.077*(textureGrain-.5);
    shade*=1.-.25*exp(-length((studioP.xy-vec2(.54,.42))*vec2(13.,.64)));
    shade*=.8+.20*smoothstep(-1.4,-.56,studioP.x);
    shade*=1.-.27*exp(-max(.0,studioP.y)*12.);
    shade*=1.-.14*exp(-length((studioP.xy-vec2(.11,.31))*vec2(2.7,3.4)));
    outgoingLight*=shade;
    vec2 wall=studioP.xy;
    float accent=exp(-abs(wall.x-.528)*9.3)*smoothstep(.0,.34,wall.y);
    float edge=exp(-length((wall-vec2(.572,.167))*vec2(6.1,3.5)));
    float blue=exp(-length((wall-vec2(-.41,.23))*vec2(2.4,3.8)));
    vec3 twilight=vec3(.021,.051,.113)*blue+vec3(.046,.068,.156)*pow(sunlight,3.);
    twilight*=mix(1.,.17,smoothstep(.1,.969,wall.y));
    outgoingLight*=mix(vec3(1.),vec3(.22,.33,.65),dusk);
    outgoingLight+=dusk*shade*(twilight*.62+vec3(.92,.21,.052)*(.28*accent+.68*edge));
    
  `;
    const prop = `
   // The upright blocks the sky at the bend in the foot. Its far edge
   // also receives the cool bounce from the screen side of the enclosure.
   float pedestal=(1.-smoothstep(.075,.082,studioP.y))*(1.-smoothstep(.067,.071,abs(studioP.x)))
     *(1.-smoothstep(.067,.077,studioP.z));
   float bend=1.-smoothstep(.0,.042,abs(studioP.z+.052));
   float inShade=.45*(1.-smoothstep(-.119,.074,studioP.z))+.13+.21*bend;
   outgoingLight*=1.-pedestal*inShade;
   outgoingLight+=pedestal*vec3(.02,.034,.061)*smoothstep(-.028,.059,studioP.z);
 `;
    if (kind === 'desk') {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec2 grain=studioP.zx/vec2(.91,1.34)+vec2(.172,.355);
     vec3 wood=texture2D(finishMap,grain).rgb;
     float detail=dot(wood,vec3(.36,.44,.2));
     vec3 oak=mix(vec3(.127,.052,.026),vec3(.585,.377,.195),clamp((detail-.089)*3.36,0.,1.));
     diffuseColor.rgb*=oak;
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(.58-detail*.48,.29,.59);
   `,
        );
      s.fragmentShader = 'uniform sampler2D finishMap;\n' + s.fragmentShader;
    }
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      (kind === 'desk' ? desk : kind === 'wall' ? wall : prop) + '\n#include <opaque_fragment>',
    );
  };
  material.customProgramCacheKey = () => kind + '-daylight';
}
function desk(scene, uniforms) {
  const oak = new T.MeshStandardMaterial({ color: 0xfff4e2, roughness: 0.55 });
  daylight(oak, uniforms, 'desk');
  const slab = new T.Mesh(new T.BoxGeometry(4.9, 0.051, 3.3), oak);
  slab.name = 'Oak desk';
  slab.position.set(0, -0.0255, 1.198);
  slab.receiveShadow = true;
  scene.add(slab);
  const wall = new T.MeshStandardMaterial({ color: 0xf9f8ee, roughness: 0.88 });
  daylight(wall, uniforms, 'wall');
  const plaster = new T.Mesh(new T.BoxGeometry(5.4, 3.3, 0.098), wall);
  plaster.name = 'Plaster wall';
  plaster.position.set(0, 0.973, -0.5);
  plaster.receiveShadow = true;
  scene.add(plaster);
  const slats = new T.MeshStandardMaterial({ color: 0x5a3b29, roughness: 0.53 });
  const bg = new T.MeshStandardMaterial({ color: 0x20160f });
  const batten = new T.BoxGeometry(0.024, 2, 0.04);
  // Oak battens turn the last part of the wall into an acoustic panel.
  const fins = new T.InstancedMesh(batten, slats, 54),
    matrix = new T.Matrix4();
  for (let i = 0; i < 54; i++) fins.setMatrixAt(i, matrix.makeTranslation(0.58 + 0.039 * i, 0.933, -0.418));
  const lining = new T.Mesh(new T.BoxGeometry(2.14, 2, 0.014), bg);
  lining.position.set(1.631, 0.934, -0.442);
  fins.name = 'Battens';
  lining.name = 'Lining';
  fins.receiveShadow = true;
  fins.castShadow = true;
  scene.add(fins, lining);
}
export function oakFinish(renderer) {
  const wood = new T.TextureLoader().load('/rooms/studio/wood-table.jpg');
  wood.wrapS = wood.wrapT = T.RepeatWrapping;
  wood.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return wood;
}
export function buildRoom(renderer, scene, items, wood) {
  const uniforms = {
    leaves: { value: foliage() },
    finishMap: { value: wood },
    seconds: { value: 0 },
    illumination: { value: 0 },
    dusk: { value: 0 },
    mouseTravel: { value: new T.Vector2() },
  };
  // PMREM is a render target with no CPU image. Recreate it when a
  // suspended browser restores the GL context.
  scene.environment = environment(renderer).texture;
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    // The lost context has already released its buffers and textures.
    scene.environment = environment(renderer).texture;
  });
  scene.environmentIntensity = 0.21;
  for (const obj of items) {
    scene.add(obj);
    obj.traverse((m) => {
      if (!m.isMesh) return;
      const group = [].concat(m.material);
      if (group.every((mt) => !mt.transparent) && !group[0].isShaderMaterial)
        m.castShadow = m.receiveShadow = true;
      for (const material of group) {
        if (material.isMeshStandardMaterial && !Object.hasOwn(material, 'onBeforeCompile') && !m.isInstancedMesh)
          daylight(material, uniforms);
      }
    });
  }
  desk(scene, uniforms);
  const sun = new T.DirectionalLight(0xffecd2, 6.75);
  sun.position.set(-1.4, 1, 0.32);
  sun.target.position.set(0.02, 0.09, 0.016);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1.08, right: 1.08, top: 0.91, bottom: -0.91, near: 0.1, far: 3.64 });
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
  const lcd = new T.PointLight(0xc2d5ff, 0, 0.69, 1.8);
  lcd.position.set(-0.038, 0.227, 0.037);
  const strip = new T.PointLight(0xffa04d, 0, 1.2, 1.7);
  strip.position.set(0.58, 0.291, -0.276);
  const lights = { Sun: sun, Bounce: bounce, Rim: rim, Sky: hemi, Card: card, LCD: lcd, Cove: strip };
  for (const [name, lamp] of Object.entries(lights)) {
    lamp.name = name;
    scene.add(lamp);
  }
  scene.add(sun.target);
  const surround = items[0].getObjectByName('White display surround');
  const chin = items[0].getObjectByName('Silver chin');
  const colors = [
    [sun, 0x99aaff],
    [hemi, 0x89a4ff],
    [bounce, 0xce7355],
    [rim, 0xa4c3ff],
    [card, 0xa9c1ff],
  ].map(([light, hex]) => [light, light.color.clone(), new T.Color(hex)]);
  const { lerp } = T.MathUtils;
  return (time, power, dusk = 0, travel) => {
    if (travel) uniforms.mouseTravel.value.copy(travel);
    uniforms.seconds.value = time;
    uniforms.dusk.value = dusk;
    uniforms.illumination.value = power * lerp(1, 2.3, dusk);
    for (const [light, day, night] of colors) light.color.lerpColors(day, night, dusk);
    scene.environmentIntensity = lerp(0.21, 0.031, dusk);
    sun.intensity = lerp(6.75, 0.21, dusk);
    bounce.intensity = lerp(0.27, 0.085, dusk);
    hemi.intensity = lerp(0.46, 0.113, dusk);
    rim.intensity = lerp(0.21, 0.38, dusk);
    card.intensity = lerp(0.69, 0.052, dusk);
    strip.intensity = 0.038 * dusk;
    lcd.intensity = power * lerp(0.049, 0.132, dusk);
    surround.material.emissiveIntensity = lerp(1, 0.075 + 0.49 * power, dusk);
    chin.material.emissiveIntensity = lerp(1, 0.045 + 0.19 * power, dusk);
  };
}
