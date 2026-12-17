import { noteInk } from './note-ink.js';

// A public puzzle. No credentials, accounts, form submission or storage.
const guestCode = '1984';

const avatar = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <defs>
    <linearGradient id="ml-shell" x2=".4" y2="1"><stop stop-color="#fff9ea"/><stop offset="1" stop-color="#ded7c3"/></linearGradient>
    <linearGradient id="ml-crt" x2="0" y2="1"><stop stop-color="#123a60"/><stop offset="1" stop-color="#266789"/></linearGradient>
  </defs>
  <g stroke="none">
    <path fill="#212435" opacity=".24" d="M19 81 61 89 94 75 51 68Z"/>
    <rect x="28" y="66" width="43" height="14" rx="2" fill="#ada28b"/>
    <path fill="#a89c87" d="M66 22h5l5 6v43l-6 5h-4Z"/>
    <rect x="23" y="20" width="48" height="56" rx="4" fill="url(#ml-shell)"/>
    <rect x="27" y="24" width="40" height="35" rx="4" fill="#aaa693"/>
    <rect x="29" y="26" width="36" height="31" rx="6" fill="url(#ml-crt)"/>
    <path fill="#f3fcff" opacity=".15" d="M29 45v-9q0-10 9-10h20Z"/>
    <path stroke="#a0ecff" stroke-width="2.7" d="M40 37v3m13-3v3m-13 7q7 6 14-1"/>
    <rect x="47" y="65" width="19" height="2.3" rx="1" fill="#524f4a"/>
    <rect x="28" y="64" width="6" height="6" rx="1" fill="#f5f1de"/>
    <path d="M29 65h4v1h-4z" fill="#34b76f"/><path d="M29 66h4v1h-4z" fill="#ffbb00"/><path d="M29 67h4v1h-4z" fill="#ec5059"/><path d="M29 68h4v1h-4z" fill="#5877ce"/>
  </g>
</svg>`;

export function guestLock(root, reduced, home, enter) {
  const plane = document.getElementById('note-plane');
  const note = document.getElementById('desk-note');
  const speaker = document.getElementById('speaker');
  const panel = document.createElement('div');
  panel.className = 'ml-lock';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Mohamed’s Mac');
  panel.innerHTML = `
    <div class="ml-status"></div>
    <div class="ml-clock" aria-hidden="true">
      <svg viewBox="0 0 24 24"><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor" stroke="none"/><path stroke-width="2.5" d="M7.3 11V8a4.7 4.7 0 019.4 0v3"/></svg>
      <span></span><b></b>
    </div>
    <div class="ml-account">
      <div class="ml-avatar">${avatar}</div>
      <strong>Mohamed Charfi</strong>
      <div class="ml-entry">
        <input id="guest-code" type="text" inputmode="numeric" enterkeyhint="go" autocomplete="off"
          autocorrect="off" spellcheck="false" maxlength="4" aria-label="Four-digit guest code" placeholder="4-digit guest code">
        <button type="button" class="ml-help" title="Show password hint" aria-label="Show password hint" aria-expanded="false" aria-controls="guest-hint"><span>?</span></button>
      </div>
      <p role="status"></p>
    </div>
    <button type="button" id="guest-hint" class="ml-note" aria-label="Use the code 1984 from the yellow note" title="Use this code" hidden>${noteInk}</button>
    <button type="button" class="ml-back" aria-label="Back to the desk" title="Back to the desk">
      <svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
    </button>`;
  root.append(panel);
  note.classList.add('ml-note');
  note.innerHTML = noteInk;
  const find = (selector) => panel.querySelector(selector);
  const hint = find('#guest-hint');
  const help = find('.ml-help');
  const field = find('#guest-code');
  const entry = find('.ml-entry');
  const message = find('[role=status]');
  const day = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  let unlocked = false,
    live = false,
    approaching = false;
  root.classList.add('mc-locked');
  plane.hidden = false;

  function clock() {
    const now = new Date();
    find('.ml-clock span').textContent = day.format(now);
    find('.ml-clock b').textContent = time.format(now);
  }
  clock();
  const timer = setInterval(clock, 5000);
  function inspect(show) {
    note.setAttribute('aria-expanded', show);
    note.setAttribute(
      'aria-label',
      show ? 'Mac sketch, 1984. Put the note back' : 'Inspect the yellow note on the monitor',
    );
  }
  function reveal(show) {
    hint.hidden = !show;
    help.setAttribute('aria-expanded', show);
    help.ariaLabel = help.title = show ? 'Hide password hint' : 'Show password hint';
    message.textContent = show ? 'The yellow note reads 1984.' : '';
  }
  note.onclick = () => inspect(note.ariaExpanded !== 'true');
  function putBack(e) {
    if (
      !live &&
      note.ariaExpanded === 'true' &&
      !e.target.closest('#desk-note,#screen-start,#listen,#silent,#menu-button')
    )
      inspect(false);
  }
  document.addEventListener('pointerdown', putBack);
  // On phones the browser can keep its layout viewport at full height when
  // the number pad appears. Fit the controls above the visible bottom edge.
  function fit() {
    const viewport = window.visualViewport;
    if (!live || !viewport) return;
    panel.style.height = Math.min(innerHeight, viewport.height + viewport.offsetTop) + 'px';
  }
  function sync(inside, ready) {
    if (unlocked) return;
    live = inside && ready;
    approaching = inside && !ready;
    plane.hidden = live || (inside && !document.body.classList.contains('webgl'));
    plane.inert = inside;
    if (!live) {
      field.value = '';
      reveal(false);
      panel.style.height = '';
      if (!inside) inspect(false);
      return;
    }
    find('.ml-status').append(speaker);
    reveal(note.ariaExpanded === 'true');
    fit();
    if (matchMedia('(pointer:fine)').matches) field.focus({ preventScroll: true });
    if (field.value.length === 4) check();
  }
  // Match the final camera frame to the responsive layout. Measure only at
  // handoff so the 16:9 screen can stay a single surface for the whole zoom.
  function settle() {
    const nodes = !unlocked && !reduced.matches ? [find('.ml-clock b'), find('.ml-account')] : [];
    const before = nodes.map((node) => node.getBoundingClientRect());
    root.classList.add('mc-live');
    root.inert = false;
    sync(true, true);
    if (unlocked) return;
    nodes.forEach((node, i) => {
      const rect = node.getBoundingClientRect();
      const old = before[i];
      if (!rect.height || !old.height) return;
      const y = old.top - rect.top + (old.height - rect.height) / 2;
      node.animate(
        [
          { transform: 'translateY(' + y + 'px) scale(' + old.height / rect.height + ')' },
          { transform: 'none' },
        ],
        { duration: 300, easing: 'cubic-bezier(.2,.72,.32,1)' },
      );
    });
  }
  window.visualViewport?.addEventListener('resize', fit);
  function release(animate) {
    if (unlocked) return;
    unlocked = true;
    live = false;
    clearInterval(timer);
    document.removeEventListener('pointerdown', putBack);
    window.visualViewport?.removeEventListener('resize', fit);
    plane.hidden = true;
    field.value = '';
    field.blur();
    panel.inert = true;
    if (panel.contains(speaker)) root.querySelector('.mc-volume').append(speaker);
    root.classList.remove('mc-locked');
    if (animate && !reduced.matches) {
      panel.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.08)' }], {
        duration: 390,
        easing: 'cubic-bezier(.18,.66,.35,1)',
        fill: 'forwards',
      }).onfinish = () => panel.remove();
      const dock = root.querySelector('#mac-dock');
      dock.animate(
        [
          { opacity: 0, translate: '-50% 70%' },
          { opacity: 1, translate: '-50% 0' },
        ],
        { duration: 440, easing: 'cubic-bezier(.22,.82,.25,1)' },
      );
    } else panel.remove();
  }
  function check() {
    field.value = field.value.replace(/[^0-9]/g, '').slice(0, 4);
    if (field.value === guestCode) {
      release(true);
      enter();
    } else if (field.value.length === 4) {
      field.value = '';
      reveal(true);
      message.textContent = 'Try again. The guest code on the note is 1984.';
      if (!reduced.matches)
        entry.animate(
          [0, -9, 8, -6, 4, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })),
          { duration: 340 },
        );
    }
  }
  field.oninput = check;
  help.onclick = () => {
    reveal(hint.hidden);
    if (matchMedia('(pointer:fine)').matches) field.focus({ preventScroll: true });
  };
  hint.onclick = () => {
    field.value = guestCode;
    check();
  };
  find('.ml-back').onclick = home;
  function keydown(e) {
    if (unlocked || e.altKey || e.ctrlKey || e.metaKey) return false;
    if (approaching) {
      // Visitors can start typing into the visible field during the zoom.
      if (/^[0-9]$/.test(e.key) && field.value.length < 4) field.value += e.key;
      else if (e.key === 'Backspace') field.value = field.value.slice(0, -1);
      else if (e.key === 'Escape') home();
      else return true;
    } else if (!live) {
      if (e.key !== 'Escape' || note.ariaExpanded !== 'true') return false;
      inspect(false);
    } else if (e.key === 'Escape') {
      if (!hint.hidden) reveal(false);
      else home();
    } else if (e.key === '?' || (e.key === 'Enter' && e.target === field)) {
      reveal(true);
    } else if (e.target !== field && /^[0-9]$/.test(e.key)) {
      field.focus({ preventScroll: true });
      field.value += e.key;
      check();
    } else return live;
    e.preventDefault();
    return true;
  }
  return {
    sync,
    settle,
    release,
    keydown,
    get locked() {
      return !unlocked;
    },
  };
}
