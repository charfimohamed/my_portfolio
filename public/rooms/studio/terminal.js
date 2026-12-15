import { shelves } from '/four/content.js';

// A closed set of portfolio routes. Input never leaves this window.
const apps = {
  about: 'about',
  mail: 'contact',
  finder: 'finder',
  resume: 'resume',
  education: 'education',
  experience: 'experience',
  projects: 'projects',
  developer: 'developer',
  settings: 'settings',
};
const projects = Object.values(shelves).flat();
const commands = [
  'help',
  'whoami',
  'ls',
  'open',
  'find',
  'cat',
  'random',
  'history',
  'clear',
  'pwd',
  'date',
  'dev',
];
const destinations = [...Object.keys(apps), ...projects.map((p) => p.id)];
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const promptText = 'mohamed@iMac ~ %';
export function mountTerminal(host, navigate) {
  host.innerHTML = `<div class="term-terminal">
    <div class="term-screen">
      <div class="term-log" role="log" aria-label="Terminal output" aria-live="polite"></div>
      <label class="term-prompt">
        <span>${promptText}</span>
        <input type="text" inputmode="text" enterkeyhint="go" maxlength="200" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-label="Portfolio command" placeholder="Type a command">
      </label>
    </div>
  </div>`;
  const viewport = host.querySelector('.term-screen'),
    log = host.querySelector('.term-log'),
    input = host.querySelector('input');
  const history = [];
  let index = 0,
    draft = '';
  const bottom = () => {
    viewport.scrollTop = viewport.scrollHeight;
  };
  const line = (text = '', style = '') => {
    if (log.childElementCount >= 220) log.firstElementChild.remove();
    const row = document.createElement('div');
    row.className = style;
    row.textContent = text;
    log.append(row);
    return row;
  };
  function example(row, cmd, label = cmd) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => run(cmd);
    row.append(button);
  }
  function links(entries, command = 'open') {
    const row = line('', 'term-paths');
    for (const item of entries) example(row, command + ' ' + item, item);
  }
  function describe(project) {
    const row = line();
    example(row, 'open ' + project.id, project.title);
    row.append('  ' + project.company);
    line(project.note);
  }
  function run(value) {
    const text = value.trim();
    input.value = completed = '';
    if (!text) return;
    if (history.length === 100) history.shift();
    history.push(text);
    index = history.length;
    draft = '';
    line(promptText + ' ' + text, 'term-echo');
    const [command, ...rest] = text.toLowerCase().split(/\s+/);
    const arg = rest
      .join(' ')
      .replace(/^(~\/|\.\/|projects\/)/, '')
      .replace(/\/$/, '');
    const has = (s) => Object.hasOwn(apps, s);
    const aliases = {
      dev: 'developer',
      notes: 'about',
      contact: 'mail',
    };
    const key = Object.hasOwn(aliases, arg) ? aliases[arg] : norm(arg);
    const match = arg && projects.find((p) => norm(p.title) === norm(arg) || norm(p.id) === norm(arg));
    let dest = '';
    switch (command) {
      case 'help':
        for (const [name, detail] of [
          ['whoami', 'meet Mohamed'],
          ['ls', 'list apps'],
          ['ls projects', 'browse work'],
          ['open aura', 'open an app or project'],
          ['cat films', 'read a project note'],
          ['find java', 'search the collection'],
          ['random', 'pick a project'],
          ['dev', 'inspect the desk'],
          ['history', 'recent commands'],
          ['clear', 'clear the screen'],
        ]) {
          const row = line('', 'term-command');
          example(row, name);
          row.append(detail);
        }
        line('↑ ↓ history      Tab complete      Ctrl L clear', 'term-muted');
        break;
      case 'clear':
        log.replaceChildren();
        break;
      case 'history':
        history.forEach((s, i) => line(String(i + 1).padStart(3, ' ') + '  ' + s));
        break;
      case 'pwd':
        line('~/Portfolio');
        break;
      case 'date':
        line(
          new Intl.DateTimeFormat('en-GB', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Europe/Zurich',
          }).format(new Date()) + ' · Lausanne',
        );
        break;
      case 'whoami':
        line('Mohamed Charfi  ·  Lausanne, Switzerland', 'term-who');
        line('Forward deployed engineer at MAYA. I like taking apps apart and building my own.');
        links(['about', 'resume', 'mail']);
        break;
      case 'ls':
        if (!arg || arg === 'apps' || arg === '~') links(Object.keys(apps));
        else if (arg === 'projects') {
          for (const [shelf, entries] of Object.entries(shelves)) {
            line(shelf, 'term-muted');
            links(entries.map((p) => p.id));
          }
        } else line('Try ls or ls projects', 'term-warn');
        break;
      case 'find': {
        const hits = projects.filter(
          (p) => arg && [p.id, p.company, p.note, p.title].join(' ').toLowerCase().includes(arg),
        );
        if (hits.length) links(hits.map((p) => p.id));
        else line(arg ? 'No projects found.' : 'Try find java', 'term-warn');
        break;
      }
      case 'cat':
        if (match) describe(match);
        else line('Try cat aura or ls projects', 'term-warn');
        break;
      case 'random':
        describe(projects[Math.floor(Math.random() * projects.length)]);
        break;
      case 'open':
        if (has(key)) dest = apps[key];
        else if (match) dest = 'projects/' + match.id;
        else line('Try open projects or open aura', 'term-warn');
        break;
      case 'dev':
        dest = 'developer';
        break;
      default:
        if (has(command)) dest = apps[command];
        else line('Unknown portfolio command. Try help.', 'term-warn');
    }
    bottom();
    if (dest) {
      input.blur();
      navigate(dest);
    } else if (matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true });
  }
  let completed = '';
  input.oninput = () => {
    completed = '';
  };
  function hint() {
    if (input.value === completed) {
      completed = '';
      return false;
    }
    const parts = input.value.trimStart().toLowerCase().split(/\s+/);
    const last = parts.pop();
    const candidates = parts.length ? (parts[0] === 'ls' ? ['projects', 'apps'] : destinations) : commands;
    const options = candidates.filter((s) => s.startsWith(last));
    if (!options.length) return false;
    let common = options[0];
    while (!options.every((s) => s.startsWith(common))) common = common.slice(0, -1);
    input.value = [...parts, common].join(' ') + (options.length === 1 ? ' ' : '');
    completed = input.value;
    if (options.length > 1) {
      const row = line('', 'term-paths');
      for (const option of options) example(row, [...parts, option].join(' '), option);
      bottom();
    }
    return true;
  }
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      log.replaceChildren();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      run(input.value);
    } else if (e.key === 'Tab' && !e.shiftKey && input.value.trim() && !input.value.endsWith(' ')) {
      if (hint()) e.preventDefault();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (index === history.length) draft = input.value;
      index = Math.max(0, Math.min(history.length, index + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = history[index] ?? draft;
    }
  };
  viewport.onclick = (e) => {
    if (!e.target.closest('button,input') && !window.getSelection()?.toString()) input.focus();
  };
  line('Mohamed Charfi  /  Portfolio shell', 'term-who');
  line('Try a command or click one below.', 'term-muted');
  const row = line('', 'term-paths term-first');
  for (const cmd of ['help', 'whoami', 'ls projects', 'dev']) example(row, cmd);
}
