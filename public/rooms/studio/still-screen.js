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
    // Match the background's cover crop and focal point in intro.css.
    const scale = Math.max(width / w, height / h);
    const portrait = w < h;
    // Keep the journal inside the crop on tall phones and narrow tablets.
    const dx = portrait
      ? Math.min(0, Math.max((width - w * scale) / 2, 10 - left * scale))
      : (width - w * scale) * 0.62;
    const dy = portrait ? 0 : Math.min((height - h * scale) * 0.5, height - (top + bh) * scale - 8);
    document.body.style.setProperty('--desk-position', dx + 'px ' + dy + 'px');
    if (book) {
      const cx = dx + (left + bw / 2) * scale;
      const cy = dy + (top + bh / 2) * scale;
      book.style.width = Math.max(44, bw * scale) + 'px';
      book.style.height = Math.max(44, bh * scale) + 'px';
      book.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%)';
    }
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
