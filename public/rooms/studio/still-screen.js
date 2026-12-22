// The same 1440 × 810 LCD projected by studio.js at each workstation still's
// capture size. Only x, y and the perspective denominator vary on this plane.
const frames = {
  phone: [720, 1460, 0.284986, 0.0011814, -0.0000167, 0.0011443, 0.299152, 0.0000138, 159.877, 304.857],
  tablet: [930, 1040, 0.317911, -0.0019789, 0.0000237, 0.01345, 0.314293, 0.0000204, 242.435, 134.446],
  compact: [
    1300, 1030, 0.291672, -0.00869434, -0.0000473037, 0.00452106, 0.349119, 0.0000146235, 600.526, 282.79,
  ],
  wide: [1680, 1030, 0.358856, -0.011161, -0.0000607827, 0.010636, 0.44817, 0.0000188198, 789.666, 223.776],
};

// Notebook bounds in pixels in each uncropped workstation photograph.
const covers = {
  phone: [23, 637, 93, 46],
  tablet: [129, 487, 118, 62],
  compact: [402, 668, 138, 55],
  wide: [522, 718, 190, 79],
};

// Three corners of the handset glass in the same image coordinate system.
const phones = {
  phone: [629, 531, 682, 535, 619, 651],
  tablet: [728, 339, 783, 340, 726, 456],
  compact: [1146, 556, 1211, 561, 1132, 705],
  wide: [1497, 576, 1586, 583, 1479, 773],
};

export function mountStillScreen() {
  const stage = document.querySelector('#stage');
  const screen = document.querySelector('#mac');
  const layers = [screen, document.querySelector('#screen-start')];
  const book = document.querySelector('#desk-book');
  function project() {
    if (document.body.classList.contains('webgl')) return;
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    const preset = getComputedStyle(stage).getPropertyValue('--desk-frame').trim();
    const [w, h, a, b, p, c, d, q, x, y] = frames[preset];
    const [left, top, bw, bh] = covers[preset];
    const [px, py, rx, ry, lx, ly] = phones[preset];
    // A tall browser viewport can crop the phone off the right edge when
    // using cover. Fit the book and the handset together, then extend the
    // shadow below the desk. All three projections use the same scale.
    const inset = Math.min(14, width * 0.03);
    const scale = Math.min(Math.max(width / w, height / h), (width - 2 * inset) / (rx - left));
    const portrait = w < h;
    const preferred = (width - w * scale) * (portrait ? 0.5 : 0.62);
    const dx = Math.max(inset - left * scale, Math.min(preferred, width - inset - rx * scale));
    const dy = portrait ? 0 : Math.min((height - h * scale) * 0.5, height - (top + bh) * scale - 8);
    document.body.style.setProperty('--desk-position', dx + 'px ' + dy + 'px');
    document.body.style.setProperty('--desk-size', w * scale + 'px ' + h * scale + 'px');
    if (book) {
      const cx = dx + (left + bw / 2) * scale;
      const cy = dy + (top + bh / 2) * scale;
      book.style.width = Math.max(44, bw * scale) + 'px';
      book.style.height = Math.max(44, bh * scale) + 'px';
      book.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%)';
    }
    const handset = document.getElementById('desk-phone');
    handset.style.transform = new DOMMatrix()
      .translate(dx, dy)
      .scale(scale)
      .multiply(new DOMMatrix([(rx - px) / 390, (ry - py) / 390, (lx - px) / 844, (ly - py) / 844, px, py]))
      .toString();
    const projection = new DOMMatrix()
      .translate(dx, dy)
      .scale(scale)
      .multiply(new DOMMatrix([a, b, 0, p, c, d, 0, q, 0, 0, 1, 0, x, y, 0, 1]));
    const transform = projection.toString();
    for (const layer of layers) {
      layer.style.width = '1440px';
      layer.style.height = '810px';
      layer.style.transform = transform;
    }
    stage.style.setProperty('--still-entry', projection.scale(1440 / width, 810 / height).toString());
  }
  const canvas = stage.querySelector('canvas');
  canvas.addEventListener('staticviews', project);
  canvas.addEventListener('webglcontextlost', project);
  window.addEventListener('resize', project);
  project();
}
