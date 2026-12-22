import * as T from '/vendor/three180/three.module.min.js';

const parts = {
  all: ['The desk', 'I built this desk in Three.js. Drag to orbit or pick an object to see how I made it.'],
  display: ['Display', 'The desktop is a working web page projected onto the glass with a 3D matrix.'],
  keyboard: ['Keyboard', 'The keys share one mesh. Each press moves only the vertices of that key.'],
  mouse: ['Mouse', 'I shaped the touch surface from 42 rings. Each one is a little smaller than the last.'],
  coffee: ['Espresso', 'Curves spun around a vertical axis form the cup and saucer.'],
  books: ['Books', 'The covers wrap a separate block of pages.'],
  phone: ['iPhone', 'I modelled the stand, frame, seals and glass separately. Slide them apart to see the camera lenses.'],
  notebook: ['Notebook', 'The linen cover wraps 96 sheets. A folded ribbon marks the page.'],
  plant: ['Plant', 'Thirty-two leaves spiral out from the center of the rosette.'],
};
const { clamp, lerp, smoothstep } = T.MathUtils;
const arrow = '<svg viewBox="0 0 24 24"><path d="M4 11a8.5 8.5 0 1 1 2 7M4 4v7h7"/></svg>';
const plus =
  '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5M7 10.5h7M10.5 7v7"/></svg>';
const tools = {
  final: ['Final', ...parts.all],
  lights: ['Lighting', 'Light rig', 'I used matte clay here to show where the light falls. Tap a light to switch it off or back on.'],
  materials: ['Materials', 'Finishes', 'Choose an object to see how roughness and metalness affect its reflections.'],
  wireframe: ['Wireframe', 'Wireframe', 'Each blue line traces an edge of a triangle. Look closely at the keyboard.'],
  parts: ['Parts', 'In pieces', 'Drag the slider to put the layers back together. Try it on the display or the phone.'],
};
const samples = {
  display: ['Milled enclosure', 'Graphite'],
  keyboard: ['Anodised aluminium', 'Aluminium'],
  mouse: ['Seamless touch surface', 'Touch surface'],
  coffee: ['', 'Porcelain'],
  books: ['', 'Book cloth'],
  phone: ['Machined edges and controls', 'Machined rim'],
  notebook: ['Linen cover', 'Linen'],
  plant: ['Wheel-thrown stoneware', 'Stoneware'],
};

// Build a display texture from this session's wallpaper and app artwork.
function glass() {
  const c = document.createElement('canvas');
  c.width = 1424;
  c.height = 801;
  const g = c.getContext('2d');
  g.drawImage(document.querySelector('.mc-paper'), 0, 0, c.width, c.height);
  const bar = document.querySelector('.mc-bar');
  const ink = getComputedStyle(bar).color;
  g.fillStyle = g.strokeStyle = ink;
  g.save();
  g.translate(20, 5);
  g.scale(0.78, 0.78);
  g.fill(new Path2D(bar.querySelector('[data-menu="Mac"] path').getAttribute('d')));
  g.restore();
  g.font = '700 14px -apple-system, sans-serif';
  g.fillText('Finder', 57, 19);
  g.font = '500 14px -apple-system, sans-serif';
  g.fillText('File     Edit     View     Go     Window     Help', 121, 19);
  g.textAlign = 'right';
  g.fillText(bar.querySelector('time').textContent, 1403, 19);
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  g.stroke(new Path2D('M1186 11q8-6 16 0 M1189 14q5-4 10 0 M1192 17q2-1 4 0 M1234 18l5 5'));
  g.beginPath();
  g.arc(1230, 14, 5.5, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    g.roundRect(1255, 8 + i * 8, 14, 5, 2.5);
    g.stroke();
    g.beginPath();
    g.arc(1258 + i * 8, 10.5 + i * 8, 1.5, 0, Math.PI * 2);
    g.fill();
  }
  const icons = [...document.querySelectorAll('#mac-dock img')];
  const start = (c.width - icons.length * 61 - 12) / 2;
  const dock = g.createLinearGradient(0, 715, 0, 791);
  dock.addColorStop(0, '#ffffff69');
  dock.addColorStop(0.08, '#ffffff48');
  dock.addColorStop(0.88, '#f4f4ff31');
  dock.addColorStop(1, '#ffffff65');
  g.fillStyle = dock;
  g.strokeStyle = '#fffa';
  g.lineWidth = 1;
  g.shadowColor = '#10071d45';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  g.beginPath();
  g.roundRect(start - 8, 715, icons.length * 61 + 28, 76, 26);
  g.fill();
  g.stroke();
  g.shadowBlur = 3;
  g.shadowOffsetY = 2;
  icons.forEach((img, i) => {
    const pdf = img.closest('[data-app="resume"]');
    const x = start + i * 61 + 4;
    if (pdf) {
      g.fillStyle = '#0003';
      g.fillRect(x - 2, 723, 1, 57);
      g.fillStyle = '#fff';
      g.fillRect(x + 20, 723, 38, 53);
    }
    if (img.naturalWidth) g.drawImage(img, x + (pdf ? 20 : 0), 723, pdf ? 38 : 53, 53);
    if (pdf) {
      g.fillStyle = '#cd211c';
      g.fillRect(x + 16, 756, 25, 13);
      g.fillStyle = '#fff';
      g.font = '700 10px -apple-system, sans-serif';
      g.fillText('PDF', x + 38, 766);
    }
  });
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(start + 30, 784, 2.5, 0, Math.PI * 2);
  g.fill();
  g.textAlign = 'center';
  g.font = '600 13px -apple-system, sans-serif';
  const shadow = ink === 'rgb(255, 255, 255)' ? '#0009' : '#fff6';
  document.querySelectorAll('[data-launch]').forEach((button, i) => {
    const img = button.querySelector('img');
    const y = 49 + i * 112;
    const width = button.dataset.launch === 'resume' ? 41 : 58;
    g.shadowColor = '#10071d56';
    if (button.dataset.launch === 'resume') {
      g.fillStyle = '#fff';
      g.fillRect(1368 - width / 2, y, width, 58);
    }
    if (img.naturalWidth) g.drawImage(img, 1368 - width / 2, y, width, 58);
    g.fillStyle = ink;
    g.shadowColor = shadow;
    g.fillText(button.textContent.trim(), 1368, y + 76);
  });
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// The actual phone screen is a composited DOM layer. Bake a single inspection
// texture so its clock, curves and sensor cutout travel with the cover glass.
function oledTexture() {
  const c = document.createElement('canvas');
  c.width = 390;
  c.height = 844;
  const g = c.getContext('2d');
  const night = document.body.classList.contains('dusk');
  const background = g.createLinearGradient(120, 0, 335, 830);
  background.addColorStop(0, night ? '#0a0c27' : '#111944');
  background.addColorStop(.36, night ? '#263c8d' : '#9fbbfc');
  background.addColorStop(.7, night ? '#64377f' : '#ffaeac');
  background.addColorStop(1, '#383777');
  g.beginPath();
  g.roundRect(0, 0, 390, 844, 60);
  g.clip();
  g.fillStyle = background;
  g.fillRect(0, 0, 390, 844);
  function tint(x, y, width, height, stops) {
    g.save();
    g.translate(x, y);
    g.scale(width, height);
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [pos, color] of stops) fill.addColorStop(pos, color);
    g.fillStyle = fill;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  tint(0, 400, 332, 422, [[0, '#ff7846'], [.48, '#ff9881'], [.7, night ? '#aa6999' : '#ffe5ba'], [.88, 'transparent']]);
  tint(416, 632, 575, 420, [[.61, '#6d44af00'], [.80, '#e2bdff8c'], [.804, '#fae0ffbf'], [.81, 'transparent']]);
  tint(342, 896, 690, 546, [[0, '#10183c'], [.42, night ? '#121345' : '#283d9e'], [.62, '#6c9df9aa'], [.633, '#b7dfff'], [.637, 'transparent']]);
  g.fillStyle = '#050507';
  g.beginPath();
  g.roundRect(134, 12, 122, 36, 18);
  g.fill();
  g.fillStyle = '#121624';
  g.beginPath();
  g.arc(238, 30, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fffffff0';
  g.beginPath();
  g.roundRect(128, 831, 134, 5, 3);
  g.fill();
  g.textAlign = 'center';
  g.font = '600 20px -apple-system, sans-serif';
  g.fillText(document.querySelector('#desk-phone .ip-date')?.textContent || '', 195, 117);
  g.font = '600 114px -apple-system, sans-serif';
  g.letterSpacing = '-6px';
  g.scale(1, 1.13);
  g.fillText(document.querySelector('#desk-phone .ip-digits')?.textContent || '', 192, 208);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

// Reuse the scene's grain and occlusion maps on the cutaway tabletop. Maps
// can finish loading after a direct navigation to #developer.
function veneer(material, wood) {
  const ready = { value: false };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: wood.grain };
    shader.uniforms.contact = { value: wood.occlusion };
    shader.uniforms.ready = ready;
    shader.vertexShader = 'varying vec2 plane;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nplane = position.xz;'
    );
    shader.fragmentShader = 'varying vec2 plane; uniform sampler2D grain, contact; uniform bool ready;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 tableUv = vec2(.5+plane.x/1.235,.5-plane.y/.655);
        float shadow = ready ? texture2D(contact,tableUv).r : 1.;
        // Fade out the cable shadow beyond the back of the display.
        shadow = mix(shadow,1.,smoothstep(.58,.69,tableUv.y));
        float timber = ready ? texture2D(grain,plane.yx+vec2(.46,.55)).r : .13;
        float blinds = smoothstep(-.7,.85,cos(82.*plane.y - 11.*plane.x));
        diffuseColor.rgb *= (.16+.84*shadow)*(.52+.21*blinds+.44*timber);
      `);
  };
  return ready;
}

function model(studio) {
  const scene = new T.Scene(),
    solid = [],
    wires = [],
    owned = new Set(),
    finishes = {},
    tabletop = new T.Group(),
    lamps = new T.Group(),
    lightLabels = [];
  const own = (resource) => {
    owned.add(resource);
    return resource;
  };
  const tex = own(glass());
  scene.environment = studio.stage.environment;
  scene.environmentIntensity = 0.32;
  // Use the desk's actual edge profiles. The inspection camera can go
  // underneath the tabletop without colliding with the chair and walls.
  let ready;
  for (const name of ['Ash surface', 'Enamel edge', 'Recess']) {
    const src = studio.stage.getObjectByName(name);
    const material = own(src.material.clone());
    if (name === 'Ash surface') ready = veneer(material, studio.wood);
    const piece = new T.Mesh(src.geometry, material);
    piece.position.copy(src.position);
    piece.receiveShadow = true;
    tabletop.add(piece);
    if (!piece.geometry.boundingBox) piece.geometry.computeBoundingBox();
  }
  scene.add(tabletop);
  const roots = {
    display: studio.computer.object,
    keyboard: studio.inputs.getObjectByName('Magic Keyboard'),
    mouse: studio.inputs.getObjectByName('Magic Mouse'),
    coffee: studio.study.getObjectByName('Coffee'),
    books: studio.study.getObjectByName('Books'),
    phone: studio.stage.getObjectByName('Handset'),
    notebook: studio.stage.getObjectByName('Notebook'),
    plant: studio.stage.getObjectByName('Plant'),
  };
  const dark = own(
    new T.MeshPhongMaterial({
      color: 0x092238,
      specular: 0x2f6c9b,
      shininess: 28,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  const front = own(new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }));
  const clay = own(new T.MeshLambertMaterial({ color: 0xd1d1ca, side: T.DoubleSide }));
  let oled, phoneBack;
  const ink = own(
    new T.MeshBasicMaterial({ map: tex, color: 0x708eab, side: T.DoubleSide, transparent: true, opacity: 0.63 }),
  );
  const temp = new T.Matrix4();
  studio.stage.updateMatrixWorld(true);
  function addPiece(src, id, matrix) {
    const name = src.name,
      screen = name === 'Active picture';
    const base = Array.isArray(src.material) ? src.material[0] : src.material;
    const material = screen
      ? front
      : id === 'phone' && name === 'Cover glass'
      ? base
      : own(
          new T.MeshStandardMaterial({
            color: base.color?.clone() || new T.Color(0xc3c7ce),
            map: base.map || null,
            bumpMap: base.bumpMap || null,
            bumpScale: base.bumpScale ?? 1,
            metalness: base.metalness ?? 0.15,
            roughness: base.roughness ?? 0.54,
            vertexColors: !!(base.vertexColors && src.geometry.attributes.color),
            side: T.DoubleSide,
          }),
        );
    const mesh = new T.Mesh(src.geometry, material);
    mesh.castShadow = true;
    const [sample, label] = samples[id];
    if (!finishes[id] && name === sample) finishes[id] = { label, material };
    matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
    const delta = new T.Vector3();
    if (id === 'display') {
      const panel = src.parent.name === 'Display assembly';
      if (panel)
        delta.z = screen ? 0.192 : /mask|surround|chin|aperture|lens|reflection/i.test(name) ? 0.084 : -0.063;
      else delta.z = -0.16;
      if (panel) delta.y = 0.024 + delta.z * 0.085;
    } else if (id === 'keyboard') {
      delta.y = name === 'Keycaps' ? 0.066 : /Underside/.test(name) ? -0.017 : /Anodised|Charging/.test(name) ? 0 : 0.032;
      delta.z = 0.09;
    } else if (id === 'mouse') {
      delta.x = 0.063;
      delta.z = 0.087;
      delta.y = /Shell|surface|top|cover/i.test(name) ? 0.05 : 0;
    } else if (id === 'coffee') {
      delta.x = 0.12;
      delta.z = 0.082;
      delta.y = src.parent.name === 'Coffee' ? 0 : 0.043;
    } else if (id === 'books') {
      delta.x = Math.sign(mesh.position.x) * 0.15;
      delta.z = -0.105;
      const upper = roots.books.children[1];
      delta.y = src.parent === upper || src.parent.parent === upper ? 0.055 : 0;
    } else if (id === 'phone') {
      // Explode along the normal of the magnetic face, not the world axis.
      if (src.parent.name === 'Phone') {
        const offset = {
          'Graphite enclosure': 0.044,
          'Machined edges and controls': 0.069,
          'Recesses and seals': 0.094,
          'Camera island': 0.132,
          'Cover glass': 0.132,
        }[name] ?? 0.031;
        if (name === 'Graphite enclosure') phoneBack = mesh;
        delta.set(0, 0, offset).applyQuaternion(mesh.quaternion);
      }
      delta.x += 0.088;
      delta.z -= 0.074;
    } else if (id === 'plant') {
      const height = name === 'Echeveria' ? 0.085 : name === 'Compost' ? 0.041 : 0;
      delta.set(-0.071, height, 0.065);
    } else if (id === 'notebook') {
      const board = {
        'Linen cover': 0.052,
        'Upper signatures': 0.026,
        'Desk sketch': 0.026,
        Flyleaf: 0.026,
        'Guest code': 0.026,
        'Ivory paper': 0.026,
        Bookmark: 0.026,
      };
      const offset = name === 'Elastic' ? 0.038 : name === 'Bound spine' ? -0.018 : 0;
      const height = src.parent.name === 'Graphite pencil' ? 0.089 : board[name] || 0;
      delta.set(0.047 + offset, height, 0.127);
    }
    const count = (src.geometry.index?.count || src.geometry.attributes.position.count) / 3;
    mesh.userData = { id, origin: mesh.position.clone(), delta, material, screen };
    solid.push(mesh);
    scene.add(mesh);
    const fine = own(
      new T.MeshBasicMaterial({
        color: screen ? 0x8af6ff : 0x80dafa,
        wireframe: true,
        transparent: true,
        opacity: count > 15000 ? 0.077 : count > 2500 ? 0.16 : 0.39,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    const line = new T.Mesh(src.geometry, fine);
    mesh.add(line);
    wires.push(line);
    if (id === 'phone' && name === 'Cover glass') {
      oled = new T.Mesh(
        own(new T.PlaneGeometry(.0672, .1455)),
        own(new T.MeshBasicMaterial({ map: own(oledTexture()), alphaTest: .48 })),
      );
      oled.position.z = .00463;
      mesh.add(oled);
    }
    if (screen) {
      const grid = own(new T.PlaneGeometry(0.52, 0.2925, 26, 15));
      const reticle = new T.Mesh(
        grid,
        own(
          new T.MeshBasicMaterial({
            color: 0xb4edff,
            wireframe: true,
            transparent: true,
            opacity: 0.15,
            depthWrite: false,
          }),
        ),
      );
      reticle.scale.set(1, 1, 1);
      reticle.position.z = 0.0002;
      mesh.add(reticle);
      wires.push(reticle);
    }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  }
  for (const [id, node] of Object.entries(roots)) {
    node.traverse((src) => {
      if (!src.isMesh || src.material?.isShaderMaterial || /shadow|Steam/i.test(src.name)) return;
      if (src.isInstancedMesh) {
        for (let i = 0; i < src.count; i++) {
          src.getMatrixAt(i, temp);
          addPiece(src, id, temp.premultiply(src.matrixWorld));
        }
      } else addPiece(src, id, src.matrixWorld);
    });
  }
  const sun = new T.DirectionalLight(0xffefcf, 1.45);
  sun.position.set(-1.35, 2.4, 1.12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -.9, right: .9, top: .76, bottom: -.76, near: .2, far: 4 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.0004;
  sun.shadow.bias = -0.00015;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const key = new T.DirectionalLight(0xb3dbff, 1.82);
  key.position.set(2, 0.9, -1);
  const hemi = new T.HemisphereLight(0xe0eeff, 0x697fa1, 1.2);
  scene.add(sun, key, hemi, lamps);
  // Registration lines connect the actual front and back corners.
  const guides = new T.Group();
  const guideMat = own(
    new T.LineDashedMaterial({
      color: 0x8ddaf8,
      dashSize: 0.008,
      gapSize: 0.006,
      transparent: true,
      opacity: 0.52,
    }),
  );
  for (const x of [-0.26, 0.26])
    for (const y of [-0.146, 0.146]) {
      const line = new T.Line(
        own(
          new T.BufferGeometry().setFromPoints([
            new T.Vector3(x, studio.computer.screen.parent.position.y + y, 0.085 * y - 0.063),
            new T.Vector3(x, studio.computer.screen.parent.position.y + y, 0.085 * y + 0.192),
          ]),
        ),
        guideMat,
      );
      line.computeLineDistances();
      guides.add(line);
    }
  scene.add(guides);
  const rails = new T.Group();
  const axes = [];
  for (const x of [-.028, .028])
    for (const y of [-.067, .067]) axes.push(x, y, 0, x, y, .088);
  const lineGeo = own(new T.BufferGeometry());
  lineGeo.setAttribute('position', new T.Float32BufferAttribute(axes, 3));
  const rail = new T.LineSegments(lineGeo, guideMat);
  rail.computeLineDistances();
  rails.add(rail);
  phoneBack.add(rails);
  const grid = new T.GridHelper(3.6, 72, 0x76b3dc, 0x416288);
  grid.material.opacity = 0.26;
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  grid.position.y = -0.003;
  scene.add(grid);
  own(grid.geometry);
  own(grid.material);
  const anchor = new T.Vector3(0.02, 0.105, 0.028);
  for (const source of studio.stage.children.filter((x) => x.isLight && !x.isHemisphereLight)) {
    const point = source.isDirectionalLight
      ? source.position.clone().normalize().multiplyScalar(0.53).add(anchor)
      : source.position.clone();
    const target = source.isDirectionalLight ? anchor : new T.Vector3(0, 0, 0.24);
    // On the studio desk some lights switch off entirely at night. Use an
    // exposure range that keeps each source inspectable at any time of day.
    const preview = source.isDirectionalLight
      ? new T.DirectionalLight(source.color, source.name === 'Sun' ? 1.75 : 0.54)
      : new T.PointLight(source.color, source.name === 'LCD' ? 0.033 : 0.29, 0.9, 1.65);
    preview.position.copy(source.position);
    lamps.add(preview);
    if (preview.target) {
      preview.target.position.copy(anchor);
      lamps.add(preview.target);
    }
    const marker = new T.Group();
    marker.position.copy(point);
    const mat = own(
      new T.MeshBasicMaterial({ color: source.color, wireframe: true, depthTest: false, transparent: true }),
    );
    marker.add(new T.Mesh(own(new T.OctahedronGeometry(0.019)), mat));
    const line = new T.Line(
      own(new T.BufferGeometry().setFromPoints([point, target])),
      own(
        new T.LineDashedMaterial({
          color: source.color,
          dashSize: 0.014,
          gapSize: 0.009,
          transparent: true,
          opacity: 0.75,
        }),
      ),
    );
    line.computeLineDistances();
    lamps.add(marker, line);
    lightLabels.push({ point, name: source.name, marker, preview, intensity: preview.intensity, line });
  }
  // One example per shader gives the driver a head start after the opening
  // orbit, without drawing the lighting rig or wireframe into a second buffer.
  const lightingPass = new T.Mesh(solid[0].geometry, clay);
  lightingPass.add(lightLabels[0].marker.clone(), lightLabels[0].line.clone(), grid.clone());
  const edgePass = new T.Mesh(solid[0].geometry, [dark, ink, wires[0].material]);
  const pending = [edgePass, lightingPass];
  function set(mode, focus, amount) {
    const wire = mode === 'wireframe';
    tabletop.visible = mode === 'final' && focus === 'all' && amount < .025;
    if (oled) oled.visible = mode !== 'lights' && !wire;
    ready.value = Boolean(studio.wood.occlusion.version && studio.wood.grain.version);
    grid.visible = !tabletop.visible;
    grid.material.opacity = mode === 'materials' ? 0.08 : 0.26;
    guides.visible = amount > 0.05 && (focus === 'all' || focus === 'display');
    guides.scale.z = amount;
    guides.position.y = amount * 0.024;
    rails.visible = amount > 0.05;
    rails.scale.z = amount;
    lamps.visible = mode === 'lights';
    key.visible = sun.visible = !lamps.visible;
    sun.intensity = wire ? 1.18 : mode === 'final' ? 1.73 : 1.45;
    key.intensity = wire ? 1.6 : mode === 'final' ? 1.04 : 1.82;
    hemi.intensity = lamps.visible ? 0.55 : 1.2;
    scene.environmentIntensity = lamps.visible ? 0.08 : 0.32;
    for (const mesh of solid) {
      const data = mesh.userData;
      mesh.visible = focus === 'all' || focus === data.id;
      mesh.material = wire ? (data.screen ? ink : dark) : lamps.visible ? clay : data.material;
      mesh.position.copy(data.origin).addScaledVector(data.delta, amount);
    }
    for (const line of wires) line.visible = wire;
  }
  return {
    scene,
    set,
    solid,
    finishes,
    tabletop,
    prepare(renderer, camera) {
      if (!pending.length) return;
      const next = pending.pop();
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return;
      const wasSun = sun.visible;
      sun.visible = key.visible = next === edgePass;
      lamps.visible = !sun.visible;
      try {
        renderer.compile(next, camera, scene);
      } finally {
        sun.visible = key.visible = wasSun;
        lamps.visible = !wasSun;
      }
    },
    render(renderer, camera) {
      // The tabletop receives one cached shadow map. Camera motion never
      // invalidates it. Keep the desktop renderer's own shadow budget intact.
      if (lamps.visible || wires[0].visible) return renderer.render(scene, camera);
      const map = renderer.shadowMap;
      const { enabled, type, autoUpdate, needsUpdate } = map;
      try {
        Object.assign(map, {
          enabled: true,
          type: T.PCFSoftShadowMap,
          autoUpdate: false,
          needsUpdate: tabletop.visible && sun.shadow.needsUpdate,
        });
        renderer.render(scene, camera);
      } finally {
        Object.assign(map, { enabled, type, autoUpdate, needsUpdate });
      }
    },
    lightLabels,
    dispose() {
      sun.shadow.dispose();
      for (const o of owned) o.dispose();
    },
  };
}

export function open({ page, root, world, reduced, cue, leave }) {
  page.classList.add('dev');
  if (!world.enabled) {
    page.innerHTML =
      '<div class="dev-fallback"><h2>Inside the Mac</h2><p>3D inspection requires WebGL. You can still explore this Mac in Terminal.</p><button>Open Terminal →</button></div>';
    page.querySelector('button').onclick = () => leave('terminal');
    return {};
  }
  const renderer = world.renderer,
    studio = world.inspectStudio(),
    assembly = model(studio);
  const camera = new T.PerspectiveCamera(36, 1, 0.003, 12),
    target = new T.Vector3(0.075, 0.2, 0.11),
    picker = new T.Raycaster(),
    pointer = new T.Vector2();
  let part = 'all',
    mode = 'final',
    distance = 1.24,
    rotation = 0.51,
    elevation = 0.47,
    yaw = -0.04,
    pitch = 0.22,
    separation = 0,
    amount = 0,
    zoom = 1,
    down,
    dragged,
    last = performance.now(),
    exit,
    exitAt,
    dirty = true,
    first = true;
  let woodVersion;
  let rest = last;
  const axis = new T.Vector3(),
    v = new T.Vector3();
  page.innerHTML = `<div class="dev-model" aria-label="Rotate the model with the arrow keys" tabindex="0"></div>
    <div class="dev-modes" role="group" aria-label="Rendering stages">${Object.entries(tools)
      .map(([id, [label]], i) => `<button data-shade="${id}" title="${label} (${i + 1})">${label}</button>`).join('')}</div>
    <div class="dev-markers"></div>
    <div class="dev-caption">
      <div aria-live="polite"><h2></h2><p></p><div class="dev-finish" hidden></div></div>
      <div class="dev-readout" role="group" aria-label="Live renderer statistics">
        <span><b></b> triangles</span>
        <span><b></b> draw calls</span>
        <span><b></b> pixels</span>
      </div>
    </div>
    <div class="dev-tools">
    <div class="dev-options">${Object.entries(parts)
      .map(([id, [title]]) => `<button data-part="${id}">${({ all: 'Desk', coffee: 'Coffee' })[id] || title}</button>`)
      .join('')}</div>
    <div class="dev-line"><button class="dev-zoom" title="Zoom in" aria-label="Zoom in">${plus}</button>
    <label for="explode">Explode</label><input id="explode" type="range" min="0" max="100" value="0" aria-label="Explode layers">
    <button class="dev-reset" title="Reset view" aria-label="Reset view">${arrow}</button></div></div>`;
  const q = (s) => page.querySelector(s);
  const area = q('.dev-model'),
    range = q('#explode'),
    finish = q('.dev-finish'),
    stats = [...page.querySelectorAll('.dev-readout b')];
  const number = new Intl.NumberFormat('en-US');
  let calls, triangles, pixels;
  function readout() {
    const current = renderer.info.render;
    const size = renderer.domElement.width + ' × ' + renderer.domElement.height;
    if (triangles !== current.triangles) stats[0].textContent = number.format(triangles = current.triangles);
    if (calls !== current.calls) stats[1].textContent = number.format(calls = current.calls);
    if (pixels !== size) stats[2].textContent = pixels = size;
  }
  for (const light of assembly.lightLabels) {
    const node = document.createElement('button');
    node.textContent = light.name;
    node.title = 'Toggle ' + light.name + ' light';
    node.setAttribute('aria-pressed', 'true');
    node.onclick = () => {
      // Preserve the shader's light count and avoid recompiling on every tap.
      const enabled = !light.marker.visible;
      light.preview.intensity = enabled ? light.intensity : 0;
      node.setAttribute('aria-pressed', String(enabled));
      light.marker.visible = light.line.visible = enabled;
      dirty = true;
      cue(1);
    };
    q('.dev-markers').append(node);
    light.node = node;
  }
  function update() {
    dirty = true;
    layout = null;
    root.dataset.pass = mode;
    for (const b of page.querySelectorAll('[data-shade]'))
      b.setAttribute('aria-pressed', String(b.dataset.shade === mode));
    for (const b of page.querySelectorAll('[data-part]'))
      b.setAttribute('aria-pressed', String(b.dataset.part === part));
    q('.dev-caption h2').textContent = part === 'all' ? tools[mode][1] : parts[part][0];
    q('.dev-caption p').textContent = part === 'all' ? tools[mode][2] : parts[part][1];
    const sample = mode === 'materials' && assembly.finishes[part];
    finish.hidden = !sample;
    if (sample) {
      const { label, material } = sample;
      finish.innerHTML = `<i style="background:#${material.color.getHexString()}"></i>
        <span>${label}</span>
        <small>Roughness ${material.roughness.toFixed(2)} · Metalness ${material.metalness.toFixed(2)}</small>`;
    }
    q('.dev-markers').hidden = mode !== 'lights';
    q('.dev-zoom').title = zoom > 1 ? 'Zoom out' : 'Zoom in';
    q('.dev-zoom').setAttribute('aria-label', q('.dev-zoom').title);
    q('.dev-zoom svg path').setAttribute('d', 'm16 16 5 5M7 10.5h7' + (zoom > 1 ? '' : 'M10.5 7v7'));
    range.value = separation * 100;
  }
  function focus(id) {
    part = id;
    zoom = 1;
    rotation = { all: 0.51, display: 0.86, keyboard: 0.28, coffee: -0.55, mouse: -0.55, books: 0.44,
      phone: 0.66, notebook: -0.35, plant: 0.42 }[id];
    elevation = { keyboard: 0.95, display: 0.21, all: 0.47, phone: 0.17, notebook: 0.72 }[id] ?? 0.55;
    if (mode === 'lights' && id !== 'all') mode = 'materials';
    update();
    cue(1);
  }
  for (const b of page.querySelectorAll('[data-shade]'))
    b.onclick = () => {
      mode = b.dataset.shade;
      if (mode === 'parts') separation = 0.88;
      if (mode === 'final' || mode === 'lights') separation = 0;
      if (mode === 'lights') {
        part = 'all';
        zoom = 1;
        rotation = 0.51;
        elevation = 0.47;
      }
      update();
      cue(1);
    };
  for (const b of page.querySelectorAll('[data-part]')) b.onclick = () => focus(b.dataset.part);
  range.oninput = () => {
    separation = range.value / 100;
    if (mode === 'final' && separation > 0) {
      mode = 'parts';
      update();
    }
    dirty = true;
  };
  q('.dev-reset').onclick = () => {
    separation = 0;
    mode = 'final';
    for (const light of assembly.lightLabels) {
      light.preview.intensity = light.intensity;
      light.marker.visible = light.line.visible = true;
      light.node.setAttribute('aria-pressed', 'true');
    }
    focus('all');
  };
  q('.dev-zoom').onclick = () => {
    zoom = zoom > 1 ? 1 : 1.42;
    update();
  };
  area.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    down = [e.clientX, e.clientY, rotation, elevation];
    dragged = false;
    area.setPointerCapture(e.pointerId);
  };
  const pick = (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (2 * e.clientY) / innerHeight);
    picker.setFromCamera(pointer, camera);
    return picker.intersectObjects(
      assembly.solid.filter((m) => m.visible),
      false,
    )[0]?.object.userData.id;
  };
  area.onpointermove = (e) => {
    if (!down) return;
    const dx = e.clientX - down[0],
      dy = e.clientY - down[1];
    if (Math.hypot(dx, dy) < 4) return;
    dragged = true;
    rotation = down[2] - dx * 0.009;
    elevation = clamp(down[3] + dy * 0.008, -1.27, 1.43);
    dirty = true;
  };
  area.onpointerup = (e) => {
    if (down && !dragged) {
      const id = pick(e);
      if (id) focus(part === id ? 'all' : id);
    }
    down = null;
  };
  area.onpointercancel = () => (down = null);
  // Fit the live assembly between the caption and controls. The portrait
  // controls wrap, so reserve their actual height after layout.
  const caption = q('.dev-caption'), modes = q('.dev-modes'), toolbar = q('.dev-tools');
  let layout;
  const resize = new ResizeObserver(() => {
    dirty = true;
    layout = null;
  });
  for (const el of [area, caption, modes, toolbar]) resize.observe(el);
  const angles = new T.Euler(0, 0, 0, 'YXZ');
  const rotationMatrix = new T.Matrix4(), view = new T.Matrix4();
  const projected = new T.Box3(), piece = new T.Box3();
  function frame(w, h, lights) {
    if (!layout || layout.w !== w || layout.h !== h) {
      const stacked = caption.offsetWidth > w / 2;
      const left = stacked ? 0.045 : 0.255, right = 0.96;
      const top = (Math.max(modes.offsetTop + modes.offsetHeight, stacked ? caption.offsetTop + caption.offsetHeight : 0) + 12) / h;
      const bottom = (toolbar.offsetTop - 12) / h;
      layout = { w, h, left, right, top, bottom };
    }
    const { left, right, top, bottom } = layout;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = 1 - left - right;
    camera.projectionMatrix.elements[9] = top + bottom - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // In camera space, a piece closer to the eye needs extra room at its
    // edges. Expand by z * tan(fov/2) before combining the projected bounds.
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const sx = (right - left) * camera.aspect * tan;
    const sy = Math.max(0.18, bottom - top) * tan;
    projected.makeEmpty();
    rotationMatrix.makeRotationFromQuaternion(camera.quaternion).transpose();
    function include(box) {
      const z = box.max.z;
      box.min.x -= z * sx;
      box.min.y -= z * sy;
      box.max.x += z * sx;
      box.max.y += z * sy;
      projected.min.min(box.min);
      projected.max.max(box.max);
    }
    function includeMesh(mesh) {
      mesh.updateMatrix();
      view.multiplyMatrices(rotationMatrix, mesh.matrix);
      include(piece.copy(mesh.geometry.boundingBox).applyMatrix4(view));
    }
    // Fit the tabletop from the start of reassembly so the camera settles
    // even when the animation loop returns to idle on the very last frame.
    if (mode === 'final' && part === 'all') assembly.tabletop.children.forEach(includeMesh);
    for (const mesh of assembly.solid) {
      if (!mesh.visible) continue;
      includeMesh(mesh);
    }
    if (lights)
      for (const { point } of assembly.lightLabels) {
        v.copy(point).applyMatrix4(rotationMatrix);
        include(piece.set(v, v).expandByScalar(0.05));
      }
    // Behind the origin these projected limits can cross. Their midpoint
    // is still the optical center even when Box3 would treat them as empty.
    axis.addVectors(projected.min, projected.max).multiplyScalar(0.5);
    const x = (projected.max.x - projected.min.x) / (2 * sx);
    const y = (projected.max.y - projected.min.y) / (2 * sy);
    const d = Math.max(x, y) - axis.z;
    axis.applyQuaternion(camera.quaternion);
    return d * (part === 'all' ? 1.06 : 1.18) / zoom;
  }
  update();
  return {
    key(e) {
      if (!e.metaKey && !e.altKey && !e.ctrlKey && /^[1-5]$/.test(e.key)) {
        if (!e.repeat) page.querySelectorAll('[data-shade]')[Number(e.key) - 1].click();
        return;
      }
      if (e.target === range) return;
      const dir = { ArrowLeft: 1, ArrowRight: -1, ArrowUp: 2, ArrowDown: -2 }[e.key];
      if (dir) {
        e.preventDefault();
        if (Math.abs(dir) === 1) rotation += dir * 0.24;
        else elevation = clamp(elevation + dir * 0.08, -1.27, 1.43);
        dirty = true;
      }
      if (e.key.toLowerCase() === 'r') q('.dev-reset').click();
    },
    draw(now) {
      if (!world.enabled) {
        if (exit) exit();
        else leave();
        return;
      }
      if (studio.wood.version !== woodVersion) {
        woodVersion = studio.wood.version;
        dirty = true;
      }
      if (dirty) rest = now;
      const dt = clamp((now - last) / 1000, 0, 0.09);
      last = now;
      const w = innerWidth,
        h = innerHeight,
        lights = mode === 'lights';
      if (
        !exit &&
        !dirty &&
        camera.aspect === w / h &&
        (reduced.matches || (
          Math.abs(amount - separation) < 0.00006 &&
          Math.abs(yaw - rotation) + Math.abs(pitch - elevation) < 0.0001 &&
          Math.abs(now - rest) > 900
        ))
      ) {
        if (!down) assembly.prepare(renderer, camera);
        return;
      }
      dirty = false;
      const out = exit ? smoothstep(now - exitAt, 0, 720) : 0;
      const response = reduced.matches ? 1 : 1 - Math.exp(-dt * 9);
      const aim = lerp(separation, 0, out);
      amount = lerp(amount, aim, response);
      if (first && reduced.matches) amount = aim;
      assembly.set(mode, part, amount);
      yaw = lerp(yaw, lerp(rotation, -0.26, out), response);
      pitch = lerp(pitch, lerp(elevation, 0.23, out), response);
      camera.quaternion.setFromEuler(angles.set(-pitch, yaw, 0));
      const desired = frame(w, h, lights);
      target.lerp(axis, first ? 1 : response);
      distance = lerp(distance, desired, first ? 1 : response);
      camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(target);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0x010619, 0);
      renderer.clear();
      assembly.render(renderer, camera);
      readout();
      if (lights) {
        const labels = [];
        for (const lamp of assembly.lightLabels) {
          v.copy(lamp.point).project(camera);
          const x = clamp((v.x + 1) * w / 2, 38, w - 38);
          const min = layout.top * h + 27, max = layout.bottom * h;
          let y = clamp((1 - v.y) * h / 2, min, max);
          for (const pos of labels)
            if (Math.abs(x - pos.x) < 60 && Math.abs(y - pos.y) < 25)
              y = pos.y - 27 < min ? pos.y + 27 : pos.y - 27;
          labels.push({ x, y });
          lamp.node.style.left = x + 'px';
          lamp.node.style.top = y + 'px';
        }
      }
      first = false;
      if (out >= 1) exit();
    },
    exit(done) {
      if (exit) return;
      part = 'all';
      mode = 'materials';
      zoom = 1;
      update();
      exit = done;
      exitAt = performance.now();
    },
    dispose() {
      resize.disconnect();
      assembly.dispose();
    },
  };
}
