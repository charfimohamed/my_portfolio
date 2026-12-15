// The view across Lac Léman, just before the sun slips behind the ridge.
export function lakePaper(c) {
  const width = 2400,
    height = 1350,
    horizon = 862;
  const sx = 1350,
    sy = 627;
  let seed = 210;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const color = (gradient, stops) => {
    stops.forEach((stop, i) => gradient.addColorStop(i / (stops.length - 1), stop));
    return gradient;
  };
  const vertical = (from, to, ...stops) => color(c.createLinearGradient(0, from, 0, to), stops);
  function fill(paint, y = 0, h = height) {
    c.fillStyle = paint;
    c.fillRect(0, y, width, h);
  }
  function light(x, y, w, h, ...stops) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    c.fillStyle = color(c.createRadialGradient(0, 0, 0, 0, 0, 1), stops);
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function shape(data, paint) {
    c.fillStyle = paint;
    c.fill(new Path2D(data));
  }
  c.save();
  fill(vertical(0, 824, '#102a68', '#2255a3', '#548ee1', '#a2b6f6', '#ffafaf', '#ffccab'));
  light(sx, sy, 1430, 635, '#ffd5ae', '#ffa3ae7d', '#da88ee20', '#e5afff00');
  // High cirrus catching the last light.
  for (const [x, y, w, dy] of [
    [55, 280, 685, 98],
    [780, 502, 477, 47],
    [370, 450, 688, 66],
    [2540, 199, -984, 168],
    [1900, 449, -560, 71],
    [1670, 539, -366, 19],
  ]) {
    for (let i = 0; i < 41; i++) {
      const t = random();
      c.save();
      c.translate(x + t * w, y + t * dy + (random() - 0.5) * (68 - t * 41));
      c.rotate(dy / w + 0.094 * (random() - 0.5));
      light(0, 0, (0.12 + random() * 0.38) * Math.abs(w), 1 + random() * 18, '#ffecd91c', '#ffc5d200');
      c.restore();
    }
  }
  light(sx, sy + 36, 940, 221, '#ffffc8', '#ffcf91a0', '#ff958500');
  light(sx, sy, 297, 297, '#fffbc8', '#ffdd9577', '#ff9e6500');
  light(sx, sy, 94, 94, '#fffff2', '#fffdcaad', '#ffec9600');
  seed = 506;

  // Displace the midpoints of each slope, keeping the main peaks in place.
  function ridge(points, roughness, paint, haze) {
    const path = new Path2D();
    function edge(x, y, u, v) {
      if (u - x < 4) {
        path.lineTo(u, v);
        return;
      }
      const t = 0.37 + 0.26 * random();
      const a = x + (u - x) * t;
      const b = y + (v - y) * t + roughness * Math.pow(u - x, 0.75) * (random() - 0.5);
      edge(x, y, a, b);
      edge(a, b, u, v);
    }
    path.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) edge(points[i - 2], points[i - 1], points[i], points[i + 1]);
    path.lineTo(points.at(-2), horizon);
    path.lineTo(points[0], horizon);
    path.closePath();
    c.save();
    c.fillStyle = paint;
    c.fill(path);
    c.clip(path);
    if (haze) light(sx, 784, 1180, 485, ...haze);
    c.restore();
  }
  ridge(
    [
      0, 510, 448, 445, 600, 546, 787, 481, 868, 549, 913, 544, 1000, 641, 1063, 617, 1157, 689, 1215, 678, 1296,
      730, 1417, 696, 1454, 670, 1508, 681, 1590, 581, 1627, 595, 1753, 503, 1948, 524, 2133, 407, 2400, 492,
    ],
    0.93,
    vertical(480, 826, '#616dc6', '#b899dc', '#ffc8af'),
    ['#ffc99e', '#ffa391ad', '#f499b000'],
  );
  ridge(
    [
      0, 359, 256, 466, 351, 420, 610, 614, 670, 583, 732, 617, 763, 609, 905, 681, 1006, 697, 1062, 735, 1099,
      716, 1254, 783, 1364, 807, 1510, 732, 1601, 710, 1676, 632, 1731, 645, 1791, 569, 1944, 506, 2012, 514, 2180,
      334, 2210, 355, 2270, 319, 2400, 391,
    ],
    0.88,
    vertical(370, 855, '#283f95', '#4b66c2', '#9da4ec'),
    ['#ffad92', '#ff8d9970', '#b972f600'],
  );
  ridge(
    [
      0, 361, 74, 393, 175, 365, 256, 435, 315, 456, 446, 600, 537, 621, 650, 700, 778, 722, 864, 758, 940, 766,
      1001, 758, 1136, 821, 1313, 862,
    ],
    0.61,
    vertical(431, 875, '#153474', '#2656ab', '#7796ea'),
    ['#d38aa2', '#ab72d770', '#6f72f600'],
  );
  ridge(
    [
      1193, 862, 1392, 826, 1452, 808, 1515, 821, 1730, 716, 1789, 682, 1854, 693, 2075, 549, 2177, 566, 2283, 483,
      2400, 453,
    ],
    0.71,
    vertical(448, 869, '#173679', '#254fb1', '#597fe0'),
    ['#d686a9', '#9464dd6a', '#9772fa00'],
  );
  ridge(
    [0, 526, 149, 620, 246, 636, 370, 720, 469, 720, 607, 771, 699, 784, 780, 828, 1018, 862],
    0.52,
    vertical(564, 876, '#102662', '#133d8f', '#386bcb'),
    ['#ba91dd', '#797ef049', '#ad8ef500'],
  );
  ridge(
    [1557, 862, 1692, 828, 1827, 816, 1999, 729, 2151, 685, 2267, 615, 2400, 566],
    0.52,
    vertical(560, 873, '#0c214e', '#163c8c', '#2855ba'),
    ['#a995f2', '#7a76de4a', '#b594ed00'],
  );
  light(sx, sy + 43, 327, 206, '#fffabe60', '#ff968542', '#ff7a6900');
  c.beginPath();
  c.arc(sx, sy, 36, 0, 2 * Math.PI);
  c.fillStyle = '#fffff4';
  c.fill();

  // Reflect the sky and peaks in progressively broader ripples.
  const reflection = document.createElement('canvas');
  reflection.width = width / 2;
  reflection.height = 310;
  const mirror = reflection.getContext('2d');
  mirror.scale(0.5, -0.5);
  mirror.drawImage(c.canvas, 0, -horizon);
  fill(vertical(horizon, height, '#dca2da', '#7a88dc', '#3157ae', '#102b69', '#07193f'), horizon);
  for (let y = horizon; y < height; y++) {
    const t = (y - horizon) / (height - horizon);
    const wobble = (random() - 0.5) * (3 + 54 * t);
    c.globalAlpha = 0.97 - t * 0.97;
    c.drawImage(reflection, 0, (y - horizon + wobble) * 0.5, width / 2, 1, -32 + wobble, y, width + 64, 1);
  }
  c.globalAlpha = 1;
  light(sx, 960, 404, 345, '#ffd9bba0', '#ff95936b', '#ffc99700');
  light(sx, 1072, 112, 237, '#fff9ceee', '#ffad8d9a', '#ff848800');
  for (let i = 0; i < 3400; i++) {
    const t = random();
    c.fillStyle = i % 2 ? '#fff0ef20' : '#00165022';
    c.fillRect(random() * width, horizon + t * (height - horizon), random() * (14 + 98 * t), 0.3 + t);
  }
  for (let i = 0; i < 860; i++) {
    const t = random();
    const offset = (random() + random() + random() - 1.5) * (23 + t * 145);
    c.globalAlpha = Math.pow(Math.sin(t * Math.PI), 2) * random() * 0.95;
    c.fillStyle = Math.abs(offset) < 42 ? '#ffffe3' : '#ffca97';
    c.fillRect(sx + offset - 10, horizon + t * 426, 4 + random() * (9 + t * 33), 0.5 + t * 2);
  }
  c.globalAlpha = 1;
  fill(vertical(1060, height, '#0a235500', '#03164849', '#00103396'), horizon);
  // Darker headlands and their reflections share a thin band of warm shore lights.
  function headland(shore, top, bottom, length) {
    c.save();
    c.translate(0, bottom);
    const edge = 'M0 0 ' + shore + ' L' + length + ' 0Z';
    c.scale(1, -0.87);
    shape(edge, vertical(0, -top, '#112e69de', '#06205200'));
    c.scale(1, -1 / 0.87);
    shape(edge, vertical(-top, 0, '#07173e', '#0a2355', '#143779'));
    for (let group = 0; group < 8; group++) {
      const center = random() * length * 0.84;
      const y = random() * -5;
      for (let i = 0; i < 9; i++) {
        const x = center + random() * 42;
        const size = random() * 2.1;
        c.fillStyle = '#ffdaa6be';
        c.fillRect(x, y - random() * 3, size, size * 0.8);
        c.fillStyle = '#fda77320';
        c.fillRect(x, 2, size, 16 * random());
      }
    }
    c.restore();
  }
  headland(
    'V-235 Q70 -190 108 -181 T204 -138 Q270 -115 315 -73 C342 -61 384 -52 410 -36 Q440 -17 465 -18 L493 -10',
    235,
    928,
    526,
  );
  c.save();
  c.translate(width, 0);
  c.scale(-1, 1);
  headland('V-211 Q120 -151 192 -138 T340 -103 Q380 -67 482 -47 T646 -19 L718 -6', 205, 947, 751);
  c.restore();
  // A solitary boat on the near side of the sun path.
  c.save();
  c.translate(696, 958);
  light(0, 1, 67, 3, '#18296b', '#15266d00');
  shape('M-31 -8 Q-4 -4 25 -8 L20 -1 Q0 2 -23 -1Z M3 -9 V-76 H4 V-9Z', '#12205b');
  shape('M1 -73 Q-22 -40 -23 -12 L1 -10Z', vertical(-73, -10, '#fffcf3', '#ffdfd1', '#afbaf0'));
  shape('M6 -60 Q12 -33 21 -14 L6 -11Z', '#fff2d8');
  for (let i = 0; i < 36; i++) {
    c.fillStyle = i < 6 ? '#1821589d' : '#fff5d139';
    c.fillRect(random() * 15 - 18 + i / 4, i * 1.6, random() * (30 - i * 0.6), 1.2);
  }
  c.restore();

  const grit = document.createElement('canvas');
  grit.width = grit.height = 128;
  const g = grit.getContext('2d'),
    pixels = g.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = random() * 255;
    pixels.data[i + 3] = 6;
  }
  g.putImageData(pixels, 0, 0);
  fill(c.createPattern(grit, 'repeat'));
  c.restore();
}
