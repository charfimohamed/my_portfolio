import * as T from '/vendor/three180/three.module.min.js';
import { shelves } from '/four/content.js';
import { tableObjects } from './table-objects.js';
import { cover } from '../covers.js';

// The projected keyboard is smaller than a project card. A single mipmapped
// plate keeps the gaps and legends stable at grazing angles.
function keybed(x, width, depth) {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 372;
  const c = sheet.getContext('2d');
  c.fillStyle = '#191715';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.fillStyle = '#171719';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '500 16px Arial';
  const rows = [
    ['esc', '☀', '☀', '▣', '⌕', '◉', '☾', '◀', '▸', '▶', '◁', '◃', '▷', '◯'],
    ['~', ...'1234567890-=', ['delete', 2]],
    [['tab', 1.5], ...'QWERTYUIOP[]', ['|', 1.5]],
    [['caps lock', 1.75], ...'ASDFGHJKL;', "'", ['return', 2.25]],
    [['shift', 2.25], ...'ZXCVBNM,./', ['shift', 2.75]],
    ['fn', '⌃', '⌥', ['⌘', 1.3], ['', 5.4], ['⌘', 1.3], '⌥', '←', '↕', '→'],
  ];
  let y = 4;
  for (const [i, keys] of rows.entries()) {
    const height = i ? 64 : 44;
    const unit = 1016 / keys.reduce((sum, k) => sum + (typeof k === 'string' ? 1 : k[1]), 0);
    let x = 4;
    const plastic = c.createLinearGradient(0, y, 0, y + height);
    plastic.addColorStop(0, '#77716b');
    plastic.addColorStop(0.08, '#414044');
    plastic.addColorStop(0.93, '#333132');
    plastic.addColorStop(1, '#171718');
    for (const key of keys) {
      const [label, span] = typeof key === 'string' ? [key, 1] : key;
      const w = unit * span;
      c.beginPath();
      c.roundRect(x + 2.5, y + 2, w - 5, height - 4, 7);
      c.fillStyle = plastic;
      c.fill();
      c.fillStyle = '#e1dcd2';
      c.fillText(label, x + w / 2, y + height / 2, w - 12);
      x += w;
    }
    y += height;
  }
  const map = new T.CanvasTexture(sheet);
  map.anisotropy = 8;
  map.colorSpace = T.SRGBColorSpace;
  const keys = new T.Mesh(new T.PlaneGeometry(width, depth), new T.MeshBasicMaterial({ map }));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(x, 0.861, 0.009);
  return keys;
}

export function workbench(scene) {
  const interior = scene.children.find((child) => child.userData.notebook);
  const { notebook } = interior.userData;
  const projects = Object.values(shelves).flat();
  const desk = new T.Group();
  desk.position.set(-3.74, 0, -7.17);
  desk.rotation.y = 0.35;
  scene.add(desk);
  const screen = document.createElement('canvas');
  screen.width = 768;
  screen.height = 444;
  const ctx = screen.getContext('2d');
  const texture = new T.CanvasTexture(screen);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const { x, y, z, tilt, glass, keys } = notebook;
  const panel = new T.Mesh(new T.PlaneGeometry(0.708, 0.409), new T.MeshBasicMaterial({ map: texture }));
  // Fine coating reflection moves over the screen as the camera tracks
  // between projects. The displayed plate stays readable under the sheen.
  panel.material.onBeforeCompile = (shader) => {
    shader.fragmentShader =
      'varying vec2 panelUV;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 viewDir=normalize(-vPanelPoint);
      float incidence=clamp(dot(normalize(vPanelNormal),viewDir),0.,1.);
      float axis=panelUV.x+.24*panelUV.y+viewDir.x*.53;
      float softbox=1.-smoothstep(.0,.30,abs(axis-.52));
      outgoingLight+=vec3(.11,.125,.16)*(softbox*.21+pow(1.-incidence,2.));
      #include <opaque_fragment>`,
      );
    const varyings = 'varying vec3 vPanelPoint,vPanelNormal;\n';
    shader.fragmentShader = varyings + shader.fragmentShader;
    shader.vertexShader =
      varyings +
      'varying vec2 panelUV;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vPanelNormal=normalMatrix*normal;
      vPanelPoint=mvPosition.xyz;
      panelUV=uv;
    `,
      );
  };
  panel.rotation.x = tilt;
  panel.position.set(x, y - Math.sin(tilt) * glass, z + Math.cos(tilt) * glass);
  desk.add(panel, keybed(x, ...keys));
  const glare = ctx.createLinearGradient(0, 0, 670, 380);
  glare.addColorStop(0, '#eee3cd3a');
  glare.addColorStop(0.31, '#fff5ef10');
  glare.addColorStop(0.315, '#fff5ef06');
  glare.addColorStop(1, '#ffeace19');
  const showObject = tableObjects(interior, panel.material);
  let current;
  return (state, time) => {
    showObject(state, time);
    desk.visible = !!state;
    if (!state || current === state.index) return;
    const selected = projects[state.index];
    current = state.index;
    const image = new Image();
    image.onload = () => {
      if (projects[current] !== selected) return;
      const w = (image.height * screen.width) / screen.height;
      ctx.drawImage(image, (image.width - w) * 0.85, 0, w, image.height, 0, 0, screen.width, screen.height);
      ctx.fillStyle = glare;
      ctx.fillRect(0, 0, screen.width, screen.height);
      texture.needsUpdate = true;
      // A cached, reduced-motion frame needs one redraw after SVG decode.
      state.posterRevision = (state.posterRevision || 0) + 1;
    };
    image.src = cover(selected);
  };
}
