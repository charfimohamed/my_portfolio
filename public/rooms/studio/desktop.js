import * as T from '/vendor/three180/three.module.min.js';

const W = 2400,
  H = 1350;
const { PI, sin, cos } = Math,
  tau = PI * 2;
const white = '#ffffff',
  dark = '#1d2939';

function tools(c) {
  function path(d, fill, stroke, lw = 1) {
    const shape = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke(shape);
    }
    return shape;
  }
  function box(x, y, w, h, r, ...rest) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return path(p, ...rest);
  }
  function circle(x, y, r, ...rest) {
    const p = new Path2D();
    p.arc(x, y, r, 0, tau);
    return path(p, ...rest);
  }
  function ramp(g, colors) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  const gradient = (x, y, u, v, ...colors) => ramp(c.createLinearGradient(x, y, u, v), colors);
  const glow = (x, y, r, ...colors) => ramp(c.createRadialGradient(x, y, 0, x, y, r), colors);
  function text(str, x, y, size, weight = 500, color = white, align = 'center') {
    c.font = weight + ' ' + size + 'px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(str, x, y);
    return c.measureText(str).width;
  }
  return { path, box, circle, gradient, glow, text };
}

export function wallpaper(c) {
  const { path, box, gradient, glow } = tools(c);
  box(0, 0, W, H, 0, gradient(360, -180, 790, 1040, '#031734', '#064877', '#158cbb', '#8ef2ed'));
  box(0, 0, W, H, 0, glow(2080, 650, 1370, '#abeff8', '#21b4f5a6', '#2385de00'));
  // Each silk-like fold is lit along one edge and in the hollow below it.
  function fold(edge, fill, ...lights) {
    c.save();
    c.clip(path('M -10 ' + edge + ' V1360 H-10 Z', fill));
    for (const light of lights) box(0, 0, W, H, 0, light);
    c.restore();
  }
  fold(
    '80 C630 110 1000 560 1670 227 C1920 100 2190 -145 2410 -85',
    gradient(690, 405, 2110, 29, '#002c55', '#076da9', '#29bbf2', '#a4f8ff'),
    glow(280, 626, 680, '#00babe', '#1094ac00'),
  );
  fold(
    '329 C349 177 598 279 934 373 C1509 535 1600 415 1919 246 C2120 139 2270 78 2410 70',
    gradient(10, 224, 2450, 231, '#0c738d', '#31d5df', '#007dbb', '#4365c7'),
    glow(2304, 445, 546, '#fee5ec', '#a5dcf9b0', '#028dd500'),
  );
  fold(
    '509 C426 153 940 620 1502 575 C1886 552 2208 311 2410 253',
    gradient(45, 415, 2217, 762, '#94e9eb', '#59a1ff', '#989aff', '#ffb4b9'),
    glow(2260, 354, 480, '#ffcdd3', '#f1cbe700'),
  );
  fold(
    '658 C645 25 1083 1066 1780 679 C1980 568 2216 392 2410 388',
    gradient(0, 541, 2410, 496, '#fa477e', '#ff7547', '#ff284d', '#ff7567'),
    glow(2060, 910, 580, '#ff501d', '#fe7b3600'),
    glow(290, 726, 380, '#f32963', '#ff284500'),
  );
  fold(
    '777 C459 285 883 496 1191 674 S1691 900 1974 711 S2213 517 2410 500',
    gradient(0, 480, 2210, 1000, '#ff562f', '#ff9320', '#ff6176', '#f53165'),
    glow(65, 735, 494, '#ff9051', '#ffa44600'),
    glow(2258, 484, 614, '#ff9a30', '#ff683300'),
  );
  fold(
    '945 C470 327 773 646 1320 881 C1876 1125 2009 785 2410 644',
    gradient(34, 682, 1750, 1260, '#fe3444', '#cd1048', '#670e59', '#382786'),
    glow(2265, 830, 530, '#f52977', '#dd276f00'),
  );
  fold(
    '1128 C275 583 511 639 938 815 C1406 1010 1644 1092 2032 935 Q2290 833 2410 735',
    gradient(220, 765, 2180, 911, '#0d347b', '#194fbd', '#6352eb', '#303ba9'),
    glow(114, 1184, 623, '#0080b1', '#064cc500'),
    glow(2318, 921, 412, '#7661df', '#582cbe00'),
  );
  fold(
    '1305 C168 858 462 680 971 965 C1451 1234 2008 915 2410 957',
    gradient(800, 925, 1030, 1460, '#1687da', '#03377D', '#041337'),
    glow(2027, 1104, 662, '#085cce', '#03318000'),
  );
  fold(
    '1520 C226 840 541 918 983 1106 S1762 1189 2155 1113 Q2310 1082 2410 1100',
    gradient(-50, 943, 2273, 1637, '#079bb7', '#02285c', '#112357', '#093b8b'),
  );
  // A low-amplitude stipple suppresses banding in the large dark gradients.
  const grit = document.createElement('canvas');
  grit.width = grit.height = 128;
  const g = grit.getContext('2d'),
    pixels = g.createImageData(128, 128);
  let seed = 4567;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = seed >>> 24;
    pixels.data[i + 3] = 5;
  }
  g.putImageData(pixels, 0, 0);
  c.fillStyle = c.createPattern(grit, 'repeat');
  c.fillRect(0, 0, W, H);
}

function bar(c, now) {
  const { path, box, circle, gradient, text } = tools(c);
  box(0, 0, W, 43, 0, gradient(0, 0, W, 0, '#14223450', '#00346769', '#14326b65'));
  path('M0 43H2400', null, '#00152c35');
  c.save();
  c.translate(39, 22);
  path(
    'M0 -6 C-10 -11 -12 2 -6 9 Q-4 12 -1 10 Q0 9 3 10 Q7 12 10 4 C5 1 6 -4 9 -5 Q5 -10 0 -6 M0 -7 Q-.4 -12 5 -13 Q5 -8 0 -7',
    white,
  );
  c.restore();
  let x = 80;
  for (const label of ['Safari', 'File', 'Edit', 'View', 'Window', 'Help']) {
    x += text(label, x, 22.7, 21, label === 'Safari' ? 700 : 500, white, 'left') + 34;
  }
  const right = W - 31;
  const date = now
    .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    .replace(',', '');
  const clock = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  c.save();
  c.translate(right - text(date + '  ' + clock, right, 22.4, 21, 500, white, 'right') - 34, 22);
  for (const y of [-6, 5]) {
    box(-11, y - 4, 22, 8, 4, white);
    circle(y < 0 ? -6 : 6, y, 2.8, '#33547a');
  }
  c.translate(-54, 0);
  circle(-2, -2, 7.6, null, white, 2.6);
  path('M4 4L10 10', null, white, 2.65);
  c.translate(-55, 0);
  for (const r of [8, 13.3, 18.6]) {
    c.beginPath();
    c.arc(0, 9, r, -2.3, -0.84);
    c.strokeStyle = white;
    c.lineWidth = 3.35;
    c.stroke();
  }
  circle(0, 6.6, 2.6, white);
  c.translate(-55, 0);
  path('M-12 -3H-7L-2 -8V8L-7 3H-12Z', white);
  for (const r of [5, 10]) {
    c.beginPath();
    c.arc(-2, 0, r, -0.85, 0.85);
    c.lineWidth = 2.1;
    c.stroke();
  }
  c.restore();
}

// Draw at 64 points per icon, reducing as a single texture with the display.
function icon(c, name, now) {
  const { path, box, circle, gradient, text } = tools(c);
  const tile = (...colors) => box(1, 1, 62, 62, 15, gradient(0, 1, 0, 63, ...colors), '#ffffff66', 0.85);
  if (name === 'Finder') {
    c.save();
    c.clip(tile('#51dfff', '#006bf5'));
    path('M35 0H65V64H32Q27 52 30 39H21Q23 17 35 0', '#e9f7ff');
    path('M16 18V25 M46 18V25 M10 40Q31 57 54 40', null, '#142b43', 2.5);
    c.restore();
  } else if (name === 'Apps') {
    tile('#f8fafc', '#858e9b');
    ['#4a97fa', '#fc6e47', '#50cc71', '#34313c', '#ffe345', '#108efa', '#27a0fc', '#944fef', '#f73c5c'].forEach(
      (col, i) => box(9 + 16 * (i % 3), 9 + 16 * Math.floor(i / 3), 13, 13, 3.1, col, '#0004', 0.6),
    );
  } else if (name === 'Safari') {
    tile(white, '#e1e8ee');
    circle(32, 32, 27, gradient(30, 5, 30, 57, '#16d9fa', '#074cee'));
    c.translate(32, 32);
    for (let i = 0; i < 40; i++) {
      path(i % 2 ? 'M0 -26V-23' : 'M0 -26V-20', null, white, 1.22);
      c.rotate(tau / 40);
    }
    path('M-19 19L-4 -4L4 4Z', white);
    path('M19 -19L-4 -4L4 4Z', '#ff2738');
  } else if (name === 'Messages' || name === 'FaceTime') {
    tile('#63f879', '#06b923');
    if (name === 'Messages')
      path('M12 55Q18 51 18 47C-4 37 7 10 32 10C66 10 68 50 32 50L25 49Q21 54 12 55', white);
    else {
      box(7, 16, 34, 32, 6, white);
      path('M44 24L56 17V47L44 40Z', white);
    }
  } else if (name === 'Mail') {
    tile('#3578fe', '#26d2fe');
    box(8, 15, 48, 34, 4, white);
    path('M9 18L32 35L55 18 M10 46L24 31 M40 31L54 46', null, '#358ef8', 2.1);
  } else if (name === 'Maps') {
    c.clip(tile('#ffdc73', '#c4eed3'));
    path('M-2 48L67 23V68H0Z', '#51c9f1');
    path('M0 46L68 18 M23 0L41 65', null, white, 10);
    path('M22 0L41 65', null, '#ff9735', 3);
    circle(28, 31, 19, '#0074ff', white, 3);
    path('M28 17L38 42L28 37L18 42Z', white);
  } else if (name === 'Photos') {
    tile(white, '#edf0f2');
    c.translate(32, 32);
    for (const col of ['#ffa104', '#ffe32b', '#6bcb36', '#15bccd', '#057bfc', '#8655da', '#f03788', '#ff3729']) {
      c.beginPath();
      c.ellipse(0, -14, 7.6, 13.5, 0, 0, tau);
      c.fillStyle = col + 'cd';
      c.fill();
      c.rotate(PI / 4);
    }
  } else if (name === 'Calendar') {
    tile(white, '#eef1f1');
    text(now.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(), 32, 13, 12, 700, '#f62824');
    text(String(now.getDate()), 32, 40, 39, 400, '#111419');
  } else if (name === 'Notes') {
    c.clip(tile(white, '#e9ebed'));
    box(0, 0, 64, 17, 0, '#ffca06');
    for (let y = 24; y < 60; y += 10) box(0, y, 64, 1, 0, '#a7a8ae');
  } else if (name === 'Music') {
    tile('#ff5d76', '#f20b37');
    path('M22 17L49 11V43C49 54 32 55 34 46Q34 42 44 40V24L26 28V49C26 59 9 60 11 50Q11 46 22 45Z', white);
  } else if (name === 'Store') {
    tile('#13c9ff', '#0062fb');
    path('M12 42H38 M20 41L37 12 M27 12L30 17 M36 27L49 51 M43 42H53 M17 48L15 51', null, white, 5.5);
  } else if (name === 'Settings') {
    tile('#e5e7ea', '#818796');
    c.translate(32, 32);
    circle(0, 0, 26, '#303643', '#cfd4d9', 2);
    for (let i = 0; i < 28; i++) {
      path('M0 -24V-19', null, '#bdc2cd', 2.62);
      c.rotate(tau / 28);
    }
    circle(0, 0, 16, null, '#f7f9ff', 4);
    circle(0, 0, 7, null, '#b0b9c3', 4);
    for (let i = 0; i < 3; i++) {
      path('M0 -17V-8', null, '#cad0d8', 4);
      c.rotate(tau / 3);
    }
  } else if (name === 'Terminal') {
    tile('#38393e', '#090b0e');
    path('M13 18L24 27L13 36 M28 38H43', null, white, 3.4);
  } else if (name === 'Preview') {
    tile('#6eaecc', '#174265');
    box(12, 10, 41, 45, 2, '#fff2d6');
    circle(39, 22, 6, '#e36130');
    path('M14 41L25 24L33 32L38 28L50 41Z', '#295269');
  } else if (name === 'Downloads') {
    box(4, 10, 26, 34, 5, '#329edd');
    box(4, 15, 56, 40, 5, '#239bdc');
    box(3, 20, 58, 36, 4, gradient(0, 19, 0, 57, '#86e6fc', '#2faff2'));
    path('M32 26V49 M23 40L32 49L41 40', null, '#2275ac', 3);
  } else if (name === 'Trash') {
    path('M11 8H53L48 58Q32 66 16 58Z', gradient(10, 4, 54, 4, '#a5b3be', white, '#adb7c9'), white, 1);
    for (let i = 0; i < 8; i++)
      path('M' + (16 + i * 4.65) + ' 16L' + (19 + i * 3.8) + ' 56', null, '#687b923b', 2);
    c.beginPath();
    c.ellipse(32, 8, 22, 6, 0, 0, tau);
    c.fillStyle = '#8d9bab';
    c.fill();
    c.strokeStyle = white;
    c.stroke();
  }
}

function dock(c, now) {
  const { box, circle, gradient } = tools(c);
  const apps = [
    'Finder',
    'Apps',
    'Safari',
    'Messages',
    'Mail',
    'Maps',
    'Photos',
    'FaceTime',
    'Calendar',
    'Notes',
    'Music',
    'Store',
    'Settings',
    'Terminal',
    'Preview',
    'Downloads',
    'Trash',
  ];
  const pitch = 77,
    width = apps.length * pitch + 38,
    left = (W - width) / 2,
    top = H - 109;
  c.save();
  c.shadowColor = '#0008';
  c.shadowBlur = 18;
  c.shadowOffsetY = 7;
  const frame = box(left, top, width, 98, 28, gradient(0, top, 0, H, '#afdaff78', '#6b7e9c8a'), '#ffffff84', 1.8);
  c.restore();
  c.save();
  c.clip(frame);
  box(left, top, width, 49, 0, gradient(0, top, 0, top + 49, '#ffffff22', '#ffffff00'));
  c.restore();
  for (let i = 0; i < apps.length; i++) {
    let x = left + 20 + i * pitch;
    if (i === 15) box(x - 2, top + 13, 1.8, 70, 0.9, '#18233588');
    if (i >= 15) x += 12;
    c.save();
    c.translate(x, top + 12);
    c.shadowColor = '#071c396e';
    c.shadowBlur = 4;
    c.shadowOffsetY = 3;
    if (i < 15) box(2, 2, 60, 60, 15, '#243957');
    c.shadowColor = 'transparent';
    icon(c, apps[i], now);
    c.restore();
    if (['Finder', 'Preview', 'Safari'].includes(apps[i])) circle(x + 32, top + 86, 3.5, '#112035');
  }
}

export function desktop() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d'),
    now = new Date();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  wallpaper(c);
  bar(c, now);
  dock(c, now);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}
