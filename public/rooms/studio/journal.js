import { noteInk } from './note-ink.js';
import { journalSketch } from './journal-sketch.js';
import { guestCode } from './lock.js';

// The opening and clue share one recording so the pause between them is
// independent of network speed. Seek into the silence before “The code’s…”.
const clueAt = 12.785;
const copyLabel =
  '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/></svg> Copy &amp; unlock';
const hintIcon =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.8a2.76 2.76 0 1 1 4.55 2C12.6 12.7 12 13 12 14.3M12 17v.1"/></svg>';

export function journal({ voice, reduced, enter, locked }) {
  const book = document.getElementById('desk-book');
  const listen = document.getElementById('listen');
  const silent = document.getElementById('silent');
  const screen = document.getElementById('screen-start');
  const initial = listen.innerHTML;
  const dialog = document.createElement('dialog');
  dialog.id = 'journal';
  dialog.setAttribute('aria-label', 'Red notebook');
  dialog.innerHTML = `<button autofocus class="jn-close" aria-label="Close notebook"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
    <div class="jn-stage">
      <div class="jn-book">
        <div class="jn-base">
          <div class="jn-ribbon"></div>
          <div class="jn-page jn-right">
            <button id="take-code" aria-label="Copy guest code ${guestCode} and unlock the Mac">
              <span class="jn-ink">${noteInk}</span>
              <span class="jn-action" role="status">${copyLabel}</span>
            </button>
          </div>
        </div>
        <div class="jn-cover">
          <div class="jn-face"><span></span></div>
          <div class="jn-inner">
            <div class="jn-page jn-left">
              <div class="jn-study">${journalSketch}</div>
              <img alt="" aria-hidden="true" draggable="false" src="/images/room/charfi.png" />
            </div>
          </div>
        </div>
      </div>
    </div>`;
  document.body.append(dialog);
  const take = dialog.querySelector('#take-code');
  const status = dialog.querySelector('.jn-action');
  const spread = dialog.querySelector('.jn-book');
  let stage = '',
    guide,
    introduced = false,
    transferring = false,
    pulse,
    transfer,
    revision = 0;

  function stopGuide() {
    guide?.pause();
    guide = null;
    clearTimeout(pulse);
    book.classList.remove('jn-call');
  }
  function offerHint() {
    book.classList.add('jn-call');
  }
  function showClue() {
    stage = 'clue';
    listen.innerHTML = 'Find the code on my desk ' + hintIcon;
    listen.title = 'Show a hint';
  }
  function silentClue() {
    guide?.pause();
    showClue();
    clearTimeout(pulse);
    pulse = setTimeout(offerHint, 4500);
  }
  function guideFailed(clip) {
    if (guide !== clip) return;
    stopGuide();
    showClue();
    offerHint();
  }
  function updateAudio() {
    const state = stage && voice.enabled;
    silent.setAttribute(
      'aria-label',
      (silent.title = stage ? (state ? 'Mute sound' : 'Turn sound on') : 'Start muted'),
    );
    silent.querySelector('use').setAttribute('href', state ? '#audible' : '#mute');
  }
  function playGuide() {
    if (!guide || !voice.enabled || document.hidden) return;
    const clip = guide;
    clip.volume = voice.volume;
    clip.play().catch((error) => {
      if (error.name !== 'AbortError') guideFailed(clip);
    });
  }
  function beginGuide() {
    clearTimeout(pulse);
    book.classList.remove('jn-call');
    if (!guide) {
      const clip = new Audio('/rooms/studio/find-code.mp3');
      guide = clip;
      clip.onerror = () => guideFailed(clip);
      clip.onplaying = () => {
        if (guide === clip) introduced = true;
      };
      clip.ontimeupdate = () => {
        if (guide === clip && stage === 'intro' && clip.currentTime >= clueAt) showClue();
      };
      clip.onended = () => {
        if (guide !== clip) return;
        if (stage === 'intro') showClue();
        pulse = setTimeout(offerHint, 1400);
      };
    }
    if (guide.currentTime < clueAt) {
      stage = 'intro';
      listen.innerHTML = 'Skip intro <svg><use href="#right"/></svg>';
      listen.title = 'Skip to the clue';
    }
    playGuide();
  }
  function begin(withSound) {
    if (!locked()) return enter(withSound, false);
    voice.sound(withSound);
    listen.classList.add('jn-seeking');
    screen.setAttribute('aria-label', 'Enter the guest code');
    if (withSound) beginGuide();
    else silentClue();
    updateAudio();
  }
  function reset() {
    stopGuide();
    if (dialog.open) close();
    if (!stage) return;
    stage = '';
    listen.innerHTML = initial;
    listen.classList.remove('jn-seeking', 'jn-revealed');
    listen.removeAttribute('title');
    screen.setAttribute('aria-label', 'Explore my Mac with sound');
    updateAudio();
  }
  function open() {
    if (dialog.open || !locked()) return;
    const rect = book.getBoundingClientRect();
    stopGuide();
    if (stage === 'intro') showClue();
    voice.cue('paper');
    dialog.showModal();
    document.body.dataset.mode = 'journal';
    status.innerHTML = copyLabel;
    take.disabled = false;
    dialog.classList.remove('jn-done');
    book.dataset.lifted = 'true';
    // Lift the closed cover from its projected place on the desk. The left
    // page is its reverse face and pivots around the cloth spine.
    if (!reduced.matches) {
      const size = spread.offsetWidth;
      const x = rect.width ? rect.left + rect.width / 2 - innerWidth / 2 : 0;
      const y = rect.height ? rect.top + rect.height / 2 - innerHeight / 2 : innerHeight * 0.15;
      const scale = rect.width ? Math.min(1, rect.width / (size * 0.51)) : 0.55;
      const transform =
        'translate3d(' +
        x +
        'px,' +
        y +
        'px,0) scale(' +
        scale +
        ') rotateX(' +
        (rect.width ? 72 : 12) +
        'deg) rotateZ(7deg) translateX(-25%)';
      spread.animate(
        [{ transform }, { transform: 'translate3d(0,0,0) scale(1) rotateX(0) rotateZ(-2deg) translateX(0)' }],
        { duration: 710, easing: 'cubic-bezier(.19,.78,.26,1)' },
      );
    }
  }
  function close() {
    if (!dialog.open) return;
    revision++;
    transferring = false;
    clearTimeout(transfer);
    delete book.dataset.lifted;
    if (document.body.dataset.mode === 'journal') delete document.body.dataset.mode;
    dialog.close();
  }
  function useCode() {
    if (transferring) return;
    const active = ++revision;
    transferring = true;
    dialog.classList.add('jn-done');
    status.textContent = 'Unlocking…';
    voice.cue('next');
    // A browser can refuse clipboard access. The in-page Mac can still
    // accept the code, and never needs to read the visitor's clipboard.
    try {
      navigator.clipboard
        ?.writeText(guestCode)
        .then(() => {
          if (active === revision) status.textContent = '✓ Copied';
        })
        .catch(() => {});
    } catch {}
    transfer = setTimeout(
      () => {
        close();
        enter(voice.enabled, true);
      },
      reduced.matches ? 290 : 930,
    );
  }
  listen.onclick = () => {
    if (!stage) return begin(true);
    if (stage === 'intro') {
      showClue();
      guide.currentTime = clueAt;
      return;
    }
    if (stage === 'revealed') return open();
    stopGuide();
    offerHint();
    stage = 'revealed';
    listen.classList.add('jn-revealed');
    listen.innerHTML = 'Open the red notebook <svg><use href="#right"/></svg>';
    listen.title = 'Open the red notebook';
  };
  silent.onclick = () => {
    if (!stage) return begin(false);
    voice.sound(!voice.enabled);
    updateAudio();
    if (stage === 'revealed' || guide?.ended) return;
    if (voice.enabled) beginGuide();
    else silentClue();
  };
  screen.onclick = () => (stage ? enter(voice.enabled, false) : begin(true));
  book.onclick = open;
  dialog.querySelector('.jn-close').onclick = close;
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.classList.contains('jn-stage')) close();
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  take.onclick = useCode;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) guide?.pause();
    else if (guide && !guide.ended) playGuide();
  });
  return {
    open,
    reset,
    get introduced() {
      return introduced;
    },
    get active() {
      return dialog.open;
    },
    get seeking() {
      return !!stage;
    },
  };
}
