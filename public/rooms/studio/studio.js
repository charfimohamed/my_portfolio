import * as T from '/vendor/three180/three.module.min.js';
import { makeHandset, handsetDisplay } from './handset.js';
import { chair } from './furniture.js';
import { makeStillLife } from './still-life.js';
import { bindNotebook } from './notebook.js';
import { makeMac, makePowerLead } from './imac.js';
import { makeStudy } from './study.js';
import { makeInputs } from './inputs.js';
import { deskInteractions } from './desk-interactions.js';
import { buildRoom } from './atelier.js';
import { deskReflection } from './reflection.js';
import { display } from './display.js';
import { temporalHistory, resolve } from './temporal.js';

const { lerp, smoothstep, degToRad } = T.MathUtils;

// Keep the keyboard and display in focus while the chair and wall fall away.
function optics(renderer, shadowPhase) {
  const high = renderer.extensions.has('EXT_color_buffer_float');
  const history = temporalHistory();
  const frame = new T.WebGLRenderTarget(1, 1, {
    type: high ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  });
  // Scatter only high energy light, before exposure and gamma. The
  // quarter-size pyramid keeps a broad penumbra cheap even on Retina.
  const highlights = new T.WebGLRenderTarget(1, 1, {
    type: frame.texture.type,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const scene = new T.Scene(),
    eye = new T.Camera();
  const size = new T.Vector2();
  const u = {
    ...history.uniforms,
    image: { value: frame.texture },
    zMap: { value: frame.depthTexture },
    glare: { value: highlights.texture },
    shift: { value: new T.Vector2() },
    spread: { value: 1 },
    resolution: { value: size },
    fade: { value: 1 },
    focus: { value: 1 },
    aoTaps: { value: 12 },
    lensTaps: { value: 18 },
  };
  const develop = `
   vec3 develop(vec3 col){
     vec3 scatter=textureLod(glare,st,1.7).rgb*.059+textureLod(glare,st,3.6).rgb*.085;
     col+=scatter*vec3(1.,.91,.82)*fade;
     col=pow(max(col,vec3(.0)),vec3(1./2.2));
     vec2 dist=st-.5;
     vec3 grade=max(vec3(.0),col*1.129-.051);
     vec3 excess=max(grade-.838,vec3(.0));
     grade=grade-excess+excess/(1.+4.63*excess);
     grade*=1.045-.573*dot(dist,dist);
     grade+=.009*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5);
     return mix(col,grade,fade);
   }`;
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
   uniform sampler2D image,zMap,glare;
   uniform vec2 resolution,shift;
   uniform float focus,fade,spread;
   uniform int aoTaps,lensTaps;
   varying vec2 st;
   ${resolve}
   ${develop}
   float eyeDepth(vec2 uv){
     return .06*6./(6.-texture2D(zMap,uv).r*5.94);
   }
   float grain(vec2 uv) {
     return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));
   }
   // Reconstruct eye-space positions from the same off-axis projection
   // used for the display. Short pairs of rays sample the local horizon
   // where objects meet, without shading flat, sloping surfaces.
   vec3 positionAt(vec2 uv,float z) {
     vec2 xy=(uv-.5+shift)*vec2(resolution.x/resolution.y,1.)*spread;
     return vec3(xy,-1.)*z;
   }
   float ambient(vec3 point,vec3 n,float seed){
     float sum=0.;
     float r=seed*6.283185;
     vec2 dir=vec2(cos(r),sin(r));
     for(int i=0;i<aoTaps;i++){
       float size=(float(i)+.93)/float(aoTaps);
       vec2 uv=st+dir*(.019*size*size+.001)/vec2(resolution.x/resolution.y,1.);
       vec3 sampleP=positionAt(uv,eyeDepth(uv));
       vec3 delta=sampleP-point;
       float d2=dot(delta,delta);
       float occ=max(0.,dot(delta,n)*inversesqrt(d2+.0000008)-.14);
       sum+=occ/(1.+d2*1297.);
       dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     return 1.-min(.46,sum*1.224/float(aoTaps));
   }
   void main(){
     float z=eyeDepth(st);
     float d=abs(focus/z-1.);
     float radius=clamp((d-.092)*.019,0.,.009)*resolution.y*fade;
     if(z<focus) radius*=mix(.2,1.,smoothstep(.27,.53,d));
     float seed=grain(gl_FragCoord.xy)+rotation;
     vec3 position=positionAt(st,z);
     vec3 normal=normalize(cross(dFdx(position),dFdy(position)));
     vec4 sampleColor=texture2D(image,st);
     // The HTML display covers these pixels. Skip the depth and lens taps.
     if(sampleColor.a==0.){gl_FragColor=vec4(0.,0.,0.,historyWeight<0.?1.:0.);return;}
     vec3 col=sampleColor.rgb;
     float contact=aoTaps==0?1.:ambient(position,normal,seed);
     if(radius>.44){
       vec3 sharp=col;
       vec2 ray=vec2(cos(seed*6.28),sin(seed*6.28))*radius;
       float weight=1.;
       for(int i=0;i<lensTaps;i++){
         vec2 tap=st+ray*sqrt((float(i)+.5)/float(lensTaps))/resolution;
         float a=smoothstep(-.16,-.02,eyeDepth(tap)-z);
         col+=texture2D(image,tap).rgb*a;
         weight+=a;
         ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
       }
       col=mix(sharp,col/weight,smoothstep(.44,1.23,radius));
     }
     col*=mix(1.,contact,fade);
     if(historyWeight<0.) gl_FragColor=vec4(develop(col),1.);
     else gl_FragColor=vec4(accumulate(col,z,texture2D(zMap,st).r,radius),z);
   }`,
    }),
  );
  scene.add(quad);
  quad.frustumCulled = false;
  const finish = quad.material;
  // Limit local contrast enhancement to subtle strokes. This pass stays
  // outside the feedback loop, so neither sharpening nor film grain builds up.
  const present = new T.ShaderMaterial({
    uniforms: { image: { value: null }, resolution: u.resolution, glare: u.glare, fade: u.fade },
    depthWrite: false,
    depthTest: false,
    vertexShader: finish.vertexShader,
    fragmentShader: `
      uniform sampler2D image,glare;
      uniform vec2 resolution;
      uniform float fade;
      varying vec2 st;
      ${develop}
      void main(){
        vec4 c=texture2D(image,st);
        if(c.a==0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
        vec2 x=vec2(1./resolution.x,0.),y=vec2(0.,1./resolution.y);
        vec3 avg=.25*(texture2D(image,st+x).rgb+texture2D(image,st-x).rgb+
                      texture2D(image,st+y).rgb+texture2D(image,st-y).rgb);
        vec3 limit=.002+.085*c.rgb;
        vec3 col=c.rgb+clamp((c.rgb-avg)*.39,-limit,limit);
        gl_FragColor=vec4(develop(col),1.);
      }`,
  });
  const bloom = new T.ShaderMaterial({
    uniforms: { image: u.image, resolution: u.resolution },
    depthWrite: false,
    depthTest: false,
    vertexShader: finish.vertexShader,
    fragmentShader: `
      uniform sampler2D image;
      uniform vec2 resolution;
      varying vec2 st;
      void main(){
        vec2 d=1./resolution;
        vec3 c=.25*(texture2D(image,st+d).rgb+texture2D(image,st-d).rgb+
                     texture2D(image,st+vec2(d.x,-d.y)).rgb+texture2D(image,st+vec2(-d.x,d.y)).rgb);
        float power=dot(c,vec3(.28,.56,.16));
        gl_FragColor=vec4(min(c,vec3(4.))*smoothstep(.51,1.6,power),1.);
      }`,
  });
  function paint() {
    quad.material = finish;
    renderer.render(scene, eye);
  }
  function shoot(world, cam, distance, pass, level, time, reset, zoom) {
    const temporal = high && time > 0 && level < 3;
    u.aoTaps.value = temporal ? [8, 5, 3][level] : [12, 8, 5, 0][level];
    u.lensTaps.value = temporal ? [12, 8, 5][level] : [18, 12, 8, 5][level];
    const samples = temporal || level >= 2 ? 0 : Math.min(4, renderer.capabilities.maxSamples);
    if (frame.samples !== samples) {
      frame.dispose();
      frame.samples = samples;
    }
    renderer.getDrawingBufferSize(size);
    frame.setSize(size.x, size.y);
    highlights.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4));
    if (!temporal) history.release();
    const output = temporal && history.begin(cam, size, time, reset, zoom, level === 2);
    shadowPhase.value = u.rotation.value;
    u.shift.value.set(cam.projectionMatrix.elements[8] * 0.5, cam.projectionMatrix.elements[9] * 0.5);
    u.spread.value = 2 / cam.projectionMatrix.elements[5];
    u.fade.value = 1 - pass;
    u.focus.value = distance;
    const buffers = renderer.state.buffers;
    buffers.depth.setMask(true);
    buffers.color.setMask(true);
    renderer.setRenderTarget(frame);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    try {
      renderer.render(world, cam);
    } finally {
      if (temporal) history.restore(cam);
    }
    renderer.setRenderTarget(highlights);
    quad.material = bloom;
    renderer.render(scene, eye);
    renderer.setRenderTarget(output || null);
    paint();
    if (temporal) {
      history.commit();
      renderer.setRenderTarget(null);
      present.uniforms.image.value = output.texture;
      quad.material = present;
      renderer.render(scene, eye);
    }
  }
  return {
    shoot,
    paint,
    release() {
      frame.dispose();
      highlights.dispose();
      history.release();
      present.uniforms.image.value = null;
    },
  };
}

export function createStudio(renderer, arrival, wood) {
  const stage = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.06, 6);
  const computer = makeMac();
  const monitor = arrival ? display(computer) : null;
  if (!monitor) {
    // Fill depth before drawing the room. The browser composites the desktop
    // over this cutout, which covers most of the viewport during the approach.
    computer.screen.renderOrder = -1;
    computer.screen.material.colorWrite = false;
  }
  const desktop = document.getElementById('mac');
  const bookTarget = document.getElementById('desk-book');
  const projection = new T.Matrix4();
  const local = new T.Matrix4();

  // The LCD is one composited layer. Resizing #mac every frame used to
  // invalidate the icon grid, SVG rasterization and Finder window bounds.
  const bar = desktop?.querySelector('.mc-bar');
  const status = desktop?.querySelectorAll('.mc-bar .mc-space ~ *');
  const icons = desktop?.querySelector('.mc-launch');
  const dock = desktop?.querySelector('#mac-dock');
  const glare = desktop?.querySelector('.mc-glare');
  let surfaceHeight = 0,
    offsetX = 0,
    offsetY = 0;

  function project(width, height, span, clock, reading) {
    const { screenWidth: w, screenHeight: h } = computer;
    const aspect = width / height;
    const compact = width < 900 || height < 540 || aspect < 1.22 || aspect > 2.35;
    // Keep a single 16:9 surface all the way through the camera move.
    // On narrow phones we reveal the compact menu after the bezel passes.
    const sh = compact ? 810 : Math.max(height, (width * h) / w);
    const sw = (sh * w) / h;
    local.makeScale(w / sw, -h / sh, 1).setPosition(-w / 2, h / 2, 0);
    projection.makeScale(width / 2, -height / 2, 1).setPosition(width / 2, height / 2, 0);
    projection
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(computer.screen.matrixWorld)
      .multiply(local);
    const el = projection.elements;
    // The top of the display passes behind the lens as we look down.
    // Keep the CSS surface out of the inverted projection.
    desktop.style.visibility = el[15] < 0.001 ? 'hidden' : '';
    if (el[15] < 0.001) return;
    projection.multiplyScalar(1 / el[15]);
    el[2] = el[6] = el[14] = 0;
    el[10] = 1;
    const matrix = 'matrix3d(' + el.join(',') + ')';
    if (surfaceHeight !== sh) {
      surfaceHeight = sh;
      for (const layer of [desktop, target]) {
        layer.style.width = sw + 'px';
        layer.style.height = sh + 'px';
      }
    }
    desktop.style.transform = matrix;
    if (clock === 0 && !reading) {
      target.style.transform = matrix;
      if (bookTarget) projectBook(width, height);
    }
    // As the physical edges leave the frame, keep the Dock and icons
    // pinned to the visible edges without a layout or a texture resize.
    const x = compact ? 0 : Math.max(0, ((w - span * aspect) * sw) / (2 * w));
    const y = compact ? 0 : Math.max(0, ((h - span) * sh) / (2 * h));
    if (x !== offsetX || y !== offsetY) {
      offsetX = x;
      offsetY = y;
      bar.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      for (const item of status) item.style.transform = 'translateX(' + -2 * x + 'px)';
      icons.style.transform = 'translate(' + -x + 'px,' + y + 'px)';
      dock.style.transform = 'translateY(' + -y + 'px)';
    }
    desktop.classList.toggle('mc-arrive', compact && clock > 0);
    const visibility = compact && clock > 0 ? String(1 - smoothstep(clock, 0.42, 0.84)) : '';
    bar.style.opacity = icons.style.opacity = dock.style.opacity = visibility;
    if (glare) glare.style.opacity = (1 - smoothstep(clock, 0.42, 1.84)) * (1 - hover * 0.45);
  }
  const secondsUniform = { value: 0 };
  const inputs = makeInputs(),
    study = makeStudy(secondsUniform);
  const books = study.getObjectByName('Books');
  books.scale.setScalar(0.84);
  books.position.set(-0.886, 0, 0.113);
  inputs.position.z = -0.041;
  study.position.set(-0.039, 0, -0.015);
  const seat = chair();
  stage.add(seat);
  const phone = makeHandset();
  phone.position.set(0.349, 0, 0.048);
  const phoneRest = phone.getObjectByName('Phone').position.clone().applyQuaternion(phone.quaternion).add(phone.position);
  let guideFocus = 0;
  const oled = !monitor && handsetDisplay(phone, camera);
  const stillLife = makeStillLife();
  const notebook = stillLife.getObjectByName('Notebook');
  // Cover and page block in metres. Project the actual closed book so the
  // hit area follows the camera, including on a tilted phone composition.
  const cover = new T.Box3(new T.Vector3(-0.052, 0, -0.075), new T.Vector3(0.05, 0.014, 0.075));
  const bounds = new T.Box3();
  let bookWidth, bookHeight;
  function projectBook(width, height) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(notebook.matrixWorld);
    bounds.copy(cover).applyMatrix4(projection);
    const { min, max } = bounds;
    // Only resize on viewport changes. Drift is a compositor translation.
    if (width !== bookWidth || height !== bookHeight) {
      bookWidth = width;
      bookHeight = height;
      bookTarget.style.width = Math.max(44, (max.x - min.x) * width * 0.51) + 'px';
      bookTarget.style.height = Math.max(44, (max.y - min.y) * height * 0.51) + 'px';
    }
    const x = (2 + min.x + max.x) * 0.25 * width;
    const y = (2 - min.y - max.y) * 0.25 * height;
    bookTarget.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)';
  }
  const objects = [computer.object, inputs, study, stillLife, phone, makePowerLead()];
  const light = buildRoom(renderer, stage, objects, wood);
  const poseNotebook = bindNotebook(notebook, light.uniforms);
  const focus = new T.Vector3();
  const page = new T.Vector3();
  const action = document.getElementById('take-code');
  // Place the accessible hit area on the paper, including after a resize.
  function projectPage(width, height) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(notebook.matrixWorld);
    page.set(-0.0008, 0.00755, 0.052).applyMatrix4(projection);
    const x = (1 + page.x) * 0.5 * width;
    const y = (1 - page.y) * 0.5 * height;
    page.set(0.0477, 0.00755, 0.052).applyMatrix4(projection);
    const dx = (1 + page.x) * 0.5 * width - x;
    const dy = (1 - page.y) * 0.5 * height - y;
    action.style.setProperty('--page-width', 2 * Math.hypot(dx, dy) + 'px');
    action.style.setProperty('--page-position', 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' +
      Math.atan2(dy, dx) + 'rad)');
  }
  const reflection = deskReflection(
    renderer,
    stage,
    objects,
    computer.screen,
    desktop?.querySelector('.mc-paper'),
  );
  Object.assign(light.uniforms, reflection.uniforms);
  const controls = !monitor ? deskInteractions(camera, inputs, study) : null;
  const lens = optics(renderer, light.uniforms.shadowPhase);
  let lastWood;
  let dusk = +document.body.classList.contains('dusk'),
    duskTarget = dusk;
  window.addEventListener('studio-light', (e) => {
    duskTarget = +!!e.detail;
    still = undefined;
  });
  const coverage = new T.Vector2(),
    center = new T.Vector3();
  const ax = degToRad(5);
  const halfTan = 2 * Math.tan(degToRad(camera.fov / 2));
  const target = document.querySelector('#screen-start');
  const touch = matchMedia('(pointer:coarse)');
  let ready = false,
    active = false,
    hover = 0,
    last = 0;
  // Retain the resolved optical pass while reduced motion is active.
  // Reset it on resize, a completed wood texture load, or a context swap.
  let still;
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    still = undefined;
    ready = false;
  });
  const hoverDevice = matchMedia('(hover: hover)');
  const onScreen = () => hoverDevice.matches && target.matches(':hover, :focus-visible');
  function draw(args) {
    const { width, height, time, clock, look, motion, level = 0, reading = 0 } = args;
    // Control Center can change the light while the desk is off screen.
    if (!active) dusk = duskTarget;
    active = true;
    const freeze = !motion && !monitor;
    if (
      freeze &&
      still?.width === width &&
      still.height === height &&
      still.version === wood.version &&
      still.bufferWidth === renderer.domElement.width &&
      still.bufferHeight === renderer.domElement.height
    ) {
      lens.paint();
      return;
    }
    still = undefined;
    const seconds = motion ? clock : 0;
    const aspect = width / height,
      mobile = aspect <= 0.95;
    const bookChanged = poseNotebook(reading);
    const phoneZoom = args.phoneZoom || 0;
    const movingPhone = oled && oled.lift(phoneZoom);
    // Follow the narration to the real handset, then pull back when the
    // visitor is invited to look for the code. Easing also covers skips.
    const t = args.guideTime || 0;
    const attention = smoothstep(t, 1.05, 6.8) * (1 - smoothstep(t, 10.2, 13.3));
    const dt = Math.max(0, Math.min(0.1, time - last));
    guideFocus = motion && mobile ? T.MathUtils.damp(guideFocus,attention,3.65,dt) : 0;
    if (guideFocus<.0001) guideFocus=0;
    const zoom = T.MathUtils.smootherstep(reading, 0, 0.74);
    seat.visible = !mobile;
    seat.scale.y = 1 + 0.39 * (1 - smoothstep(aspect, 0.96, 1.27));
    const align = smoothstep(seconds, 0.04, monitor ? 3.54 : 1.05);
    const enter = smoothstep(seconds, 0.04, monitor ? 5.63 : 1.85);
    // Touch visitors need a stationary target under their thumb.
    const drift = motion && !touch.matches ? 1 - align : 0;
    const { screenWidth: w, screenHeight: h } = computer;
    const windowH = (monitor ? 0.957 : 1) * Math.min(h, w / aspect);

    // Keep the cup and keys within reach across different screen shapes.
    const narrow = 1 - smoothstep(aspect, 0.54, 0.73);
    const span = mobile ? Math.max(1.25, (0.825 + 0.056 * narrow) / aspect) : Math.max(0.779, 1.337 / aspect);
    const deskSpan = lerp(lerp(Math.log(span),Math.log(.443),guideFocus), Math.log(windowH), enter);
    // Leave headroom for the fore-edge at the apex of the page turn.
    const arc = Math.sin(Math.PI * smoothstep(reading, 0.50, 0.87));
    const spread = Math.max(0.191 + 0.041 * arc, 0.231 / aspect);
    const projectedHeight = Math.exp(lerp(lerp(deskSpan, Math.log(spread), zoom), Math.log(0.165), phoneZoom));
    // Until the monitor fills the view, the film covers the whole glass.
    // Then crop the film gate to the viewer’s aspect without letterboxing.
    coverage.set(Math.min(1, (projectedHeight * aspect) / w), Math.min(1, projectedHeight / h));
    const distance = projectedHeight / halfTan;
    let yaw =
      lerp(mobile ? lerp(-0.147, 0.154, narrow) : 0.263, 0, align) +
      drift * (0.045 * look.x + 0.011 * Math.sin(time * 0.34));
    let pitch =
      lerp(mobile ? 0.21 : 0.164, ax, align) + drift * (0.021 * look.y + 0.004 * Math.cos(time * 0.43));
    center.set(0, lerp(mobile ? 0.192 : 0.205, computer.screen.parent.position.y, align), 0);
    if (guideFocus) {
      center.lerp(phoneRest,(1-(1-guideFocus)**2.1)*(1-enter));
      yaw=lerp(yaw,.145,guideFocus*(1-align));
      pitch=lerp(pitch,.305,guideFocus*(1-align));
    }
    if (reading) {
      // Lead the dolly with the pan. As the cover swings out to the left,
      // reframe from the centre of the closed book to its binding.
      focus.set(-0.0496 * smoothstep(reading, 0.32, 0.8), 0.007, 0);
      focus.applyQuaternion(notebook.quaternion).add(notebook.position);
      center.lerp(focus, 1 - (1 - zoom) ** 2);
      yaw = lerp(yaw, notebook.rotation.y - 0.043, zoom);
      pitch = lerp(pitch, 1.445, zoom);
    }
    if (phoneZoom) {
      // Centre the turn on the glass before closing the last few centimetres.
      center.lerp(oled.centre, 1 - (1 - phoneZoom) ** (mobile ? 1.88 : 1.55));
      yaw = lerp(yaw, phone.rotation.y, phoneZoom);
      pitch = lerp(pitch, oled.pitch, phoneZoom);
    }
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(distance)
      .add(center);
    camera.lookAt(center);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = mobile
      ? -0.022 * narrow * (1 - align)
      : -lerp(0.286, 0.316, smoothstep(aspect, 1.3, 2.0)) * (1 - align);
    camera.projectionMatrix.elements[9] =
      (mobile ? lerp(-0.327, -0.392, smoothstep(aspect, 0.48, 0.68)) : -0.047) * (1 - align);
    camera.projectionMatrix.elements[8] *= 1 - zoom - phoneZoom;
    camera.projectionMatrix.elements[9] *= 1 - zoom - phoneZoom;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    if (glare) glare.style.transform = 'translateX(' + (-look.x * 7.2).toFixed(2) + '%)';
    last = time;
    hover = motion ? T.MathUtils.damp(hover, clock === 0 && onScreen() ? 1 : 0, 10, Math.max(0, dt)) : 0;

    secondsUniform.value = time;
    controls?.update(motion);
    dusk = motion ? T.MathUtils.damp(dusk, duskTarget, 4.2, dt) : duskTarget;
    const wake = smoothstep(seconds, 0, 0.54);
    const power = monitor ? 0.34 + 0.15 * hover : 0.29 + 0.16 * hover + 0.71 * wake;
    light.uniforms.shadowTaps.value = [24, 16, 10, 6][level];
    const sunMoved = light(time, power, dusk);
    monitor?.simulate(renderer, arrival, args, seconds, coverage, hover);
    const shadows = renderer.shadowMap;
    const { enabled, type, autoUpdate, needsUpdate } = shadows;
    try {
      Object.assign(shadows, {
        enabled: true,
        type: T.PCFSoftShadowMap,
        autoUpdate: false,
        needsUpdate: !ready || sunMoved || movingPhone || bookChanged,
      });
      if (enter < 0.57) reflection.render(camera, time, power + dusk * 0.56, !ready || freeze, level);
      const reset = !ready || lastWood !== wood.version;
      lens.shoot(
        stage, camera, distance, smoothstep(seconds, 3.07, 5.81), level,
        monitor || !motion ? 0 : time, reset, bookChanged ? 1 : smoothstep(seconds, 0.03, 0.34),
      );
      lastWood = wood.version;
      if (!monitor) {
        project(width, height, projectedHeight, seconds, reading);
        if (reading > 0.8) projectPage(width, height);
        if (!reading && !seconds) oled.project(width, height, phoneZoom);
      }
      ready = true;
      if (freeze)
        still = {
          width,
          height,
          version: wood.version,
          bufferWidth: renderer.domElement.width,
          bufferHeight: renderer.domElement.height,
        };
    } finally {
      Object.assign(shadows, { enabled, type, autoUpdate, needsUpdate });
    }
  }
  function release() {
    if (!active) return;
    active = false;
    still = undefined;
    if (!monitor) {
      desktop.style.visibility = '';
      surfaceHeight = offsetX = offsetY = 0;
      bookWidth = bookHeight = 0;
      for (const item of [bar, icons, dock, ...status]) {
        item.style.removeProperty('transform');
        item.style.removeProperty('opacity');
      }
    }
    controls?.reset();
    monitor?.release();
    lens.release();
    reflection.release();
  }
  return { draw, release, stage, camera, computer, inputs, study, wood };
}
