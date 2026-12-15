// A tiny, transparent computer vision experiment. Score pixels in a synthetic
// aerial tile and compare the detected surface with the known road geometry.
export function mount({ panel, cue }) {
  panel.innerHTML = `<div class="vi-app">
 <div class="vi-picture"><canvas width="880" height="600" role="img" aria-label="Generated aerial image and its detected roads"></canvas>
 <div class="vi-controls"><div class="dm-switch">${['Image', 'Roads', 'Edges'].map((label) => '<button>' + label + '</button>').join('')}</div></div>
 <span>Simulated aerial image</span></div>
 <div class="vi-info"><div><strong>Road detection</strong><div class="vi-sub">Colour threshold experiment</div></div>
 <div class="vi-line"><label for="vi-sense">Sensitivity</label><output></output></div>
 <input id="vi-sense" type="range" value="62" min="0" max="100">
 <div class="vi-meter"><div>Precision<b></b></div><div>Recall<b></b></div></div>
 <button class="vi-next">New image</button></div></div>`;
  let seed = 91,
    mode = 1,
    source,
    scores,
    truth,
    edges;
  const canvas = panel.querySelector('canvas'),
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const range = panel.querySelector('input'),
    output = panel.querySelector('output');
  const buttons = panel.querySelectorAll('.dm-switch button');
  const [precision, recall] = panel.querySelectorAll('.vi-meter b');
  function regenerate() {
    const mask = document.createElement('canvas');
    mask.width = w;
    mask.height = h;
    tile(ctx, mask.getContext('2d'), w, h, seed);
    source = ctx.getImageData(0, 0, w, h);
    truth = mask.getContext('2d').getImageData(0, 0, w, h).data;
    const pixels = source.data;
    scores = new Uint8Array(w * h);
    edges = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) {
      const k = i * 4,
        r = pixels[k],
        g = pixels[k + 1],
        b = pixels[k + 2];
      scores[i] = Math.min(255, Math.hypot(r - 158, g - 154, b - 140));
      // Central luminance differences.
      if (i > w && i < w * (h - 1))
        edges[i] = Math.hypot(pixels[k + 4] - pixels[k - 4], pixels[k + w * 4] - pixels[k - w * 4]) * 3;
    }
    draw();
  }
  function draw() {
    const frame = ctx.createImageData(w, h),
      data = frame.data;
    const limit = 3 + (range.value / 100) ** 2 * 80;
    let hits = 0,
      detected = 0,
      total = 0;
    data.set(source.data);
    for (let i = 0; i < w * h; i++) {
      const k = i * 4,
        found = scores[i] <= limit,
        actual = truth[k + 3] > 127;
      if (found) detected++;
      if (actual) total++;
      if (found && actual) hits++;
      if (mode === 1 && found) {
        data[k] = 255;
        data[k + 1] = 131 + data[k + 1] * 0.17;
        data[k + 2] = 38;
      }
      if (mode === 2) {
        const edge = Math.max(0, edges[i] - 120 + Number(range.value));
        data[k] = 15 + edge * 0.77;
        data[k + 1] = 24 + edge;
        data[k + 2] = 38 + edge;
      }
    }
    output.value = range.value + '%';
    precision.textContent = Math.round((100 * hits) / Math.max(1, detected)) + '%';
    recall.textContent = Math.round((100 * hits) / total) + '%';
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(mode === i)));
    ctx.putImageData(frame, 0, 0);
  }
  range.oninput = () => {
    if (mode === 0) mode = 1;
    draw();
  };
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = i;
        draw();
        cue();
      }),
  );
  panel.querySelector('.vi-next').onclick = () => {
    seed += 219;
    regenerate();
    cue();
  };
  regenerate();
}

function tile(c, m, w, h, seed) {
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  c.save();
  for (const g of [c, m]) {
    g.translate(w / 2, h / 2);
  }
  const angle = r() * 0.8 - 0.4;
  c.rotate(angle);
  m.rotate(angle);
  rect('#536339', -800, -800, 1600, 1600);
  const roads = [];
  for (let x = -650; x < 660;) {
    const width = 90 + r() * 88;
    roads.push([x, -700, x, 700]);
    for (let y = -540; y < 540; y += 119) {
      rect(pick(['#7e8655', '#a39a61', '#6c7849', '#777f4f', '#697548']), x + 2, y + 2, width - 4, 115);
      if (r() < 0.2) continue;
      const roof = pick(['#ac6240', '#beb9a2', '#956954', '#c08e68', '#686c67', '#8e8e80', '#a0624a']);
      for (let j = 0; j < 3; j++) {
        const px = x + 19 + (j * (width - 30)) / 3;
        const py = y + 19 + r() * 38;
        const side = 12 + r() * 10;
        rect('#4a4933', px + 6, py + 7, side, side * 1.6);
        rect(roof, px, py, side, side * 1.6);
        rect('#1b302b61', px + side / 2, py, side / 2, side * 1.6);
        rect('#ffffff55', px + side * 0.48, py, 1, side * 1.6);
        rect('#b1ad9c', px + 1, py + side * 1.6, 6, y + 119 - py - side * 1.6);
      }
    }
    x += width;
  }
  for (let y = -540; y < 600; y += 119) roads.push([-760, y, 760, y]);
  for (let i = 0; i < 11000; i++) {
    const x = r() * 1250 - 625,
      y = r() * 1100 - 550;
    if (Math.sin(x * 0.018) + Math.cos(y * 0.016) + r() * 0.8 < 1.02 && r() > 0.15) continue;
    const size = 2 + r() * 6;
    c.beginPath();
    c.arc(x, y, size, 0, 6.29);
    c.fillStyle = pick(['#425331', '#284533', '#334d38', '#4c5c33']);
    c.fill();
    c.beginPath();
    c.arc(x - 2, y - 2, size * 0.65, 0, 6.29);
    c.fillStyle = '#abb26955';
    c.fill();
  }
  for (const [x, y, a, b] of roads) {
    const size = r() < 0.15 ? 17 : 10;
    for (const g of [c, m]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(a, b);
      if (g === c) {
        g.strokeStyle = '#574e3d';
        g.lineWidth = size + 3;
        g.stroke();
      }
      g.lineWidth = size;
      g.strokeStyle = pick(['#aba591', '#9b988f', '#999588']);
      g.stroke();
    }
    if (size > 10) {
      c.lineWidth = 1;
      c.strokeStyle = '#e8d99e';
      c.setLineDash([8, 10]);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
  const data = c.getImageData(0, 0, w, h);
  for (let i = 0; i < data.data.length; i += 4) {
    const grain = (r() - 0.5) * 27;
    for (let channel = 0; channel < 3; channel++) data.data[i + channel] += grain;
  }
  c.putImageData(data, 0, 0);
}
