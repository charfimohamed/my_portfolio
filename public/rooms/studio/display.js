import * as T from '/vendor/three180/three.module.min.js';
import { desktop } from './desktop.js';

const { smoothstep } = T.MathUtils;

// The browser frame lives on the display. The site inside it is rendered
// by the very same perspective camera that films the folding paper.
function browserChrome() {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const c = canvas.getContext('2d');
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  c.fillStyle = '#efeee9';
  c.fillRect(0, 0, 1920, 86);
  c.fillStyle = '#bdbab5';
  c.fillRect(0, 85, 1920, 1.5);
  ['#ff6058', '#ffbc2f', '#26c842'].forEach((color, i) => dot(43 + i * 37, 43, 11, color));
  c.fillStyle = '#dfdedb';
  c.beginPath();
  c.roundRect(546, 15, 828, 56, 15);
  c.fill();
  c.textAlign = 'center';
  c.fillStyle = '#3e4145';
  c.font = '500 26px -apple-system, Arial';
  c.fillText('mohamedcharfi.com', 960, 52);
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = '#686867';
  c.lineWidth = 3.7;
  c.stroke(
    new Path2D(
      'M184 29h34v28h-34ZM196 30v26M295 30L282 43L295 56M354 30L367 43L354 56M1724 37h-7v22h31v-22h-6M1732 47V23M1724 31L1732 23L1740 31M1792 43h29M1806.5 29v28M1865 35h26v23h-26ZM1873 28h26v22',
    ),
  );
  c.lineWidth = 2.6;
  c.stroke(new Path2D('M807 41h15v13h-15ZM810 41v-4a5 5 0 1 1 10 0v4M1345 38a11 11 0 1 0 1 6M1345 30v9h-9'));
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
export function display(mac) {
  const size = new T.Vector2();
  const ui = {
    wallpaper: { value: desktop() },
    controls: { value: browserChrome() },
    movie: { value: null },
    viewport: { value: size },
    extent: { value: new T.Vector2() },
    dissolve: { value: 0 },
    approach: { value: 0 },
    panel: { value: 1 },
  };
  mac.screen.material.dispose();
  mac.screen.material = new T.ShaderMaterial({
    uniforms: ui,
    vertexShader: `varying vec2 st;
   varying vec3 surface;
   void main(){
     st=uv;
     surface=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
   }`,
    fragmentShader: `
    uniform sampler2D wallpaper, controls, movie;
    varying vec2 st;
    varying vec3 surface;
    uniform vec2 extent, viewport;
    uniform float dissolve, approach, panel;
    float rounded(vec2 p,vec2 r,float radius){
      vec2 d=abs(p)-r+radius;
      return length(max(d,0.))+min(max(d.x,d.y),0.)-radius;
    }
    float shape(float dist) {
      float aa=max(.5,fwidth(dist)*.6);
      return 1.-smoothstep(-aa,aa,dist);
    }
    void main(){
      vec2 local=(st-.5)/extent+.5;
      vec2 p=vec2(local.x,1.-local.y)*vec2(1920.,1080.);
      float frame=rounded(p-vec2(960.,540.),vec2(960.,540.),37.);
      float shadow=rounded(p-vec2(960.,577.),vec2(960.,540.),42.);
      vec3 desk=texture2D(wallpaper,st).rgb*(1.-.55*exp(-max(shadow,0.)*.015));
      vec2 uv=mix(local,gl_FragCoord.xy / viewport,approach);
      vec4 light=texture2D(movie,uv);
      vec3 app=light.rgb;
      vec4 ctrl=texture2D(controls,local);
      vec3 over=mix(app,ctrl.rgb,ctrl.a*panel);
      over=mix(over,vec3(.82,.86,.91),.56*shape(abs(frame)-1.35));
      vec3 col=mix(mix(desk,over,shape(frame-1.)),app,dissolve);
      // Soft reflection of the high window. It slides over the display with
      // the viewer, then falls away as the camera crosses the glass.
      vec3 ray=reflect(normalize(surface-cameraPosition),vec3(0.,.087156,.996195));
      vec2 glass=ray.xy/max(.01,ray.z);
      float soft=smoothstep(.062,.74,glass.x+.15*glass.y);
      float strip=abs(fract((glass.x-.125*glass.y)*4.)-.5);
      float rim=smoothstep(.038,.095,strip);
      vec3 reflection=vec3(.86,.932,1.)*((.011+.104*soft)*(.48+.52*rim));
      col=col*(1.-.073*(1.-dissolve))+reflection*(1.-dissolve);
      gl_FragColor=vec4(pow(max(col,vec3(.0)),vec3(2.2)),1.);
    }`,
  });
  function release() {
    ui.movie.value?.dispose();
    ui.movie.value = null;
  }
  function simulate(renderer, arrival, args, seconds, coverage, hover) {
    const { height } = args;
    renderer.getDrawingBufferSize(size);
    const tex = ui.movie.value;
    if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) {
      release();
      ui.movie.value = new T.FramebufferTexture(size.x, size.y);
      ui.movie.value.minFilter = ui.movie.value.magFilter = T.LinearFilter;
    }
    const enter = smoothstep(seconds, 3.21, 5.58);
    const extent = ui.extent.value;
    extent.setScalar(0.724 + 0.276 * smoothstep(seconds, 2.2, 3.59)).lerp(coverage, enter);
    // Clear the controls before the edges of the desktop move off a narrow viewport.
    const portrait = 1 - smoothstep(args.width / height, 0.48, 0.94);
    ui.panel.value = 1 - smoothstep(seconds, 2.48 - 0.99 * portrait, 3.35 - 1.07 * portrait);
    ui.dissolve.value = smoothstep(seconds, 2.37, 3.55);
    ui.approach.value = smoothstep(seconds, 5.43, 5.67);
    const aspect = (extent.x * mac.screenWidth) / (extent.y * mac.screenHeight);
    // The phone sees just the middle of the widescreen panel on approach.
    const crop = Math.max(1, extent.x / coverage.x);
    arrival.draw({
      ...args,
      width: height * aspect,
      screenAspect: args.width / height,
      display: true,
      hover,
      crop,
    });
    renderer.copyFramebufferToTexture(ui.movie.value);
  }
  return { simulate, release };
}
