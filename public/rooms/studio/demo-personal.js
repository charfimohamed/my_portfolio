import { shelves } from '/four/content.js';
import { cover } from '../covers.js';

const modes = {
  bot: ['Recurring tasks', 'Schedule a reminder', bot],
  editor: ['Spreadsheet study', 'One paste, one undo', editor],
  films: ['48 frames · 12 fps', 'Find the cut', film],
  portfolio: ['Repository study', 'Build a gallery', gallery],
};

export function mount(context) {
  const { id, panel } = context;
  const [section, title, start] = modes[id];
  panel.innerHTML = `<div class="pd pd-${id}"><div class="pd-body">
    <div class="pd-label">${section} · Demo</div>
    <h2>${title}</h2><div class="pd-view"></div>
  </div></div>`;
  start({ ...context, view: panel.querySelector('.pd-view') });
}

function bot({ view, cue }) {
  const tasks = ['Review my ideas', 'Water the plants', 'Back up my sketches'];
  view.innerHTML = `<div class="pd-aura"><i></i><span>What should I remind you to do?</span></div>
    <div class="pd-settings">
      <label>Task<select>${tasks.map((t) => '<option>' + t + '</option>').join('')}</select></label>
      <label>Time<input aria-label="Reminder time" type="time" value="18:00" required></label>
      <div class="pd-days">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => `<button aria-pressed="${i % 2 === 0 && i < 5}">${d}</button>`).join('')}</div>
    </div>
    <div class="pd-actions"><small>Preview only · No notifications</small><button class="pd-primary">Preview week</button></div>
    <div class="pd-response" aria-live="polite"></div>`;
  const days = [...view.querySelectorAll('.pd-days button')];
  const time = view.querySelector('input'),
    task = view.querySelector('select'),
    button = view.querySelector('.pd-primary'),
    output = view.querySelector('.pd-response');
  const chosen = () => days.filter((d) => d.getAttribute('aria-pressed') === 'true');
  function change() {
    output.replaceChildren();
    button.disabled = !chosen().length || !time.validity.valid;
  }
  days.forEach(
    (day) =>
      (day.onclick = () => {
        day.setAttribute('aria-pressed', String(day.getAttribute('aria-pressed') !== 'true'));
        change();
      }),
  );
  task.onchange = time.oninput = change;
  button.onclick = () => {
    cue();
    output.innerHTML =
      '<b>' +
      task.value +
      '</b>' +
      chosen()
        .map((d) => '<span>' + d.textContent + ' · ' + time.value + '</span>')
        .join('');
    output.scrollIntoView({ block: 'nearest' });
  };
}

function editor({ view, cue }) {
  const initial = [
    [12, 5, 4, 9, 18],
    [9, 14, 2, 6, 9],
    [7, 15, 19, 7, 16],
    [8, 20, 17, 4, 3],
    [11, 4, 14, 2, 12],
  ].flat();
  const patch = [28, 39, 57, 61];
  const snapshots = [{ data: initial, at: 6 }];
  let at = 6,
    step = 0;
  view.innerHTML = `<p>Select a 2 × 2 range, then paste the sample values.</p>
    <div class="pd-sheet"><span></span>${Array.from('ABCDE', (c) => '<span>' + c + '</span>').join('')}
    ${initial.map((n, i) => (i % 5 === 0 ? '<span>' + (i / 5 + 1) + '</span>' : '') + '<button></button>').join('')}</div>
    <div class="pd-actions">
      <div class="pd-patch">${patch.map((x) => '<span>' + x + '</span>').join('')}</div>
      <button class="pd-primary">Paste</button><div class="dm-switch"><button>Undo</button><button>Redo</button></div>
    </div><small aria-live="polite"></small>`;
  const cells = [...view.querySelectorAll('.pd-sheet button')];
  const [paste, undo, redo] = view.querySelectorAll('.pd-actions button');
  const selection = () => [at, at + 1, at + 5, at + 6];
  function paint(action) {
    const selected = selection();
    const data = snapshots[step].data;
    cells.forEach((b, i) => {
      b.textContent = data[i];
      b.setAttribute('aria-label', 'ABCDE'[i % 5] + (Math.floor(i / 5) + 1) + ', ' + data[i]);
      b.setAttribute('aria-pressed', String(selected.includes(i)));
      b.classList.toggle('pd-dirty', data[i] !== initial[i]);
    });
    undo.disabled = step === 0;
    redo.disabled = step === snapshots.length - 1;
    paste.disabled = selected.every((n, i) => data[n] === patch[i]);
    view.querySelector('small').textContent = action + ' · Sum ' + data.reduce((total, x) => total + x, 0);
  }
  cells.forEach(
    (b, i) =>
      (b.onclick = () => {
        at = Math.min(Math.floor(i / 5), 3) * 5 + Math.min(i % 5, 3);
        paint('4 cells selected');
      }),
  );
  paste.onclick = () => {
    const data = snapshots[step].data.slice();
    selection().forEach((n, i) => (data[n] = patch[i]));
    snapshots.splice(++step, Infinity, { data, at });
    cue();
    paint('4 cells pasted');
  };
  undo.onclick = () => {
    at = snapshots[step--].at;
    cue();
    paint('Undone');
  };
  redo.onclick = () => {
    at = snapshots[++step].at;
    cue();
    paint('Restored');
  };
  view.onkeydown = (e) => {
    if (!e.altKey && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      (e.shiftKey ? redo : undo).click();
    }
  };
  paint('4 cells selected');
}

// Two original animated shots. A hard cut switches focal lengths at the chosen frame.
function film({ view, cue, signal }) {
  view.innerHTML = `<canvas width="920" height="360" role="img" aria-label="Animated sunset over a lake"></canvas>
    <div class="pd-actions"><button class="pd-primary">Play</button><input aria-label="Playhead" type="range" min="1" max="48" value="12"><output></output></div>
    <div class="pd-track"><span>Wide</span><span>Close</span></div>
    <label class="pd-actions">Cut at<input aria-label="Cut frame" type="range" min="2" max="47" value="24"><output></output></label>`;
  const canvas = view.querySelector('canvas'),
    c = canvas.getContext('2d');
  const [scrub, cut] = view.querySelectorAll('input'),
    [counter, position] = view.querySelectorAll('output'),
    play = view.querySelector('button');
  let timer;
  function render() {
    const frame = +scrub.value,
      t = (frame - 1) / 47,
      wide = frame < +cut.value;
    counter.value = String(frame).padStart(2, '0') + ' / 48';
    position.value = 'F' + cut.value;
    view.style.setProperty('--cut', ((cut.value - 1) * 100) / 48 + '%');
    c.save();
    c.translate(460, 180);
    const scale = wide ? 1 : 1.81;
    c.scale(scale, scale);
    c.translate((wide ? -460 : -535) - 80 * t, -180);
    const sky = c.createLinearGradient(0, 0, 0, 360);
    ['#535580', '#dc836e', '#ffca77', '#b4615d', '#2b3356'].forEach((s, i) => sky.addColorStop(i / 4, s));
    c.fillStyle = sky;
    c.fillRect(0, 0, 1050, 360);
    c.fillStyle = '#ffedbe';
    c.beginPath();
    c.arc(632, 88 + t * 86, 42, 0, Math.PI * 2);
    c.fill();
    for (let z = 0; z < 3; z++) {
      c.fillStyle = ['#b3686f', '#744960', '#423959'][z];
      c.beginPath();
      c.moveTo(0, 217);
      for (let x = 0; x < 1040; x += 4)
        c.lineTo(
          x,
          128 + z * 33 + Math.sin(x / 85 + z) * 22 + Math.sin(x / 32 - z) * 13 + Math.sin(x / 9 + z) * 4,
        );
      c.lineTo(1040, 217);
      c.closePath();
      c.fill();
    }
    for (let i = 0; i < 130; i++) {
      const x = 632 + Math.sin(i * 59 + t) * i * 0.67;
      c.fillStyle = 'rgba(255,218,153,' + (1 - i / 130) * 0.75 + ')';
      c.fillRect(x - 33, 218 + i, 56 + Math.sin(i * 2 + t * 5) * 19, 1.3);
    }
    c.fillStyle = '#1f213a';
    c.translate(409 + t * 160, 241 + Math.sin(t * 19) * 1.5);
    c.beginPath();
    c.moveTo(-25, 0);
    c.lineTo(28, 0);
    c.lineTo(10, 7);
    c.lineTo(-17, 7);
    c.closePath();
    c.fill();
    c.fillRect(1, -57, 1, 57);
    c.fillStyle = '#fff2d5';
    c.beginPath();
    c.moveTo(-1, -56);
    c.lineTo(-2, -4);
    c.lineTo(-23, -4);
    c.fill();
    c.beginPath();
    c.moveTo(4, -45);
    c.lineTo(4, -4);
    c.lineTo(21, -4);
    c.fill();
    c.restore();
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Play';
  }
  play.onclick = () => {
    if (timer) return stop();
    cue();
    if (+scrub.value === 48) scrub.value = 1;
    render();
    play.textContent = 'Pause';
    timer = setInterval(() => {
      if (document.hidden || !view.offsetWidth || view.closest('.mx-back') || +scrub.value >= 48) return stop();
      scrub.stepUp();
      render();
      if (+scrub.value === +cut.value) cue();
    }, 1000 / 12);
  };
  signal.addEventListener('abort', stop, { once: true });
  scrub.oninput = () => {
    stop();
    render();
  };
  cut.oninput = () => {
    if (!timer) scrub.value = cut.value;
    render();
  };
  render();
}
function gallery({ view, navigate, cue }) {
  const repos = Object.values(shelves)
    .flat()
    .filter((item) => item.link?.[1].startsWith('https://github.com/'));
  view.innerHTML = `<p>Choose the repositories to feature on a sample homepage.</p>
   <div class="pd-actions"><small></small><button class="pd-primary"></button></div>
   <div class="pd-grid"></div>`;
  const selected = new Set(repos.slice(0, 3));
  const button = view.querySelector('.pd-primary'),
    count = view.querySelector('small'),
    grid = view.querySelector('.pd-grid');
  let preview = false;
  function paint() {
    count.textContent = preview
      ? 'Mohamed Charfi · Selected work'
      : selected.size + ' of ' + repos.length + ' selected';
    button.textContent = preview ? 'Edit selection' : 'Preview';
    button.disabled = !selected.size;
    grid.replaceChildren();
    for (const item of preview ? selected : repos) {
      const card = document.createElement('button');
      card.innerHTML = '<img draggable="false" src="' + cover(item) + '" alt=""><b>' + item.title + '</b>';
      if (!preview) card.setAttribute('aria-pressed', String(selected.has(item)));
      card.onclick = () => {
        if (preview) return navigate('projects/' + item.id);
        if (selected.has(item)) selected.delete(item);
        else selected.add(item);
        card.setAttribute('aria-pressed', String(selected.has(item)));
        button.disabled = !selected.size;
        count.textContent = selected.size + ' of ' + repos.length + ' selected';
      };
      grid.append(card);
    }
  }
  button.onclick = () => {
    preview = !preview;
    cue();
    paint();
  };
  paint();
}
