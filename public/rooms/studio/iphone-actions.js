import { glyph } from './iphone-art.js';
import { glyph as mediaGlyph } from './safari-library.js';

export function shortcuts(navbar) {
  const actions = [
    ['About me', 'notes/0', 'personal', '#fb773d', '#f6513b'],
    ['My projects', 'projects', 'movies', '#678af4', '#3f60d9'],
    ['Watch later', 'projects/saved', 'clock', '#8b6be7', '#6744cc'],
    ['EPFL projects', 'projects/epfl', 'cap', '#10bdb6', '#0093a3'],
    ['Contact card', 'contact', 'case', '#30ae6d', '#1a9856'],
    ['Résumé', 'resume', 'building', '#fb4967', '#d5274b'],
  ];
  return (
    navbar('Shortcuts') +
    `<div class="ip-scroll ip-actions-list"><h2>All Shortcuts</h2><div>
    ${actions
      .map(
        ([
          name,
          path,
          mark,
          start,
          end,
        ]) => `<button data-ip="${path}" style="background:linear-gradient(150deg,${start},${end})">
       ${mediaGlyph(mark)}${name}</button>`,
      )
      .join('')}
    </div></div>`
  );
}

// The draft lives in this phone session. Hand it to the visitor's mail app
// only on their explicit tap. A handoff never means the message was sent.
export function composeMail(address) {
  let subject = '',
    text = '';
  return {
    clear() {
      subject = text = '';
    },
    show(host, navbar) {
      host.innerHTML =
        navbar('New Message') +
        `<div class="ip-scroll ip-write">
        <p>To <b>Mohamed Charfi</b></p>
        <label>Subject <input type="text" maxlength="150" aria-label="Subject"></label>
        <textarea aria-label="Message" maxlength="1500" placeholder="Write to Mohamed…" rows="7"></textarea>
        <a class="ip-mailto">${glyph('mail')} Open in Mail</a><a href="mailto:${address}">${address}</a>
      </div>`;
      const field = host.querySelector('input'),
        body = host.querySelector('textarea'),
        send = host.querySelector('.ip-mailto');
      field.value = subject;
      body.value = text;
      function update() {
        subject = field.value;
        text = body.value;
        send.href =
          'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      }
      field.oninput = body.oninput = update;
      update();
    },
  };
}
