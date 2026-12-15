const notes = [
  {
    name: 'About me',
    preview: 'Hi, I’m Mohamed.',
    title: 'Hi, I’m Mohamed.',
    paragraphs: [
      'When I like an app, I take it apart to see how it works. Usually I end up building my own.',
      'I’ll happily spend a whole evening writing code to save myself thirty seconds.',
    ],
    illustration: `<div class="mc-note-signature"><img src="/images/room/charfi.png" alt="Charfi" width="388" height="180" draggable="false"></div>`,
    links: [
      ['Résumé', 'resume'],
      ['Email me', 'contact'],
    ],
  },
  {
    name: 'Aura Home',
    preview: 'My apartment in 3D',
    title: 'My apartment in 3D',
    paragraphs: [
      'I made a miniature version of my apartment. I call it Aura Home.',
      'When I tap the little lamp in the model, the real one lights up.',
    ],
    illustration: `<svg class="mc-note-sketch" viewBox="0 0 172 76" aria-hidden="true">
      <path d="M7 38 36 23l28 13-29 16ZM7 38l1 11 27 14 29-16V36M35 52v11M36 22v-9M28 27l3-8 10 1 3 8zM36 28v7m-4 1h8"/>
      <path d="M69 30Q88 15 104 25m-6-8 7 8-10 2"/>
      <path class="mc-note-shade" fill="#ffdf7a" d="M116 37l7-22q12-1 25 0l7 21q-17 2-39 1Z"/>
      <path d="M135 38v22m-11 4q12-8 24 0-14 2-24 0Zm23-26v8"/>
      <path class="mc-note-rays" d="M111 45l-7 6m11-3-4 9m45-12 9 6m-13-1 4 8"/>
    </svg>`,
    lamp: true,
    links: [['Open Aura Home', 'projects/aura']],
  },
  {
    name: 'Film edits',
    preview: 'Frame by frame',
    title: 'Frame by frame',
    paragraphs: [
      'How long does a shot last before the next cut?',
      'I studied the timing of individual cuts in product films. Then I tried editing my own sequences to music.',
    ],
    illustration: `<svg class="mc-note-sketch" viewBox="0 0 172 76" aria-hidden="true">
      <path fill="#ffe48a" d="M56 10q30 1 56-1l-1 31-54-1Z"/>
      <path d="M5 11l47-1v30L6 41Zm111-1 50 1 1 29h-51ZM16 30l11-11 8 10 6-5 7 8M65 33l17-19 21 20M120 30l8-8 7 6 13-13 16 18"/>
      <path d="M5 56h9l3-5 3 11 5-16 4 20 5-15 4 5h12l4-8 4 14 4-7 2 1h9l4-6 5 16 4-19 4 12 2-3h10l4-4 5 9 4-14 5 19 5-14 4 4h8l3-5 3 10 4-13 4 15 4-7h11"/>
    </svg>`,
    links: [['Open Frame by frame', 'projects/films']],
  },
];

export function mountNotes(host, navigate) {
  host.innerHTML = `<div class="mc-notes">
    <div class="mc-note-list" role="group" aria-label="Notes">
      <div class="mc-note-group">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="m10 2 4 4-1 1-1-.5L9 10v3L3 7h3l3.5-3-.5-1Z"/><path d="M6 10 2 14"/></svg>Pinned
      </div>
      ${notes
        .map(
          (note, index) => `
        ${index === 1 ? '<div class="mc-note-group">Notes</div>' : ''}
        <button type="button" aria-controls="mc-note-page"><b>${note.name}</b><span>${note.preview}</span>
          ${index ? `<span class="mc-note-thumbnail" aria-hidden="true">${note.illustration}</span>` : ''}
        </button>`,
        )
        .join('')}
    </div>
    <div id="mc-note-page" class="mc-note-page" aria-live="polite" tabindex="0"></div>
  </div>`;
  const page = host.querySelector('.mc-note-page');
  const title = host.closest('[data-window]').querySelector('.mx-title b');
  const buttons = [...host.querySelectorAll('.mc-note-list button')];
  let lampOn = true;
  function show(index) {
    const note = notes[index];
    title.textContent = note.name;
    buttons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
    page.innerHTML = `<div class="mc-note-content">
      <div class="mc-note-place">Lausanne, Switzerland</div>
      <h2>${note.title}</h2>
      ${note.paragraphs.map((text) => `<p>${text}</p>`).join('')}
      ${note.lamp ? `<button type="button" class="mc-note-lamp" aria-label="Lamp" title="Toggle lamp" aria-pressed="${lampOn}">${note.illustration}</button>` : note.illustration}
      <div class="mc-note-links">
        ${note.links.map(([label, id]) => `<button type="button">${icons[id.split('/')[0]]}${label}</button>`).join('')}
      </div>
    </div>`;
    const lamp = page.querySelector('.mc-note-lamp');
    if (lamp)
      lamp.onclick = () => {
        lampOn = !lampOn;
        lamp.setAttribute('aria-pressed', String(lampOn));
      };
    page.querySelectorAll('.mc-note-links button').forEach((button, i) => {
      button.onclick = () => navigate(note.links[i][1]);
    });
    page.scrollTop = 0;
  }
  buttons.forEach((button, i) => {
    button.onclick = () => show(i);
    button.onkeydown = (event) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const step = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
      let index = (i + step + buttons.length) % buttons.length;
      if (event.key === 'Home') index = 0;
      if (event.key === 'End') index = buttons.length - 1;
      buttons[index].focus();
      show(index);
    };
  });
  show(0);
}

const email = 'mohamedcharfi@icloud.com';
const external = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3H4m9 0v9"/></svg>';
const icons = {
  contact:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="m2 6 9 7q1 1 2 0l9-7"/></svg>',
  resume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h9l5 5v15H5zM13 2v6h6m-11 4h8m-8 4h5"/></svg>',
  projects:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Zm0 4h20"/></svg>',
};
const copyIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="14" rx="2.5"/><path d="M5 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v.5"/></svg>';

export function mountMail(host) {
  host.innerHTML = `<div class="mc-compose">
    <div class="mc-compose-row">
      <span>To</span>
      <a class="mc-compose-email" href="mailto:${email}">${email}</a>
      <button type="button" class="mc-compose-copy" aria-label="Copy email address" title="Copy email address">
        ${copyIcon}
      </button>
    </div>
    <label class="mc-compose-row">
      <span>Subject</span>
      <input type="text" autocomplete="off" enterkeyhint="next">
    </label>
    <textarea aria-label="Message" autocomplete="off" placeholder="Write a message…"></textarea>
    <div class="mc-compose-bar">
      <a href="https://www.linkedin.com/in/mohamedcharfi/" target="_blank" rel="noopener">LinkedIn ${external}</a>
      <a href="https://github.com/charfimohamed" target="_blank" rel="noopener">GitHub ${external}</a>
      <button type="button" class="mc-copy-draft" disabled>${copyIcon}Copy draft</button>
      <a href="mailto:${email}" class="mc-compose-open" aria-keyshortcuts="Meta+Enter Control+Enter">${icons.contact}Open in Mail</a>
    </div>
    <div class="mc-compose-status" role="status"></div>
  </div>`;
  const address = host.querySelector('.mc-compose-email');
  const open = host.querySelector('.mc-compose-open');
  const subject = host.querySelector('input');
  const body = host.querySelector('textarea');
  const status = host.querySelector('.mc-compose-status');
  const copyDraft = host.querySelector('.mc-copy-draft');
  const title = host.closest('[data-window]').querySelector('.mx-title b');
  const initialTitle = title.textContent;
  let timer;

  function draft() {
    const fields = [];
    if (subject.value) fields.push('subject=' + encodeURIComponent(subject.value));
    if (body.value) fields.push('body=' + encodeURIComponent(body.value.replaceAll('\n', '\r\n')));
    open.href = address.href = 'mailto:' + email + (fields.length ? '?' + fields.join('&') : '');
    copyDraft.disabled = !fields.length;
    title.textContent = subject.value.trim() || initialTitle;
  }
  for (const field of [subject, body]) {
    field.oninput = draft;
    field.onkeydown = (event) => {
      if (event.key !== 'Escape' || event.isComposing) event.stopPropagation();
      if (event.key !== 'Enter' || event.isComposing) return;
      if (event.metaKey || event.ctrlKey) {
        event.preventDefault();
        if (!event.repeat) open.click();
      } else if (field === subject) {
        event.preventDefault();
        body.focus();
      }
    };
  }
  async function copy(text, label) {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = label + ' copied';
    } catch {
      if (text === email) {
        window.getSelection().selectAllChildren(address);
      } else {
        // Keep the original field (and its undo history) intact during manual copy.
        const selection = body.cloneNode();
        selection.readOnly = true;
        selection.value = text;
        selection.setAttribute('aria-label', 'Draft selected. Use Copy.');
        body.replaceWith(selection);
        selection.onblur = () => {
          selection.replaceWith(body);
          status.textContent = '';
        };
        selection.oncopy = () =>
          setTimeout(() => {
            if (document.activeElement === selection) {
              selection.blur();
              body.focus();
            }
          }, 0);
        selection.onkeydown = (event) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          selection.blur();
          body.focus();
        };
        selection.focus();
        selection.select();
      }
      status.textContent = label + ' selected. Use Copy.';
    }
    timer = setTimeout(() => (status.textContent = ''), 2400);
  }
  host.querySelector('.mc-compose-copy').onclick = () => copy(email, 'Address');
  copyDraft.onclick = () => copy(`To: ${email}\nSubject: ${subject.value}\n\n${body.value}`, 'Draft');
}
