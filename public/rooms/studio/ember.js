// A pair of overlapping curved glass edges catch the light of a setting sun.
// Paint once at desktop resolution, shared by the LCD and the settings preview.
export function ember(ctx, night = false) {
  const W = ctx.canvas.width,
    H = ctx.canvas.height;
  ctx.save();
  ctx.scale(W / 2400, H / 1350);

  function paint(gradient, stops) {
    for (const [i, c] of stops) gradient.addColorStop(i, '#' + c);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2400, 1350);
  }
  function glow(x, y, w, h, stops) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    ctx.translate(-1, -1);
    paint(ctx.createRadialGradient(1, 1, 0, 1, 1, 1), stops);
    ctx.restore();
  }
  paint(
    ctx.createLinearGradient(0, 0, 0, 1350),
    night
      ? [
          [0, '0b1023'],
          [0.48, '30223a'],
          [1, 'b8472d'],
        ]
      : [
          [0, 'e9e6e1'],
          [0.34, 'f6eae2'],
          [0.71, 'ffc6aa'],
          [1, 'ff9a6b'],
        ],
  );
  glow(60, 1250, 1410, 1250, [
    [0, night ? '291d36' : 'a8bed4'],
    [1, 'f9ebfa00'],
  ]);
  glow(2400, 830, 920, 930, [
    [0, night ? '302136' : 'e6d8d2'],
    [1, 'fccabe00'],
  ]);
  glow(1240, 1450, 1280, 1260, [
    [0, '871310'],
    [0.41, 'fe3406'],
    [0.54, 'ff5013'],
    [0.64, 'ff5b2dce'],
    [0.75, 'ff855851'],
    [1, 'ff8e6000'],
  ]);
  // The leading and trailing faces of the lens have different radii.
  glow(1035, 1510, 1530, 1400, [
    [0, '991429'],
    [0.42, 'dd170c'],
    [0.58, 'ff3604'],
    [0.665, 'ff731a98'],
    [0.711, 'ffac6020'],
    [1, 'ff7e2200'],
  ]);
  glow(1255, 1550, 1320, 1300, [
    [0, '68122a'],
    [0.38, 'cf0b0b'],
    [0.54, 'ff3a06'],
    [0.636, 'ff660397'],
    [0.68, 'ffad5261'],
    [0.695, 'ffd8a366'],
    [0.7, 'ffdfb761'],
    [0.71, 'ffa66636'],
    [0.76, 'ff792400'],
  ]);
  glow(1960, 1540, 1600, 1170, [
    [0, '891127'],
    [0.47, 'ff5629a4'],
    [0.68, 'ff7d2740'],
    [0.795, 'ffd69825'],
    [0.82, 'ffeed448'],
    [0.822, 'ffe8b886'],
    [0.833, 'ff926928'],
    [0.89, 'ff766a00'],
  ]);
  glow(810, 1590, 1680, 1220, [
    [0, '63052a'],
    [0.44, 'ff1c0669'],
    [0.687, 'fc6c0000'],
    [0.774, 'ffb55940'],
    [0.78, 'ffe9bba8'],
    [0.781, 'fffef4bc'],
    [0.783, 'fffce570'],
    [0.791, 'ffb0811b'],
    [0.829, 'ff976900'],
  ]);
  glow(1240, 1100, 800, 615, [
    [0, 'df170b88'],
    [0.45, 'f8330369'],
    [1, 'ff3d0000'],
  ]);
  ctx.restore();

  // Monochromatic film dither removes gradient banding on 8-bit panels.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const t = tile.getContext('2d'),
    grain = t.createImageData(256, 256);
  let seed = 5617;
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = seed >>> 24;
    grain.data[i + 3] = 255;
  }
  t.putImageData(grain, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.036;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
