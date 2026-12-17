import * as T from '/vendor/three180/three.module.min.js';

// One sample per frame, stratified on both axes with zero net displacement.
// The history is on the regular pixel grid. Never jitter the DOM or hit tests.
const offsets = [[1, -3], [-1, 3], [5, 1], [-5, -1], [-3, -7], [3, 7], [7, -5], [-7, 5]];

export function temporalHistory() {
  const make = () => new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  });
  let front = make(), back = make();
  const previous = new T.Matrix4();
  const projection = new T.Matrix4();
  const inverse = new T.Matrix4();
  const uniforms = {
    historyMap: { value: null },
    previousClip: { value: new T.Matrix4() },
    historyWeight: { value: -1 },
    fastHistory: { value: false },
    rotation: { value: 0 },
  };
  let count = 0, lastTime = -Infinity;

  function begin(cam, size, time, reset, zoom, fast) {
    if (reset || front.width !== size.x || front.height !== size.y || time - lastTime > 0.2) count = 0;
    lastTime = time;
    back.setSize(size.x, size.y);
    // From the current view frustum to the last one, including off-axis
    // framing. Only the camera moves for most pixels on the desk.
    cam.updateMatrixWorld();
    projection.copy(cam.projectionMatrix);
    inverse.copy(cam.projectionMatrixInverse);
    uniforms.previousClip.value.copy(previous).multiply(cam.matrixWorld).multiply(inverse);
    previous.multiplyMatrices(projection, cam.matrixWorldInverse);
    uniforms.historyMap.value = count ? front.texture : null;
    uniforms.fastHistory.value = fast;
    uniforms.historyWeight.value = Math.min(fast ? 0.76 : 0.88, count / (count + 1)) * (1 - zoom);
    const phase = count % offsets.length;
    uniforms.rotation.value = phase * 0.61803399 * (1 - zoom);
    if (count) {
      const [x, y] = offsets[phase];
      cam.projectionMatrix.elements[8] += x * (1 - zoom) / (8 * size.x);
      cam.projectionMatrix.elements[9] += y * (1 - zoom) / (8 * size.y);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    }
    return back;
  }
  return {
    uniforms, begin,
    restore(cam) {
      cam.projectionMatrix.copy(projection);
      cam.projectionMatrixInverse.copy(inverse);
    },
    commit() {
      const old = front;
      front = back;
      back = old;
      count++;
    },
    release() {
      if (count) {
        front.dispose();
        back.dispose();
      }
      uniforms.historyMap.value = null;
      uniforms.historyWeight.value = -1;
      uniforms.rotation.value = 0;
      count = 0;
    },
  };
}

// Accumulate in lens space, before glare, grain and sharpening. History alpha
// stores eye distance in metres. The cutout for the live Mac has depth zero.
export const resolve = `
  uniform sampler2D historyMap;
  uniform mat4 previousClip;
  uniform bool fastHistory;
  uniform float historyWeight,rotation;

  // A cubic reconstruction preserves fine strokes under slow, fractional
  // camera moves. Combine the two middle taps per axis and omit the corners.
  vec4 historyAt(vec2 uv){
    vec2 p=uv*resolution-.5;
    vec2 f=fract(p);
    vec2 a=-.5*f*(1.-f)*(1.-f);
    vec2 c=-.5*f*f*(1.-f);
    vec2 b=1.-a-c;
    vec2 middle=(floor(p)+.5+(f+a-2.*c)/b)/resolution;
    vec2 base=(floor(p)+.5)/resolution;
    vec2 lo=base-1./resolution,hi=base+2./resolution;
    vec4 center=texture2D(historyMap,middle);
    vec3 sides=texture2D(historyMap,vec2(lo.x,middle.y)).rgb*(a.x*b.y)
              +texture2D(historyMap,vec2(hi.x,middle.y)).rgb*(c.x*b.y)
              +texture2D(historyMap,vec2(middle.x,lo.y)).rgb*(b.x*a.y)
              +texture2D(historyMap,vec2(middle.x,hi.y)).rgb*(b.x*c.y);
    return vec4((center.rgb*b.x*b.y+sides)/(b.x+b.y-b.x*b.y),center.a);
  }

  vec3 accumulate(vec3 current,float z,float depth,float blur){
    if(historyWeight<=0.) return current;
    vec4 q=previousClip*vec4(st*2.-1.,depth*2.-1.,1.);
    vec2 uv=q.xy*(.5/q.w)+.5;
    vec2 movement=(uv-st)*resolution;
    float speed=length(movement);
    if(q.w<=0. || any(greaterThan(abs(uv-.5),vec2(.5))) || speed>16.) return current;
    vec4 prior=fastHistory ? texture2D(historyMap,uv) : historyAt(uv);
    if(prior.a<=0.) return current;
    // Reject newly exposed surfaces. A stationary silhouette may legitimately
    // alternate between two depths as the samples cover opposite sides.
    float disjoint=smoothstep(.004,.026,abs(prior.a-z*q.w));
    float moving=smoothstep(.12,1.5,speed);
    float weight=historyWeight*(1.-disjoint*(.14+.86*moving))*(1.-smoothstep(2.,16.,speed));
    vec2 dx=vec2(1./resolution.x,0.),dy=vec2(0.,1./resolution.y);
    vec3 l=texture2D(image,st-dx).rgb,r=texture2D(image,st+dx).rgb;
    vec3 t=texture2D(image,st+dy).rgb,b=texture2D(image,st-dy).rgb;
    vec3 lo=min(current,min(min(l,r),min(t,b)));
    vec3 hi=max(current,max(max(l,r),max(t,b)));
    // Limit stale samples when a key moves or the sun changes. Leave some
    // latitude for defocused pixels whose lens gathers outside this cross.
    vec3 slack=(.004+.038*current)*(1.+min(blur,3.));
    vec3 valid=clamp(prior.rgb,max(vec3(0.),lo-slack),hi+slack);
    return mix(current,valid,weight);
  }
`;
