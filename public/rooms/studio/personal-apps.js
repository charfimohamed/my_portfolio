import { sketch } from './note-drawings.js';
import { journalSketch } from './journal-sketch.js';

export const notes = [
  {
    name: 'About me',
    preview: 'Hi, I’m Mohamed.',
    title: 'Hi, I’m Mohamed.',
    paragraphs: [
      'When I like an app, I take it apart to see how it works. Usually I end up building my own.',
      'I’ll happily spend a whole evening writing code to save myself thirty seconds. Then I’ll spend the next one making the button feel right.',
    ],
    illustration: `<div class="mc-note-signature"><img src="/images/room/charfi.png" alt="Charfi" width="388" height="180" draggable="false"></div>`,
    links: [
      ['Résumé', 'resume'],
      ['Email me', 'contact'],
    ],
  },
  {
    name: 'This Mac',
    preview: 'The red notebook',
    title: 'Building this Mac',
    paragraphs: [
      'I wanted you to be able to poke around my computer, so I built a second one in your browser.',
      'Here’s the sketch from the red notebook. You can take the desk apart in Developer Mode.',
    ],
    illustration: `<div class="mc-note-desk">${journalSketch.replace('0 0 360 540', '10 18 334 318')}</div>`,
    links: [['Developer Mode', 'developer']],
  },
  {
    name: 'Aura Home',
    preview: 'The donut lamp',
    title: 'Which light is that?',
    paragraphs: [
      'I know where the donut lamp is in my apartment. Why should I have to remember what I called it in an app?',
      'So I drew my apartment in 3D. Now I tap the little lamp on the tablet and the real one lights up.',
    ],
    illustration: sketch.lamp,
    links: [['Open Aura Home', 'projects/aura']],
  },
  {
    name: 'Aura Bot',
    preview: 'One rule for my bots',
    title: 'Nothing today? Good.',
    paragraphs: [
      'I wanted a secondhand Echo Dot. Checking three marketplaces every morning felt like a job for a bot.',
      'The part I care about most is what happens on a bad day. No good listings, no message. I get my morning back.',
    ],
    illustration: sketch.ping,
    links: [['Open Aura Bot', 'projects/bot'], ['Check my phone', 'iphone']],
  },
  {
    name: 'On my mind',
    preview: 'An Echo Dot for Aura',
    title: 'What if Aura could hear me?',
    paragraphs: [
      'I want to take apart an Echo Dot and see how much of it I can reuse for my own home assistant.',
      'A little test I’d like to try while I’m cooking. Hands full, phone in the other room. “Aura, turn on the donut lamp.”',
    ],
    illustration: sketch.speaker,
    links: [['See the apartment', 'projects/aura']],
  },
  {
    name: 'Back at EPFL',
    preview: 'From Java to robotics',
    title: 'Pong with a real paddle',
    paragraphs: [
      'In my first semester I was writing a Java library for secret messages. By my second year, I was working on a game for rehabilitation.',
      'The paddle was a little robot. Move it across the table with your hand and you could return a serve on screen.',
    ],
    illustration: sketch.pong,
    links: [['See my EPFL projects', 'projects/category/epfl']],
  },
];

const searchIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.25" cy="10.25" r="7.25"/><path d="m16 16 5 5"/></svg>';
const tick =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="2.4" d="M4 13l5 5L20 6"/></svg>';
const clean = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function mountNotes(host, navigate) {
  const frame = host.closest('[data-window]');
  const bar = frame.querySelector('.mx-title');
  const title = bar.querySelector('b');
  bar.insertAdjacentHTML(
    'beforeend',
    `
    <label class="mc-note-find" hidden>
      ${searchIcon}<input type="text" inputmode="search" aria-label="Search notes" placeholder="Search notes" autocomplete="off" spellcheck="false">
    </label>
    <div class="mc-note-tools">
      <button type="button" title="Copy note" aria-label="Copy note">${copyIcon}</button>
      <button type="button" title="Search notes" aria-label="Search notes" aria-expanded="false" aria-controls="mc-note-list">${searchIcon}</button>
    </div>`,
  );
  host.innerHTML = `<div class="mc-notes">
    <div id="mc-note-list" class="mc-note-list" role="group" aria-label="Notes">
      <div class="mc-note-group">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="m10 2 4 4-1 1-1-.5L9 10v3L3 7h3l3.5-3-.5-1Z"/><path d="M6 10 2 14"/></svg>Pinned
      </div>
      ${notes
        .map(
          (note, i) => `
        ${i === 1 ? '<div class="mc-note-group">Notes</div>' : ''}
        <button type="button" aria-controls="mc-note-page">
          <span class="mc-note-name"><b>${note.name}</b><span>${note.preview}</span></span>
          ${i ? `<span class="mc-note-thumbnail" aria-hidden="true">${note.illustration || ''}</span>` : ''}
        </button>`,
        )
        .join('')}
    </div>
    <div id="mc-note-page" class="mc-note-page" aria-live="polite" tabindex="0"></div>
    <span role="status" class="mc-note-status"></span>
  </div>`;
  const page = host.querySelector('.mc-note-page');
  const list = host.querySelector('.mc-note-list');
  const status = host.querySelector('.mc-note-status');
  const field = bar.querySelector('.mc-note-find');
  const input = field.querySelector('input');
  const [copy, search] = bar.querySelectorAll('.mc-note-tools button');
  const buttons = [...list.querySelectorAll('button')];
  const terms = notes.map((n) => clean([n.name, n.preview, n.title, ...n.paragraphs].join(' ')));
  let selected = 0,
    timer;
  function show(index) {
    const note = notes[index];
    buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === index)));
    copy.disabled = !note;
    if (!note) {
      page.innerHTML = `<div class="mc-note-empty">${searchIcon}No matching notes</div>`;
      return;
    }
    selected = index;
    if (list.scrollWidth > list.clientWidth) {
      const rect = buttons[index].getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      list.scrollLeft += Math.min(0, rect.left - bounds.left - 6) + Math.max(0, rect.right - bounds.right + 6);
    }
    title.textContent = note.name;
    page.innerHTML = `<div class="mc-note-content">
      <div class="mc-note-place">Lausanne, Switzerland</div>
      <h2>${note.title}</h2>
      ${note.paragraphs.map((text) => `<p>${text}</p>`).join('')}
      ${note.illustration || ''}
      <div class="mc-note-links">
        ${note.links.map(([label, id]) => `<button type="button">${icons[id.split('/')[0]]}${label}</button>`).join('')}
      </div>
    </div>`;
    page.querySelectorAll('.mc-note-links button').forEach((button, i) => {
      button.onclick = () => navigate(note.links[i][1]);
    });
    page.scrollTop = 0;
  }
  function filter() {
    const words = clean(input.value.trim()).split(/\s+/);
    list.classList.toggle('mc-note-filtered', !!words[0]);
    buttons.forEach((button, i) => {
      button.hidden = !words.every((word) => terms[i].includes(word));
    });
    show(buttons[selected].hidden ? buttons.findIndex((button) => !button.hidden) : selected);
  }
  function toggleSearch(open) {
    field.hidden = !open;
    title.hidden = open;
    search.setAttribute('aria-expanded', String(open));
    search.title = search.ariaLabel = open ? 'Close search' : 'Search notes';
    search.innerHTML = open ? '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg>' : searchIcon;
    if (open) {
      input.focus();
      input.select();
    } else {
      input.value = '';
      filter();
      buttons[selected].focus();
    }
  }
  search.onclick = () => toggleSearch(field.hidden);
  input.oninput = filter;
  frame.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleSearch(true);
    } else if (e.key === 'Escape' && !field.hidden) {
      e.preventDefault();
      e.stopPropagation();
      toggleSearch(false);
    } else if (e.target === input && e.key === 'Enter' && !buttons[selected].hidden) {
      e.preventDefault();
      toggleSearch(false);
    } else if (e.target === input && e.key === 'ArrowDown') {
      e.preventDefault();
      list.querySelector('button:not([hidden])')?.focus();
    }
  });
  buttons.forEach((button, i) => {
    button.onclick = () => {
      selected = i;
      if (field.hidden) show(i);
      else toggleSearch(false);
    };
    button.onkeydown = (event) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const choices = buttons.filter((b) => !b.hidden);
      const step = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
      let index = (choices.indexOf(button) + step + choices.length) % choices.length;
      if (event.key === 'Home') index = 0;
      if (event.key === 'End') index = choices.length - 1;
      choices[index].focus();
      show(buttons.indexOf(choices[index]));
    };
  });
  copy.onclick = async () => {
    clearTimeout(timer);
    const note = notes[selected];
    try {
      await navigator.clipboard.writeText([note.title, ...note.paragraphs].join('\n\n'));
      copy.innerHTML = tick;
      status.textContent = 'Note copied';
    } catch {
      const range = document.createRange();
      range.setStartBefore(page.querySelector('h2'));
      range.setEndAfter(page.querySelector('p:last-of-type'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Note selected. Use Copy.';
    }
    timer = setTimeout(() => {
      copy.innerHTML = copyIcon;
      status.textContent = '';
    }, 1700);
  };
  show(0);
}

const email = 'mohamedcharfi@icloud.com';
const external = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3H4m9 0v9"/></svg>';
const icons = {
  iphone:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="1" width="14" height="22" rx="3"/><path d="M10 4h4m-5 16h6"/></svg>',
  developer:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7L12 2Zm0 10L3 7m9 5 9-5m-9 5v10M7.5 4.5l9 5"/></svg>',
  contact:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="3"/><path d="m2 6 9 7q1 1 2 0l9-7"/></svg>',
  resume:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h9l5 5v15H5zM13 2v6h6m-11 4h8m-8 4h5"/></svg>',
  projects:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m17 7-3 7-7 3 3-7z"/></svg>',
};
const copyIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="14" rx="2.5"/><path d="M5 16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v.5"/></svg>';

export function mountMail(host) {
  host.innerHTML = `<div class="mc-compose">
    <div class="mc-compose-row">
      <span>To</span>
      <a class="mc-compose-email" href="mailto:${email}" title="Mohamed Charfi"><span aria-hidden="true">MC</span>${email}</a>
      <button type="button" class="mc-compose-copy" aria-label="Copy email address" title="Copy email address">
        ${copyIcon}
      </button>
    </div>
    <div class="mc-compose-row">
      <label for="mc-subject">Subject</label>
      <input id="mc-subject" type="text" autocomplete="off" enterkeyhint="next">
      <label class="mc-subject-suggestions" title="Choose a subject">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        <select aria-label="Choose a subject">
          <option value="" disabled selected>Choose a subject</option>
          <option>Working together</option>
          <option>A question about your portfolio</option>
          <option>Let’s grab coffee in Lausanne</option>
        </select>
      </label>
    </div>
    <textarea aria-label="Message" autocomplete="off" placeholder="Write a message…"></textarea>
    <div class="mc-compose-bar">
      <a href="https://www.linkedin.com/in/mohamedcharfi/" target="_blank" rel="noopener">LinkedIn ${external}</a>
      <a href="https://github.com/charfimohamed" target="_blank" rel="noopener">GitHub ${external}</a>
      <button type="button" class="mc-copy-draft" disabled>${copyIcon}Copy draft</button>
      <a href="mailto:${email}" class="mc-compose-open" aria-keyshortcuts="Meta+Enter Control+Enter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 3-7 18-4-7-7-4 18-7Zm0 0L10 14"/></svg>Open in Mail</a>
    </div>
    <div class="mc-compose-status" role="status"></div>
  </div>`;
  const address = host.querySelector('.mc-compose-email');
  const open = host.querySelector('.mc-compose-open');
  const subject = host.querySelector('input');
  const suggestions = host.querySelector('select');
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
    suggestions.parentElement.hidden = !!subject.value;
    title.textContent = subject.value.trim() || initialTitle;
  }
  suggestions.onchange = () => {
    if (subject.value || !suggestions.value) return;
    subject.value = suggestions.value;
    suggestions.selectedIndex = 0;
    draft();
    body.focus();
  };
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
