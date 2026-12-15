// A coast at dusk, painted at the native resolution of the desktop canvas.
export function coast(ctx) {
  const w = 2400,
    h = 1350;
  const stops = (g, colors) => {
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  };
  const sweep = (x, y, a, b, ...colors) => stops(ctx.createLinearGradient(x, y, a, b), colors);
  function glow(x, y, rx, ry, angle, color, mid) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(rx, ry);
    ctx.fillStyle = stops(ctx.createRadialGradient(0, 0, 0, 0, 0, 1), [
      color,
      mid || color.slice(0, 7) + '72',
      color.slice(0, 7) + '00',
    ]);
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function ridge(curve, gradient, edge, light) {
    const line = new Path2D(curve);
    const body = new Path2D(line);
    body.lineTo(w + 10, h + 10);
    body.lineTo(-10, h + 10);
    body.closePath();
    ctx.fillStyle = gradient;
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    light();
    ctx.restore();
    if (edge) {
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = edge;
      ctx.stroke(line);
    }
  }
  ctx.save();
  ctx.fillStyle = sweep(0, -150, 0, 510, '#172167', '#774dcb', '#ea7ea0', '#ffac6f', '#fff2b9');
  ctx.fillRect(0, 0, w, h);
  glow(1190, 324, 1180, 333, -0.15, '#fff2ba', '#ffad677a');
  glow(2089, -132, 865, 420, -0.23, '#9f2ba0');
  glow(0, 20, 880, 368, 0.27, '#34409e');
  glow(540, 200, 794, 122, 0.1, '#ff385cb9', '#ff72414b');
  glow(1930, 166, 670, 170, -0.13, '#ff7f53');

  // Distant sunlit ridges.
  ridge(
    'M-10 600 C1383 560 1168 97 2410 284',
    sweep(1340, 450, 1245, 150, '#ae2275', '#ff3656', '#ff9562', '#ffdaa5'),
    '#ffe0ba66',
    () => {
      glow(1460, 152, 550, 190, -0.32, '#fff7c8');
      glow(2240, 86, 637, 470, -0.18, '#b12380');
    },
  );
  ridge(
    'M-10 124 C625 171 738 489 1294 372 S2016 58 2410 240',
    sweep(0, 124, 0, 640, '#ff8971', '#ff3a5b', '#d42370', '#5f1e84'),
    '#ffcf8570',
    () => {
      glow(1100, 328, 825, 264, -0.11, '#ff6645', '#ff70416b');
      glow(512, 423, 604, 241, 0.53, '#e20850');
      glow(1974, 273, 922, 241, -0.28, '#801e8d');
      glow(1300, 385, 408, 153, -0.28, '#ffad6e');
    },
  );
  ridge(
    'M-10 215 C320 307 570 675 1248 465 S1930 205 2410 100',
    sweep(0, 240, 71, 762, '#ff315e', '#c5268b', '#571a98', '#1d1b72'),
    null,
    () => {
      glow(1353, 391, 670, 162, -0.36, '#ff5c67', '#f5307c8c');
      glow(1014, 570, 630, 276, -0.18, '#7e27bb');
      glow(416, 489, 881, 274, 0.25, '#fa193b');
      glow(2258, 103, 953, 418, -0.4, '#622aac');
    },
  );

  // Cool backlight, flowing down through the headlands.
  ridge(
    'M-10 466 C559 300 476 884 1294 440 S1890 200 2410 98',
    sweep(1052, 608, 922, 268, '#321786', '#4935dc', '#d596fa'),
    '#ffbeff61',
    () => {
      glow(1760, 225, 851, 183, -0.395, '#b1a8ff', '#614efd84');
      glow(785, 620, 616, 270, -0.07, '#8316aa');
      glow(0, 411, 662, 238, 0.44, '#d31965');
      glow(2332, 80, 392, 309, 0.1, '#22248b');
    },
  );
  ridge(
    'M-10 721 C656 943 1234 782 1731 306 Q2046 4 2410 152',
    sweep(1766, 93, 1969, 600, '#8dfafb', '#427eff', '#2337db', '#241784'),
    '#a6eeffb6',
    () => {
      glow(1973, 140, 512, 153, -0.52, '#b6faff', '#81dbff83');
      glow(2076, 106, 450, 317, -0.17, '#289ff4');
      glow(884, 747, 675, 207, -0.39, '#4912ad');
      glow(48, 782, 695, 234, 0.16, '#eb2f94');
    },
  );
  ridge(
    'M-10 522 C528 1236 1323 260 1849 260 C2058 260 2195 140 2410 162',
    sweep(1100, 554, 1250, 1000, '#42dbfe', '#0466f7', '#2433d8', '#211886'),
    '#64d8ff7f',
    () => {
      glow(422, 688, 677, 207, 0.12, '#9614ae');
      glow(905, 620, 826, 220, -0.28, '#3e4bff');
      glow(2192, 195, 602, 260, -0.22, '#363bdd');
      glow(1667, 349, 776, 156, -0.382, '#8ffff9', '#2ff3ff85');
      glow(10, 660, 559, 205, 0.31, '#ee1f69');
    },
  );
  ridge(
    'M-10 615 C515 1239 1242 390 1854 397 S2268 247 2410 216',
    sweep(1752, 329, 2028, 946, '#2768ff', '#173fd4', '#191275', '#0a1050'),
    null,
    () => {
      glow(1782, 385, 695, 254, -0.22, '#00c5ff', '#0980ffb8');
      glow(1330, 601, 833, 160, -0.34, '#101fdd8c', '#152adb4d');
      glow(825, 755, 913, 216, -0.247, '#383afd');
      glow(160, 765, 514, 163, 0.296, '#b520ae');
      glow(2347, 369, 392, 283, -0.36, '#050f69');
    },
  );
  ridge(
    'M-10 692 C632 1326 1443 302 2410 485',
    sweep(1253, 737, 1323, 1227, '#0f53ed', '#051796', '#05094e'),
    '#c4ffff37',
    () => {
      glow(1811, 565, 846, 240, -0.238, '#1368ff');
      glow(692, 956, 946, 160, -0.061, '#1823bd');
      glow(50, 774, 548, 150, 0.377, '#6117ba');
    },
  );
  ridge(
    'M-10 824 C1071 1365 1531 948 2410 303',
    sweep(0, 873, 44, 1390, '#172abf', '#091474', '#050f40'),
    null,
    () => {
      glow(2408, 508, 974, 282, -0.36, '#0c53e0');
      glow(722, 975, 866, 166, -0.15, '#0d49ea');
      glow(104, 884, 801, 315, 0.39, '#390d86');
    },
  );
  ridge(
    'M-10 799 C787 1818 1857 540 2410 571',
    sweep(39, 923, 1451, 1388, '#210e74', '#0a2995', '#000a40'),
    null,
    () => {
      glow(2296, 704, 1291, 291, -0.358, '#0326ad');
      glow(1266, 1099, 1010, 203, -0.28, '#084aed');
    },
  );
  // A faint, repeatable dither keeps the large gradients smooth.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 192;
  const g = grain.getContext('2d');
  const pixels = g.createImageData(192, 192);
  let seed = 6;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const shade = seed >>> 24;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = shade;
    pixels.data[i + 3] = 255;
  }
  g.putImageData(pixels, 0, 0);
  ctx.globalAlpha = 0.021;
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
