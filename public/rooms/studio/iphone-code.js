import { guestCode } from './lock.js';
import { glyph } from './iphone-art.js';

// A puzzle about the portfolio. Never open the system keyboard, request
// device credentials, read the clipboard or keep the visitor's digits.
export function phoneCode(glass, { voice, reduced, complete, notebook }) {
  const panel = document.createElement('div');
  panel.className = 'ip-code';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Portfolio guest code');
  panel.inert = true;
  const letters = ['', '', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'];
  panel.innerHTML = `
    <div class="ip-question">
      ${glyph('lock')}
      <strong>Enter Guest Code</strong>
      <p aria-live="polite"></p>
      <div class="ip-dots" role="status">${'<i></i>'.repeat(guestCode.length)}</div>
    </div>
    <div class="ip-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
      .map(
        (n) =>
          `<button type="button" aria-label="${n}" data-digit="${n}">${n}<small aria-hidden="true">${letters[n]}</small></button>`,
      )
      .join('')}</div>
    <div class="ip-code-actions">
      <button type="button" class="ip-book">Open notebook</button>
      <button type="button" class="ip-delete">Cancel</button>
    </div>`;
  glass.append(panel);
  const digits = panel.querySelector('.ip-dots'),
    dots = [...digits.children];
  const prompt = panel.querySelector('p');
  const erase = panel.querySelector('.ip-delete');
  const book = panel.querySelector('.ip-book');
  const clue = 'It’s in the red notebook on my desk.';
  const shortcuts = glass.querySelectorAll('.ip-control, .ip-indicator');
  const checks = [];
  let target,
    timer,
    busy = false;
  const active = () => !panel.inert;
  function render() {
    dots.forEach((dot, i) => dot.classList.toggle('ip-filled', i < checks.length));
    digits.setAttribute('aria-label', checks.length + ' of ' + dots.length + ' digits entered');
    erase.textContent = checks.length ? 'Delete' : 'Cancel';
  }
  function hide() {
    clearTimeout(timer);
    busy = false;
    panel.inert = true;
    for (const shortcut of shortcuts) shortcut.inert = false;
    glass.classList.remove('ip-asking', 'ip-accepted');
    checks.length = 0;
  }
  function cancel() {
    hide();
    glass.querySelector('.ip-lock').inert = false;
    glass.querySelector('.ip-unlock').focus({ preventScroll: true });
  }
  function type(digit) {
    if (!active() || busy) return;
    if (!checks.length) prompt.textContent = clue;
    checks.push(guestCode[checks.length] === digit);
    render();
    if (checks.length !== guestCode.length) return;
    busy = true;
    if (checks.every(Boolean)) {
      glass.classList.add('ip-accepted');
      prompt.textContent = 'Unlocked';
      voice.cue('open');
      timer = setTimeout(
        () => {
          hide();
          complete(target);
        },
        reduced.matches ? 0 : 340,
      );
    } else {
      prompt.textContent = 'Try again or open the notebook.';
      voice.cue('close');
      if (!reduced.matches)
        digits.animate(
          [0, -10, 9, -7, 5, -2, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })),
          { duration: 355 },
        );
      timer = setTimeout(
        () => {
          checks.length = 0;
          busy = false;
          render();
        },
        reduced.matches ? 100 : 375,
      );
    }
  }
  function remove() {
    if (busy) return;
    if (!checks.length) return cancel();
    checks.pop();
    render();
  }
  erase.onclick = remove;
  book.onclick = () => {
    if (busy) return;
    hide();
    notebook(target);
  };
  panel.querySelector('.ip-pad').onclick = (e) => {
    const key = e.target.closest('button');
    if (key) type(key.dataset.digit);
  };
  return {
    get active() {
      return active();
    },
    show(next, paste = false) {
      clearTimeout(timer);
      target = next;
      checks.length = 0;
      busy = false;
      prompt.textContent = clue;
      render();
      glass.querySelector('.ip-lock').inert = true;
      for (const shortcut of shortcuts) shortcut.inert = true;
      glass.classList.add('ip-asking');
      panel.inert = false;
      panel.querySelector('[data-digit]').focus({ preventScroll: true });
      if (paste) {
        // Use the public clue that was tapped even if clipboard access was denied.
        if (reduced.matches) {
          for (const digit of guestCode) type(digit);
          return;
        }
        busy = true;
        const step = () => {
          busy = false;
          type(guestCode[checks.length]);
          if (!busy) {
            busy = true;
            timer = setTimeout(step, 105);
          }
        };
        timer = setTimeout(step, 310);
      }
    },
    hide,
    cancel,
    keydown(e) {
      if (e.key === 'Escape') cancel();
      else if (e.key === 'Backspace' || e.key === 'Delete') remove();
      else if (/^[0-9]$/.test(e.key)) type(e.key);
      else return;
      e.preventDefault();
    },
  };
}
