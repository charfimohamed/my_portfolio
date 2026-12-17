import { roles } from './career.js';

// Six original prints. Keep the company artwork separate from the lighting
// and use the same grid and type sizes on every reverse.
function illustration(c, i, { ink, tint, paper }) {
  c.save();
  c.beginPath();
  c.rect(0, 0, 800, 480);
  c.clip();
  c.fillStyle = ink;
  c.fillRect(0, 0, 800, 480);
  if (i === 0) {
    // The lakeshore at dusk, with the Alpine skyline picked out in foil.
    const sun = c.createLinearGradient(0, 60, 0, 360);
    sun.addColorStop(0, '#ffe6b7');
    sun.addColorStop(1, tint);
    c.fillStyle = sun;
    c.beginPath();
    c.arc(534, 189, 117, 0, 2 * Math.PI);
    c.fill();
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.moveTo(0, 480);
      for (let x = 0; x <= 800; x += 2) {
        const t = x / 70 + k * 2;
        const base = 140 + k * 63 + Math.sin(t) * 46 + Math.cos(t * 2.3) * 17;
        c.lineTo(x, base + Math.sin(t * 7) * 5 + Math.sin(t * 22) * 2 + 3 * Math.cos(t * 13));
      }
      c.lineTo(800, 480);
      c.fillStyle = ['#859a9e', '#4b6872', '#234454', ink][k];
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#f8d296b0';
      c.stroke();
    }
    c.fillStyle = '#829692';
    c.fillRect(0, 365, 800, 115);
    for (let n = 0; n < 46; n++) {
      c.fillStyle = n % 4 ? '#244559' : '#b9c4bb';
      c.fillRect(0, 365 + n * 2.5, 800, 1.6);
      c.fillStyle = '#ffe8b4';
      c.fillRect(505 + Math.cos(n * 23) * 37, 365 + n * 2.5, 14 + 45 * Math.sin(n) ** 2, 2.5);
    }
  } else if (i === 1) {
    for (let x = 0; x < 23; x++) {
      for (let y = 0; y < 15; y++) {
        const phase = Math.sin(x / 4 + y / 3) * 0.5 + 0.5;
        c.fillStyle = (x + 2 * y) % 7 === 0 ? '#eec84d' : phase > 0.48 ? tint : paper;
        c.beginPath();
        c.arc(36 * x, 36 * y, 3.5 + phase * 14, 0, Math.PI * 2);
        c.fill();
      }
    }
  } else if (i === 2) {
    for (let n = 0; n < 45; n++) {
      c.strokeStyle = n % 3 ? tint : paper;
      c.lineWidth = 3.8;
      c.beginPath();
      c.moveTo(-5, -215 + 14 * n);
      c.bezierCurveTo(340, 370 + 14 * n, 450, 430 - 15 * n, 815, 565 - 14 * n);
      c.stroke();
    }
  } else if (i === 3) {
    c.fillStyle = tint;
    c.fillRect(0, 0, 800, 480);
    c.strokeStyle = ink;
    for (let n = 0; n < 35; n++) {
      c.beginPath();
      c.ellipse(685, 406, n * 25, n * 15, 0.28, 0, 2 * Math.PI);
      c.lineWidth = 11;
      c.stroke();
    }
    c.save();
    c.translate(183, 37);
    c.rotate(-0.65);
    c.fillStyle = ink;
    c.fillRect(-422, -205, 680, 418);
    c.fillStyle = paper;
    for (let n = 0; n < 20; n++) c.fillRect(-422, 202 - n * 21, 680, 6);
    c.restore();
  } else if (i === 4) {
    c.fillStyle = paper;
    c.fillRect(0, 0, 800, 480);
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      for (let x = 0; x <= 800; x += 4) c.lineTo(x, 82 + Math.sin(x * 0.006 + j * 0.39) * 98 + j * 59);
      c.strokeStyle = j === 5 ? tint : ink;
      c.lineWidth = 37;
      c.stroke();
    }
  } else {
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 3; y++) {
        c.save();
        c.translate(x * 160 + 80, y * 160 + 80);
        c.rotate((Math.PI / 2) * (x - y));
        c.fillStyle = (x + y) % 3 ? paper : tint;
        c.beginPath();
        c.arc(-80, 80, 158, -Math.PI / 2, 0);
        c.arc(-80, 80, 72, 0, -Math.PI / 2, true);
        c.fill();
        c.restore();
      }
    }
  }
  c.restore();
}

export function printBadge(c, index, item, reverse) {
  const role = roles[index];
  const { ink, paper, name } = role;
  const city = item.company.split(' · ')[1];
  c.fillStyle = paper;
  c.fillRect(0, 0, 800, 1160);
  const text = (s, x, y, font, color = ink, maxWidth = 675) => {
    c.font = font;
    c.fillStyle = color;
    c.fillText(s, x, y, maxWidth);
  };
  c.textAlign = 'center';
  const logo = index === 0 ? 'M A Y A' : name;
  text(logo, 400, 266, index === 0 ? '106px Georgia, serif' : 'bold 122px Helvetica, Arial, sans-serif');
  c.textAlign = 'left';
  if (reverse) {
    text(role.period, 64, 415, '500 46px Arial');
    for (const [i, field] of role.fields.entries()) {
      c.fillStyle = ink + '44';
      c.fillRect(64, 516 + i * 128, 672, 2);
      text(field, 64, 596 + i * 128, 'bold 50px Arial');
    }
    c.fillStyle = ink;
    c.fillRect(0, 952, 800, 208);
    text(city, 64, 1078, '54px Georgia, serif', paper);
    return;
  }
  c.save();
  c.translate(0, 344);
  illustration(c, index, role);
  c.restore();
  text('Mohamed Charfi', 57, 960, 'bold 74px Helvetica, Arial, sans-serif');
  text(city, 61, 1062, '48px Helvetica, Arial, sans-serif');
  c.textAlign = 'right';
  text(item.when, 739, 1062, '41px Menlo, monospace');
}
