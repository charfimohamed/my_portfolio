import { resetVisit } from './visit.js';

const icons = {
  memory: '<path d="M3 9a9 9 0 1 1 .3 7m-.3-12v5h5M12 7v5l3 2"/>',
  size: '<rect x="3" y="7" width="7" height="9" rx="1.5"/><rect x="13" y="5" width="8" height="14" rx="1.5"/>',
  layout: '<path stroke="none" fill="currentColor" d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/>',
  sound: '<path fill="currentColor" d="M4 9h3l5-4v14l-5-4H4z"/><path d="M15 9q2 3 0 6m3-9q4.5 6 0 12"/>',
};

function icon(key) {
  return `<svg class="pref-icon pref-${key}" viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`;
}

export function mountSettings(host, options) {
  host.innerHTML = `
    <div class="preferences">
      <div class="pref-content">
        <div class="pref-heading">Wallpaper</div>
        <div class="pref-wallpapers" role="group" aria-label="Wallpaper"></div>
        <div class="pref-group">
          <label class="pref-row">
            ${icon('size')}Icon size
            <input type="range" min="48" max="88" aria-label="Icon size">
            <span class="pref-value" aria-hidden="true"></span>
          </label>
          <div class="pref-row">
            ${icon('layout')}Icon layout
            <button type="button" class="pref-clean" title="Reset desktop icon positions">Clean Up</button>
          </div>
          <label class="pref-row">
            ${icon('sound')}Sound
            <input type="checkbox" role="switch">
          </label>
          <div class="pref-row">
            ${icon('memory')}Saved in this browser
            <button type="button" class="pref-clean pref-reset" aria-expanded="false">Reset…</button>
          </div>
          <div class="pref-confirm" hidden>
            <b>Clear saved data?</b>
            <p>The Mac will lock. Your layout, settings, saved videos, viewing history and unsent drafts will be cleared.</p>
            <div>
              <button type="button" class="pref-clean pref-cancel">Cancel</button>
              <button type="button" class="pref-clean pref-erase">Reset and lock</button>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  const group = host.querySelector('.pref-wallpapers');
  const size = host.querySelector('input[type="range"]');
  const value = host.querySelector('.pref-value');
  const sound = host.querySelector('input[type="checkbox"]');
  const clean = host.querySelector('.pref-clean');
  const choices = options.wallpapers.map(({ id, name, src }) => {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.dataset.wallpaper = id;
    const thumb = document.createElement('img');
    thumb.src = src;
    thumb.draggable = false;
    thumb.alt = '';
    choice.append(thumb, name);
    choice.onclick = () => {
      options.setWallpaper(id);
      refresh();
    };
    group.append(choice);
    return choice;
  });

  function refresh() {
    for (const choice of choices)
      choice.setAttribute('aria-pressed', String(choice.dataset.wallpaper === options.getWallpaper()));
    size.value = options.getSize();
    value.textContent = size.value + ' px';
    size.setAttribute('aria-valuetext', size.value + ' pixels');
    sound.checked = options.getSound();
  }

  size.oninput = () => {
    options.setSize(size.valueAsNumber);
    refresh();
  };
  sound.onchange = () => {
    options.setSound(sound.checked);
    refresh();
  };
  clean.onclick = () => options.cleanUp();
  const reset = host.querySelector('.pref-reset');
  const confirm = host.querySelector('.pref-confirm');
  const cancel = host.querySelector('.pref-cancel');
  function toggleConfirm(show) {
    reset.setAttribute('aria-expanded', show);
    confirm.hidden = !show;
    (show ? cancel : reset).focus({ preventScroll: true });
    if (show) confirm.scrollIntoView({ block: 'nearest' });
  }
  reset.onclick = () => toggleConfirm(confirm.hidden);
  cancel.onclick = () => toggleConfirm(false);
  host.querySelector('.pref-erase').onclick = resetVisit;
  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !confirm.hidden) {
      event.preventDefault();
      toggleConfirm(false);
    }
  });
  refresh();
  return refresh;
}
