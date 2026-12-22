import { noteInk } from './note-ink.js';
import { journalSketch } from './journal-sketch.js';
import { guestCode } from './lock.js';
import { mobileGuide } from './mobile-welcome.js';

// The opening and clue share one recording so the pause between them is
// independent of network speed. Seek into the pause before “One thing, though”.
const macGuide = { src: '/rooms/studio/find-code.mp3', clueAt: 12.785 };
const copyLabel =
  '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/></svg> Copy &amp; unlock';
const hintIcon =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.8a2.76 2.76 0 1 1 4.55 2C12.6 12.7 12 13 12 14.3M12 17v.1"/></svg>';

export function journal({
  voice,
  reduced,
  enter,
  locked,
  world,
  leaveMac,
  returnToMac,
  mobile,
  phoneLocked,
  enterPhone,
}) {
  const book = document.getElementById('desk-book');
  const listen = document.getElementById('listen');
  const silent = document.getElementById('silent');
  const screen = document.getElementById('screen-start');
  const initial = listen.innerHTML;
  const dialog = document.createElement('dialog');
  dialog.id = 'journal';
  dialog.setAttribute('aria-label', 'Red notebook — Mac unlock code');
  dialog.innerHTML = `<button autofocus class="jn-close" aria-label="Close notebook"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
    <div class="jn-stage">
      <div class="jn-book">
        <div class="jn-base">
          <div class="jn-ribbon"></div>
          <div class="jn-page jn-right">
            <button id="take-code" aria-label="Copy guest code ${guestCode} and unlock the Mac">
              <span class="jn-label">Mac unlock code</span>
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
  const right = take.parentElement;
  const surface = dialog.querySelector('.jn-stage');
  const guideTrack = mobile ? mobileGuide : macGuide;
  const needsCode = () => (mobile ? phoneLocked() : locked());
  const primary = mobile ? 'iPhone' : 'Mac';
  let phoneTarget;
  function transferCode(arrived = false) {
    if (phoneTarget) enterPhone(voice.enabled, true, phoneTarget);
    else enter(voice.enabled, true, arrived);
  }
  let stage = '',
    guide,
    resumeSound,
    transferring = false,
    pulse,
    transfer,
    revision = 0;
  let live = false,
    fromMac = false,
    stillZoom,
    progress = 0,
    previous = 0,
    closing = false;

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
    listen.innerHTML = 'Find the code to unlock my ' + primary + ' ' + hintIcon;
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
    const state = needsCode() ? stage && voice.enabled : resumeSound;
    silent.setAttribute(
      'aria-label',
      (silent.title = !stage && needsCode() ? 'Start muted' : state ? 'Mute sound' : 'Turn sound on'),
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
      const clip = new Audio(guideTrack.src);
      guide = clip;
      clip.onerror = () => guideFailed(clip);
      clip.ontimeupdate = () => {
        if (guide === clip && stage === 'intro' && clip.currentTime >= guideTrack.clueAt) showClue();
      };
      clip.onended = () => {
        if (guide !== clip) return;
        if (stage === 'intro') showClue();
        pulse = setTimeout(offerHint, 1400);
      };
    }
    if (guide.currentTime < guideTrack.clueAt) {
      stage = 'intro';
      listen.innerHTML = 'Skip intro <svg><use href="#right"/></svg>';
      listen.title = 'Skip to the clue';
    }
    playGuide();
  }
  function begin(withSound) {
    voice.sound(withSound);
    listen.classList.add('jn-seeking');
    screen.setAttribute('aria-label', 'Enter the guest code');
    if (withSound) beginGuide();
    else silentClue();
    updateAudio();
  }
  // The monitor is a way back in, even if the visitor left the lock
  // screen to look for the notebook. Only a fresh visit starts the guide.
  function backToDesk() {
    resumeSound = voice.enabled;
    if (mobile) {
      const alternate = document.querySelector('.desk-links a');
      alternate.hidden = !needsCode();
    }
    screen.setAttribute('aria-label', locked() ? 'Enter the guest code' : 'Return to my Mac');
    book.hidden = !needsCode();
    if (needsCode()) {
      listen.innerHTML = initial;
      updateAudio();
    } else {
      listen.innerHTML = 'Return to my ' + primary + ' <svg><use href="#right"/></svg>';
      updateAudio();
    }
  }
  function reset() {
    stopGuide();
    if (dialog.open) finish();
    if (!stage) return;
    stage = '';
    listen.innerHTML = initial;
    listen.classList.remove('jn-seeking', 'jn-revealed');
    listen.removeAttribute('title');
    screen.setAttribute('aria-label', 'Explore my Mac with sound');
    updateAudio();
  }
  function open(phone = false) {
    if (dialog.open || !(phone ? phoneLocked() : locked())) return;
    phoneTarget = phone || null;
    const device = phone ? 'iPhone' : 'Mac';
    dialog.setAttribute('aria-label', 'Red notebook — ' + device + ' unlock code');
    take.setAttribute('aria-label', 'Copy guest code ' + guestCode + ' and unlock the ' + device);
    dialog.querySelector('.jn-label').textContent = device + ' unlock code';
    const rect = book.getBoundingClientRect();
    stopGuide();
    if (stage === 'intro') showClue();
    live = world.enabled && !reduced.matches;
    fromMac = live && !phoneTarget && leaveMac();
    previous = performance.now();
    dialog.classList.toggle('jn-live', live);
    if (live) surface.append(take);
    else voice.cue('paper');
    document.body.dataset.mode = 'journal';
    status.innerHTML = copyLabel;
    take.disabled = live;
    dialog.showModal();
    if (live) return;
    // On the still-image desk, pan toward the cover while matching its
    // position and size to the first frame of the CSS opening.
    if (!reduced.matches) {
      const size = spread.offsetWidth;
      const x = rect.width ? rect.left + rect.width / 2 - innerWidth / 2 : 0;
      const y = rect.height ? rect.top + rect.height / 2 - innerHeight / 2 : innerHeight * 0.15;
      const scale = rect.width ? Math.min(1, rect.width / (size * 0.51)) : 0.55;
      if (rect.width) {
        const dx = Math.max(-innerWidth / 2, Math.min(innerWidth / 2, -1.7 * x));
        const dy = Math.max(-innerHeight / 2, Math.min(innerHeight / 2, -1.7 * y));
        stillZoom = document
          .querySelector('#stage')
          .animate([{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px) scale(2.1)` }], {
            duration: 930,
            easing: 'cubic-bezier(.35,0,.2,1)',
            fill: 'forwards',
          });
      }
      spread.animate(
        [
          {
            transform: `translate3d(${x}px,${y}px,0) scale(${scale}) rotateX(${rect.width ? 72 : 12}deg) rotateZ(7deg) translateX(-25%)`,
          },
          { transform: 'translate3d(0,0,0) scale(1) rotateX(0) rotateZ(-2deg) translateX(0)' },
        ],
        { duration: 960, easing: 'cubic-bezier(.35,0,.18,1)' },
      );
    }
  }
  function finish() {
    const restore = fromMac;
    revision++;
    clearTimeout(transfer);
    stillZoom?.cancel();
    stillZoom = undefined;
    transferring = closing = live = fromMac = false;
    progress = 0;
    if (document.body.dataset.mode === 'journal') delete document.body.dataset.mode;
    dialog.close();
    dialog.className = '';
    if (take.parentElement !== right) right.append(take);
    if (restore) returnToMac();
  }
  function close() {
    if (!dialog.open || closing || transferring) return;
    if (!live) return finish();
    fold();
  }
  function fold() {
    closing = true;
    previous = performance.now();
    take.disabled = true;
    dialog.classList.remove('jn-ready');
    dialog.classList.add('jn-closing');
    if (progress > 0.8) voice.cue('paper');
  }
  // A single reversible timeline drives the camera, the book and its
  // sound. The dialog keeps focus until the camera has reached its target.
  function advance(now) {
    if (!live) return;
    if (!world.enabled || reduced.matches) {
      live = false;
      progress = 0;
      if (closing || transferring) {
        const paste = transferring;
        finish();
        if (paste) transferCode();
        return;
      }
      right.append(take);
      dialog.className = '';
      take.disabled = false;
      return;
    }
    const dt = Math.max(0, Math.min(now - previous, 75));
    previous = now;
    if (!closing) {
      if (progress === 1) return;
      const before = progress;
      progress = Math.min(1, progress + dt / 2050);
      if (before < 0.53 && progress >= 0.53) voice.cue('paper');
      if (progress === 1) {
        take.disabled = false;
        dialog.classList.add('jn-ready');
      }
      return;
    }
    progress = Math.max(
      0,
      progress - dt / (transferring && phoneTarget ? 1080 : transferring || fromMac ? 1810 : 1340),
    );
    if (progress === 0) {
      const paste = transferring;
      finish();
      if (paste) transferCode(true);
    }
  }
  function useCode() {
    if (transferring || closing || take.disabled) return;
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
        if (live) return fold();
        finish();
        transferCode();
      },
      live ? 380 : reduced.matches ? 290 : 930,
    );
  }
  listen.onclick = () => {
    if (!needsCode()) return mobile ? enterPhone(resumeSound, false) : enter(resumeSound, false);
    if (!stage) return begin(true);
    if (stage === 'intro') {
      showClue();
      guide.currentTime = guideTrack.clueAt;
      return;
    }
    if (stage === 'revealed') return open(mobile ? 'home' : false);
    stopGuide();
    offerHint();
    stage = 'revealed';
    listen.classList.add('jn-revealed');
    listen.innerHTML = 'Open the red notebook <svg><use href="#right"/></svg>';
    listen.title = 'Open the red notebook';
  };
  silent.onclick = () => {
    if (!needsCode()) {
      resumeSound = !resumeSound;
      updateAudio();
      return;
    }
    if (!stage) return begin(false);
    voice.sound(!voice.enabled);
    updateAudio();
    if (stage === 'revealed' || guide?.ended) return;
    if (voice.enabled) beginGuide();
    else silentClue();
  };
  screen.onclick = () => {
    if (mobile) return enter(stage ? voice.enabled : resumeSound, false);
    if (stage) return enter(voice.enabled, false);
    if (resumeSound !== undefined) return enter(resumeSound, false);
    begin(true);
  };
  book.onclick = () => open(mobile ? 'home' : false);
  dialog.querySelector('.jn-close').onclick = close;
  dialog.addEventListener('click', (e) => {
    // A second tap on the moving book shouldn't dismiss it mid-turn.
    if (live && progress < 1) return;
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
    openPhone: (next) => open(next),
    reset,
    backToDesk,
    advance,
    get progress() {
      return progress;
    },
    get guideTime() {
      return mobile && guide && !guide.paused ? guide.currentTime : 0;
    },
    get clock() {
      // Join the existing monitor approach partway through pulling back
      // from the paper so the camera never stops at the home composition.
      return live && (fromMac || (closing && transferring && !phoneTarget))
        ? 1.849 * Math.max(0, 1 - progress / 0.59)
        : 0;
    },
    get live() {
      return live;
    },
    get active() {
      return dialog.open;
    },
    get seeking() {
      return !!stage;
    },
  };
}
