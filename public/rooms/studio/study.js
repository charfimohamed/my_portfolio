import * as T from '/vendor/three180/three.module.min.js';

const { sin, cos, PI } = Math,
  tau = 2 * PI;
const { smoothstep } = T.MathUtils;
const material = (color, roughness, metalness = 0, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...options });
function object(parent, geo, finish, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, finish);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function group(parent, x, y, z, yaw = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}
function surface(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  draw(g, w, h);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
function seed(value) {
  return () => ((value = (Math.imul(1664525, value) + 1013904223) | 0) >>> 0) / 4294967296;
}

// Ambient contact in the narrow spaces the sun cannot reach. No baked
// directional light, so these also work if the studio lights move.
function contact(parent, x, y, z, w, d, opacity, rectangular = false) {
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { opacity: { value: opacity } },
    vertexShader: `varying vec2 st;
      void main(){st=2.*uv-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform float opacity;
      void main(){
        float r=${rectangular ? 'max(abs(st.x),abs(st.y))' : 'length(st)'};
        float a=1.-smoothstep(${rectangular ? '.80' : '.34'},1.,r);
        gl_FragColor=vec4(.105,.057,.028,a*opacity);
      }`,
  });
  const card = object(parent, new T.PlaneGeometry(w, d), shade, x, y, z);
  card.rotation.x = -PI / 2;
  card.castShadow = card.receiveShadow = false;
}

// Profiles are in millimetres, bottom to top around the wall and down the inside.
function turned(parent, profile, finish, segments = 80, flutes = 0) {
  const curve = profile.map(([r, h]) => new T.Vector2(0.001 * r, 0.001 * h));
  const geo = new T.LatheGeometry(curve, segments);
  const { position, normal } = geo.attributes;
  const colors = [];
  if (flutes) {
    const n = curve.length;
    for (let i = 0; i <= segments; i++) {
      const angle = (tau * i) / segments;
      const groove = (0.5 + 0.5 * cos(angle * flutes)) ** 1.6;
      for (let j = 0; j < n; j++) {
        const index = i * n + j;
        const [radius, y, amplitude = 0, shade = 1] = profile[j];
        const r = 0.001 * (radius - amplitude * groove);
        position.setXYZ(index, r * sin(angle), y * 0.001, r * cos(angle));
        const occlusion = shade * (1 - 0.109 * groove * amplitude);
        colors.push(occlusion, occlusion, occlusion);
      }
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    // Smooth the join where the generated UVs wrap back to zero.
    const a = new T.Vector3(),
      b = new T.Vector3();
    for (let j = 0; j < n; j++) {
      a.fromBufferAttribute(normal, j)
        .add(b.fromBufferAttribute(normal, j + segments * n))
        .normalize();
      normal.setXYZ(j, a.x, a.y, a.z);
      normal.setXYZ(j + segments * n, a.x, a.y, a.z);
    }
  }
  return object(parent, geo, finish);
}

function espresso() {
  const random = seed(8295);
  // The coffee is under 150 pixels across at the closest visible view.
  return surface(256, 256, (g, w, h) => {
    const image = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = (x - 128) / 128,
          v = (y - 128) / 128;
        const r = Math.hypot(u, v),
          angle = Math.atan2(v, u);
        const a = angle + 2.9 * r + 0.12 * sin(7 * angle + 3 * r);
        const curl =
          0.067 * sin(6 * a + 9 * r) + 0.036 * cos(11 * a - 14 * r) + 0.019 * cos(17 * a) + 0.009 * sin(38 * a);
        const edge = smoothstep(r + curl, 0.69, 0.911) * (1 - smoothstep(r, 0.944, 1));
        const cloud = sin(9 * r + 2 * a) * 7 + sin(22 * r + 5 * a) * 5 + cos(55 * r + 7 * a) * 2;
        const shade = (random() - 0.5) * 20 + cloud * 1.21 + edge * 51 - 95 * smoothstep(r, 0.929, 1);
        const i = 4 * (y * w + x);
        image.data[i] = 120 + shade;
        image.data[i + 1] = 57 + shade * 0.85;
        image.data[i + 2] = 23 + shade * 0.58;
        image.data[i + 3] = 255;
      }
    g.putImageData(image, 0, 0);
    g.scale(0.5, 0.5);
    for (let i = 0; i < 2600; i++) {
      const angle = random() * tau;
      const r = 219 + (random() - 0.5) * 38 + sin(angle * 21) * 4;
      const x = 256 + r * cos(angle),
        y = 256 + r * sin(angle),
        size = 0.14 + random() ** 8 * 3.49;
      g.fillStyle = 'rgba(88,34,6,.54)';
      g.beginPath();
      g.arc(x, y, size, 0, tau);
      g.fill();
      g.fillStyle = 'rgba(255,232,174,.68)';
      g.beginPath();
      g.arc(x - size * 0.32, y - size * 0.43, size * 0.37, 0, tau);
      g.fill();
    }
  });
}

// The vapour rises as one narrow column and breaks into little curls as
// it cools. The cup and the column respond to the same tap on the saucer.
function vapor(cup, seconds, impact) {
  const water = new T.ShaderMaterial({
    uniforms: { seconds, impact, dusk: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 st;
      void main() {
        st=uv;
        vec3 center=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
        gl_Position=projectionMatrix*vec4(center+position,1.);
      }
    `,
    fragmentShader: `
      uniform float seconds,impact,dusk;
      varying vec2 st;
      float strand(float x, float h, float phase) {
        float flow=h*9.-seconds*2.19+phase;
        float wave=.064*sin(flow)+.028*sin(1.93*flow+seconds*.41);
        x-=(.21+h)*wave+.042*sin(seconds*.61+h*3.+phase);
        float radius=.029+h*.096+.009*cos(1.83*flow);
        return exp(-x*x/(radius*radius))*(.64+.36*sin(flow*1.32));
      }
      void main(){
        float h=st.y;
        float flow=h*17.-seconds*4.;
        float x=st.x-.5-h*(.068+.082*sin(seconds*.69-h));
        float swirl=h*.045*sin(29.*x+flow);
        x+=swirl;
        h+=.61*swirl*sin(flow*.51);
        float gust=exp(-max(.0,impact-h)*2.9)*smoothstep(.0,.12,impact-h);
        x+=gust*(.084*sin(h*15.-impact*9.)+.065);
        float v=strand(x+.047,h,2.)+.77*strand(x-.046,h,0.)+.55*strand(x-.063,h,4.);
        float density=v*smoothstep(.04,.17,h)*(1.-smoothstep(.24,.98,h));
        vec3 tint=mix(vec3(1.35,1.25,1.09),vec3(.72,.74,.94),dusk);
        gl_FragColor=vec4(tint,density*(.088+gust*.18));
      }
    `,
  });
  const haze = object(cup, new T.PlaneGeometry(0.096, 0.128), water, 0, 0.119, 0);
  haze.name = 'Steam';
  haze.castShadow = haze.receiveShadow = false;
}
function demitasse(parent, seconds) {
  const saucer = group(parent, 0.341, 0, 0.187);
  saucer.name = 'Coffee';
  const porcelain = material(0xc8c5c1, 0.155, 0, { envMapIntensity: 1.2 });
  turned(
    saucer,
    [
      [0, 1.8],
      [29, 1.8],
      [32, 1.6],
      [33, 0.4],
      [33.7, 0.06],
      [35.8, 0.06],
      [36.5, 0.46],
      [37, 1.5],
      [40, 2.7],
      [45, 3.3],
      [52, 4.7],
      [59, 7],
      [63, 9.1],
      [64.1, 10.1],
      [64.55, 11.1],
      [64.3, 12.03],
      [63.7, 12.5],
      [62.75, 12.55],
      [61.2, 11.97],
      [57, 10.53],
      [52, 9.11],
      [46, 8],
      [40, 7.19],
      [34, 6.85],
      [32, 6.57],
      [30.5, 6.34],
      [29.3, 5.57],
      [28.35, 4.93],
      [27, 4.6],
      [0, 4.6],
    ],
    porcelain,
    120,
  );
  contact(saucer, 0, 0.00736, 0, 0.091, 0.089, 0.345);
  const cup = group(saucer, 0, 0.0046, 0, -0.59);
  cup.name = 'Demitasse';
  const impact = { value: 10 },
    origin = { value: new T.Vector2() };
  saucer.controls = { cup, impact, origin };
  vapor(cup, seconds, impact);
  const glaze = porcelain.clone();
  glaze.vertexColors = true;
  glaze.color.set(0xb4b6b4);
  turned(
    cup,
    [
      [0, 1.68],
      [18, 1.68],
      [20, 0.5],
      [20.8, 0.04],
      [23, 0.04, 0, 0.29],
      [23.9, 0.5, 0, 0.39],
      [24.1, 1.6, 0, 0.55],
      [24.3, 3.2, 0, 0.69],
      [25, 4, 0.03, 0.82],
      [27, 5.1, 0.19, 0.87],
      [29, 6.63, 0.38, 0.93],
      [30.7, 8.5, 0.54, 0.97],
      [32.43, 11.4, 0.66],
      [33.5, 15, 0.72],
      [34.2, 19.2, 0.78],
      [34.68, 25, 0.78],
      [35.28, 38, 0.78],
      [35.93, 50.5, 0.78],
      [36.1, 54.2, 0.7],
      [36.17, 56.5, 0.51],
      [36.15, 57.72, 0.17],
      [36.09, 58.58, 0.02],
      [35.93, 59.26],
      [35.57, 59.86],
      [34.91, 60.15],
      [34.28, 60.2],
      [33.7, 59.99],
      [33.12, 59.54],
      [32.74, 58.66, 0, 0.89],
      [32.6, 57.35, 0, 0.87],
      [32.37, 52.32, 0, 0.72],
      [31.95, 45, 0, 0.54],
      [31, 23, 0, 0.45],
      [29, 16, 0, 0.43],
      [25, 9, 0, 0.35],
      [0, 9, 0, 0.32],
    ],
    glaze,
    360,
    60,
  );
  const handleCurve = new T.CatmullRomCurve3(
    [
      [0.032, 0.047, 0.0001],
      [0.041, 0.047, 0],
      [0.049, 0.046, 0],
      [0.0544, 0.0427, 0],
      [0.0561, 0.0362, 0],
      [0.053, 0.0286, 0],
      [0.046, 0.0229, 0],
      [0.0373, 0.0197, 0],
      [0.032, 0.0189, 0],
    ].map((p) => new T.Vector3(...p)),
  );
  const handle = object(cup, new T.TubeGeometry(handleCurve, 44, 0.0045, 16, false), porcelain);
  handle.scale.z = 1.16;
  const drink = material(0xffffff, 0.29, 0, { map: espresso(), envMapIntensity: 0.84 });
  // Displace the surface itself. The azimuth-dependent second wave
  // returns from the cup's edge and decays as the crema settles.
  drink.onBeforeCompile = (program) => {
    Object.assign(program.uniforms, { impact, origin });
    program.vertexShader =
      `
      uniform float impact;
      uniform vec2 origin;
      varying float slope;
      float water(vec2 p){
        float r=length(p-origin);
        float front=r-3.38*impact;
        float contact=1.-smoothstep(.8,.99,length(p));
        float radial=sin(front*12.)*exp(-front*front*1.6);
        float rim=sin(length(p)*8.1+17.*impact)*sin(9.*impact);
        float tilt=cos(14.*impact)*dot(p,origin+vec2(.31,.35));
        return .00151*contact*exp(-2.31*impact)*(1.77*radial+.92*rim+2.64*tilt);
      }
    ` +
      program.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec2 point=position.xy/.03261;
      float level=water(point);
      vec2 gradient=vec2(water(point+vec2(.02,.0)),water(point+vec2(.0,.02)))-level;
      objectNormal=normalize(vec3(-gradient/.000652,1.));
      slope=dot(objectNormal.xy,vec2(.36,.82));
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      transformed.z+=level;
    `,
        );
    program.fragmentShader =
      'varying float slope;\n' +
      program.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float streak=smoothstep(.025,.135,slope);
      outgoingLight=outgoingLight*(1.+min(.0,slope)*1.6)+streak*vec3(.68,.43,.21);
      #include <opaque_fragment>
    `,
      );
  };
  drink.customProgramCacheKey = () => 'espresso';
  const crema = object(cup, new T.RingGeometry(0.00001, 0.03261, 96, 23), drink, 0, 0.05265);
  crema.name = 'Espresso';
  crema.rotation.x = -PI / 2;
  crema.castShadow = false;
  turned(
    cup,
    [
      [32.47, 53.67],
      [32.2, 53.14],
      [31.73, 52.81],
      [31.35, 52.65],
    ],
    material(0x6f3312, 0.135),
    112,
  );
}

// The weave and type are drawn together so the ink follows the grain of
// the cloth and the same binding colours carry from cover to spine.
function binding(navy, spine = false) {
  const random = seed(192);
  return surface(1024, spine ? 152 : 712, (g, w, h) => {
    const paper = navy ? '#173150' : '#dfd3b9',
      ink = navy ? '#f6dfaa' : '#272828';
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    g.fillStyle = ink;
    g.textBaseline = 'middle';
    if (spine) {
      g.font = navy ? 'bold 60px Helvetica, Arial, sans-serif' : 'bold 51px Georgia, serif';
      g.fillText(navy ? 'Swiss Graphic Design' : 'The Design of Everyday Things', 51, 77, navy ? 718 : 678);
      g.font = 'bold 20px Helvetica, Arial, sans-serif';
      if (!navy) g.fillText('DON NORMAN', 778, 77, 139);
      if (navy) {
        for (let i = 0; i < 2; i++) g.fillRect(848 + i * 11, 0, 2, h);
      }
      g.fillStyle = '#dd4927';
      g.fillRect(w - 88, 52, 48, 48);
      g.fillStyle = navy ? '#fee4af' : '#faf3df';
      for (let i = 0; i < 4; i++) g.fillRect(w - 82 + 9 * i, 61, 5, 30);
    } else {
      g.font = 'bold 75px Helvetica, Arial, sans-serif';
      g.fillText('Swiss Graphic Design', 57, 138, 901);
      g.fillStyle = '#db4c27';
      g.beginPath();
      g.arc(726, 366, 134, 0, tau);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = '#efcc82';
      for (let j = 0; j < 18; j++) {
        g.beginPath();
        g.arc(248 + j * 21, 413, 158 + j, Math.PI * 0.15, Math.PI * 1.85);
        g.stroke();
      }
    }
    const pixels = g.getImageData(0, 0, w, h),
      data = pixels.data;
    // The threads run straight across the cover. Sample each thread once.
    const warp = new Float64Array(w);
    if (navy) for (let x = 0; x < w; x++) warp[x] = 3 * sin(x * 2.21);
    const strength = navy ? 12 : 8;
    for (let y = 0, i = 0; y < h; y++) {
      const weft = navy ? 3 * sin(y * 1.68) : 0;
      for (let x = 0; x < w; x++, i += 4) {
        const grain = (random() - 0.5) * strength + (warp[x] + weft);
        data[i] += grain;
        data[i + 1] += grain;
        data[i + 2] += grain;
      }
    }
    g.putImageData(pixels, 0, 0);
  });
}

function book(parent, x, y, z, yaw, w, d, h, navy) {
  const stack = group(parent, x, y, z, yaw);
  const cloth = material(navy ? 0x173150 : 0xdfd3b9, 0.82);
  const pageLines = surface(64, 384, (g, w, h) => {
    const random = seed(638);
    for (let y = 0; y < h; y++) {
      const v = Math.round(205 + random() * 40 - (y % 31 === 0 ? 31 : 0));
      g.fillStyle = 'rgb(' + v + ',' + (v - 10) + ',' + (v - 28) + ')';
      g.fillRect(0, y, w, 1);
    }
  });
  const pages = material(0xb4b1ab, 0.94, 0, { map: pageLines });
  const board = 0.0027;
  const bevel = 0.00062;
  const boardShape = new T.Shape();
  const bw = w * 0.5 - bevel,
    bd = d * 0.5 - bevel,
    r = 0.00176;
  boardShape.moveTo(-bw, -bd);
  boardShape.lineTo(bw, -bd);
  boardShape.lineTo(bw, bd - r);
  boardShape.quadraticCurveTo(bw, bd, bw - r, bd);
  boardShape.lineTo(-bw + r, bd);
  boardShape.quadraticCurveTo(-bw, bd, -bw, bd - r);
  boardShape.closePath();
  const coverGeo = new T.ExtrudeGeometry(boardShape, {
    curveSegments: 6,
    depth: board - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  });
  coverGeo.rotateX(-PI / 2);
  object(stack, coverGeo, cloth, 0, bevel);
  object(stack, coverGeo, cloth, 0, h - board + bevel);
  object(stack, new T.BoxGeometry(w - 0.005, h - 2 * board, d - 0.0046), pages, 0, h / 2, 0.00065);
  // Convex cloth spine wraps right around the cover boards.
  const spine = new T.PlaneGeometry(w, 0.998 * h, 1, 32);
  const pos = spine.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const fraction = pos.getY(i) / h;
    pos.setZ(i, 0.00042 + 0.0038 * Math.sqrt(1 - 4 * fraction * fraction));
  }
  spine.computeVertexNormals();
  object(stack, spine, material(0xffffff, 0.78, 0, { map: binding(navy, true) }), 0, h * 0.5, d / 2 - 0.0001);
  if (navy) {
    const art = object(
      stack,
      new T.PlaneGeometry(w - 0.0017, d - 0.0018),
      material(0xffffff, 0.82, 0, { map: binding(true) }),
      0,
      h + 0.000046,
      0,
    );
    art.rotation.x = -PI / 2;
    art.castShadow = false;
  }
  const hinge = object(
    stack,
    new T.CylinderGeometry(0.00046, 0.00046, w - 0.002, 6),
    material(navy ? 0x0b1c32 : 0xbda98e, 0.8),
    0,
    h,
    d * 0.5 - 0.007,
  );
  hinge.rotation.z = PI / 2;
  return stack;
}

function pencil(parent, height) {
  // The clip touches the cover on its far side. The point faces the viewer.
  const pen = group(parent, -0.005, height + 0.0049, 0.035, -0.146);
  const metal = material(0xbec6cb, 0.27, 0.85);
  const graphite = material(0x2a3337, 0.37, 0.54);
  const brass = material(0xe1b369, 0.31, 0.83);
  const along = (points, finish, segments) => {
    const shaft = turned(pen, points, finish, segments);
    shaft.rotation.z = -PI / 2;
    return shaft;
  };
  along(
    [
      [0, -71],
      [0.29, -71],
      [0.29, -68],
      [0.68, -68],
      [0.71, -65],
      [1.41, -64.5],
      [3.96, -55.3],
      [3.96, -54],
      [0, -54],
    ],
    metal,
    32,
  );
  along(
    [
      [0, -54],
      [4.55, -54],
      [4.58, -53.7],
      [4.58, -27],
      [4.4, -26],
      [0, -26],
    ],
    metal,
    48,
  );
  for (let i = 0; i < 4; i++) {
    const x = -52 + i * 7.9;
    along(
      [
        [4.53, x],
        [4.61, x + 0.09],
        [4.61, x + 0.54],
        [4.53, x + 0.64],
      ],
      graphite,
      36,
    );
  }
  along(
    [
      [0, -26.1],
      [4.46, -26.1],
      [4.46, -24.6],
      [0, -24.6],
    ],
    brass,
    48,
  );
  along(
    [
      [0, -24.65],
      [4.71, -24.65],
      [4.71, 55.5],
      [0, 55.5],
    ],
    graphite,
    6,
  );
  along(
    [
      [0, 55.5],
      [4.19, 55.5],
      [4.19, 62],
      [3, 62],
      [3, 68],
      [2.5, 68.5],
      [0, 68.5],
    ],
    metal,
    36,
  );
  along(
    [
      [4.13, 58.5],
      [4.68, 58.5],
      [4.68, 60.7],
      [4.13, 60.7],
    ],
    brass,
    36,
  );
  const clip = new T.CatmullRomCurve3(
    [
      [60, 4],
      [59, 6.6],
      [56, 7.4],
      [32, 7],
      [29, 5.7],
    ].map(([x, y]) => new T.Vector3(0.001 * x, 0.001 * y, 0)),
  );
  const clasp = object(pen, new T.TubeGeometry(clip, 22, 0.00077, 12), metal);
  clasp.scale.z = 2.37;
  contact(pen, 0, -0.00468, 0, 0.158, 0.019, 0.52);
}

export function makeStudy(seconds) {
  const study = new T.Group();
  study.name = 'Coffee and books';
  demitasse(study, seconds);
  const books = group(study, 0, 0, 0);
  books.name = 'Books';
  book(books, 0.442, 0.0001, 0.013, 0.062, 0.242, 0.165, 0.035, false);
  const navy = book(books, 0.437, 0.03526, 0.012, -0.048, 0.219, 0.15, 0.032, true);
  pencil(navy, 0.032);
  return study;
}
