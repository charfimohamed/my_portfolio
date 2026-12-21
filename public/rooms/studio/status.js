// The controls change only this desktop, never the visitor's system settings.
const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z" fill="currentColor"/>',
  volume: '<path d="M2 9h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="M15 8q3 4 0 8m3-11q6 7 0 14"/>',
  muted: '<path d="M2 9h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="m16 10 5 5m-5 0 5-5"/>',
  full: '<path d="M3 10V4h6M21 10V4h-6M3 14v6h6m12-6v6h-6"/>',
  exit: '<path d="M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6"/>',
  windows: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M6 8h5v4H6zm8 3h4v5h-4z"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  replay: '<path d="M4 9a8.5 8.5 0 1 1 .5 8M4 3v6h6"/>',
};
const svg = (key) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[key] + '</svg>';
const localTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Zurich',
  hour: '2-digit',
  minute: '2-digit',
});
const monthName = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });

export function statusPanels({ root, menu, voice, refresh, windows }) {
  const dim = document.createElement('div');
  dim.className = 'ms-dimmer';
  root.append(dim);
  const wifi = root.querySelector('.mc-wifi');
  const $ = (selector) => menu.querySelector(selector);
  const viewport = document.documentElement;
  const screen = () => (document.fullscreenElement || document.webkitFullscreenElement) === viewport;
  const enterScreen = viewport.requestFullscreen || viewport.webkitRequestFullscreen;
  const exitScreen = document.exitFullscreen || document.webkitExitFullscreen;
  const canExpand =
    (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) && enterScreen && exitScreen;
  const evening = () => document.body.classList.contains('dusk');
  let brightness = 100;
  const toggle = (key, glyph, text) =>
    '<button data-status="' + key + '"><i>' + svg(glyph) + '</i>' + text + '</button>';
  function slider(key, name, glyph, value) {
    return (
      '<div class="ms-slider"><span>' +
      name +
      '</span><label><input type="range" aria-label="' +
      name +
      '" min="0" max="100" value="' +
      value +
      '" data-level="' +
      key +
      '" style="--value:' +
      value +
      '%">' +
      svg(glyph) +
      '</label></div>'
    );
  }
  function controls() {
    menu.innerHTML =
      '<div class="ms-toggles">' +
      toggle('light', evening() ? 'moon' : 'sun', evening() ? 'Evening' : 'Daylight') +
      toggle('sound', voice.enabled ? 'volume' : 'muted', voice.enabled ? 'Sound on' : 'Muted') +
      (canExpand
        ? toggle('fullscreen', screen() ? 'exit' : 'full', screen() ? 'Exit Full Screen' : 'Full Screen')
        : '') +
      '<button data-action="overview"><i>' +
      svg('windows') +
      '</i>Mission Control</button></div>' +
      slider('display', 'Display', 'sun', brightness) +
      slider('volume', 'Sound', voice.enabled ? 'volume' : 'muted', Math.round(voice.volume * 100)) +
      '<div class="ms-utilities"><button data-action="replay">' +
      svg('replay') +
      'Replay welcome</button>' +
      '<button data-action="settings">Settings…</button></div>';
    $('[data-action=overview]').disabled = !windows.visibleKeys().length;
    $('[data-status=light]').setAttribute('aria-pressed', evening());
    $('[data-status=sound]').setAttribute('aria-pressed', voice.enabled);
    $('[data-status=light]').onclick = () => {
      document.getElementById('light').click();
      controls();
    };
    $('[data-status=sound]').onclick = () => {
      document.getElementById('speaker').click();
      controls();
    };
    if (canExpand) {
      const button = $('[data-status=fullscreen]');
      button.setAttribute('aria-pressed', screen());
      button.title = screen() ? 'Exit browser full screen' : 'Show the entire Mac in full screen';
      button.onclick = async () => {
        button.disabled = true;
        try {
          if (screen()) await exitScreen.call(document);
          else await enterScreen.call(viewport);
        } catch {
          button.lastChild.textContent = 'Try Again';
          button.title = 'Full screen was blocked by your browser';
        } finally {
          button.disabled = false;
        }
      };
    }
    for (const input of menu.querySelectorAll('input')) {
      input.oninput = () => {
        const value = input.valueAsNumber;
        input.style.setProperty('--value', value + '%');
        if (input.dataset.level === 'display') {
          brightness = value;
          dim.style.opacity = (100 - value) * 0.0074;
          return;
        }
        const enabled = voice.enabled;
        voice.setVolume(value / 100);
        if (voice.enabled !== enabled) {
          const button = $('[data-status=sound]');
          const icon = svg(voice.enabled ? 'volume' : 'muted');
          button.innerHTML = '<i>' + icon + '</i>' + (voice.enabled ? 'Sound on' : 'Muted');
          button.setAttribute('aria-pressed', voice.enabled);
          input.nextElementSibling.outerHTML = icon;
          refresh();
        }
      };
      if (input.dataset.level === 'volume') input.onchange = () => voice.cue('next');
    }
  }
  function calendar(offset = 0) {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const start = (first.getDay() + 6) % 7;
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const days = Array.from(
      { length: last },
      (_, i) =>
        '<span' +
        (i === 0 ? ' style="grid-column:' + (start + 1) + '"' : '') +
        (offset === 0 && i + 1 === today.getDate() ? ' aria-current="date"' : '') +
        '>' +
        (i + 1) +
        '</span>',
    );
    menu.innerHTML =
      '<div class="ms-month"><b>' +
      monthName.format(first) +
      '</b><button aria-label="Previous month">' +
      svg('chevron') +
      '</button><button>Today</button><button aria-label="Next month">' +
      svg('chevron') +
      '</button></div>' +
      '<div class="ms-days">' +
      [...'MTWTFSS'].map((d) => '<small>' + d + '</small>').join('') +
      days.join('') +
      '</div>' +
      '<div class="ms-local"><b>Lausanne</b><span>' +
      localTime.format(today) +
      '</span></div>';
    menu.querySelectorAll('.ms-month button').forEach(
      (button, i) =>
        (button.onclick = () => {
          calendar([offset - 1, 0, offset + 1][i]);
          menu.querySelectorAll('.ms-month button')[i].focus({ preventScroll: true });
        }),
    );
  }
  function connection() {
    const connected = navigator.onLine;
    wifi.classList.toggle('ms-offline', !connected);
    if (menu.dataset.panel !== 'Network') return;
    menu.innerHTML =
      '<b>Network</b><div class="ms-connection">' +
      wifi.innerHTML +
      '<span>' +
      (connected ? 'Online' : 'Offline') +
      '</span></div>';
  }
  window.addEventListener('online', connection);
  window.addEventListener('offline', connection);
  connection();
  for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
    document.addEventListener(type, () => {
      if (menu.dataset.panel === 'Control') controls();
    });
  return (key) => {
    menu.dataset.panel = key;
    if (key === 'Control') controls();
    else if (key === 'Calendar') calendar();
    else connection();
  };
}
