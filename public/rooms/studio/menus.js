import { statusPanels } from './status.js';

const names = {
  finder: 'Finder',
  about: 'Notes',
  contact: 'Mail',
  resume: 'Preview',
  terminal: 'Terminal',
  settings: 'Settings',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
};
const shortcut = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl ';
const status = new Set(['Control', 'Calendar', 'Network']);
export function menuBar(options) {
  const { root, menu, windows, finder, files, dismiss } = options;
  const panel = statusPanels(options);
  const bar = root.querySelector('.mc-bar');
  function commands(key) {
    const front = windows.front(),
      title = names[front] || 'Finder';
    const active = windows.apps[front];
    const browser = front === 'projects';
    const file = files.current() || (front === 'finder' && finder.selected());
    const full = windows.isFull();
    const close = ['Close Window', 'close', full ? '' : 'Esc', !front];
    const min = ['Minimize', 'min', shortcut + 'M', !front];
    const zoom = ['Zoom', 'zoom', '', !front || full];
    const fullscreen = [
      full ? 'Exit Full Screen' : 'Enter Full Screen',
      'fullscreen',
      full ? 'Esc' : shortcut === '⌘' ? '⌃⌘F' : 'Ctrl ⇧ F',
      !front,
    ];
    const all = ['Mission Control', 'overview', '⌃↑', !front];
    const settings = ['System Settings…', 'settings', shortcut + ','];
    const home = ['Show Desktop', 'intro', '', !front];
    const spotlight = ['Spotlight Search…', 'search', '/'];
    const search = front === 'finder' ? ['Find…', 'finder-search', shortcut + 'F'] : spotlight;
    const desktop = [
      ['Clean Up', 'clean'],
      ['Change Wallpaper…', 'settings'],
    ];
    switch (key) {
      case 'Mac':
        return [
          ['About Mohamed', 'about'],
          [],
          settings,
          ['Applications', 'finder'],
          ['Developer Mode', 'developer', 'D'],
          [],
          all,
          home,
          [],
          ['Open iPhone', 'iphone'],
          ['Lock Screen', 'lock'],
          ['Back to Desk', 'home'],
        ];
      case 'Finder':
        return [
          ['About Mohamed', 'about'],
          settings,
          [],
          ...(front
            ? [
                ['Hide ' + title, 'min'],
                ['Quit ' + title, 'close'],
              ]
            : [['Open Finder', 'finder']]),
        ];
      case 'File':
        return [
          ...(browser ? [['New Tab', 'sf-new'], ['Copy Link', 'sf-share'], []] : []),
          ...(file ? [['Open', 'open', '↩'], ['Quick Look', 'preview', 'Space'], []] : []),
          ...(front === 'resume' ? [['Download PDF', 'download']] : [['Open Résumé', 'resume']]),
          ['New Message', 'contact'],
          ['Open Finder', 'finder'],
          [],
          close,
        ];
      case 'Edit':
        return [
          ...(browser ? [['Find Projects…', 'sf-find'], []] : []),
          ...(front ? [] : [['Select All', 'all', shortcut + 'A'], []]),
          ...(front === 'contact'
            ? [
                ['Copy Address', 'copy-address'],
                ['Copy Draft', 'copy-draft', '', active.querySelector('.mc-copy-draft').disabled],
                [],
              ]
            : []),
          search,
          ...(front === 'finder' ? [spotlight] : []),
        ];
      case 'View': {
        if (!front) return [...desktop, [], ['Show Applications', 'finder']];
        if (front === 'finder')
          return [
            ['as Icons', 'grid', shortcut + '1', false, !finder.list()],
            ['as List', 'list', shortcut + '2', false, finder.list()],
            [],
            [active.classList.contains('mc-no-side') ? 'Show Sidebar' : 'Hide Sidebar', 'side'],
            fullscreen,
          ];
        if (front === 'resume')
          return [
            ['Zoom In', 'pv-more', '+'],
            ['Zoom Out', 'pv-less', '−'],
            ['Actual Size', 'pv-scale', '0'],
            [],
            fullscreen,
          ];
        if (browser) {
          const overview = active.querySelector('[data-sf=tabs]').getAttribute('aria-pressed') === 'true';
          return [[overview ? 'Hide Tab Overview' : 'Show All Tabs', 'sf-tabs'], fullscreen, home];
        }
        const look = active.querySelector('.sc-look');
        return [...(look && !look.hidden ? [[look.title, 'look']] : []), fullscreen, home];
      }
      case 'Go':
        return [
          ...(browser
            ? [
                ['Back', 'sf-back', '', active.querySelector('[data-sf=back]').disabled],
                ['Forward', 'sf-forward', '', active.querySelector('[data-sf=forward]').disabled],
                ['All Projects', 'sf-home'],
                [],
              ]
            : []),
          ['Recents', 'location-recents'],
          ['Desktop', 'location-desktop'],
          ['Documents', 'location-documents'],
          ['Applications', 'finder'],
          [],
          ['Education', 'education'],
          ['Experience', 'experience'],
          ['Projects', 'projects'],
          ['Terminal', 'terminal'],
          [],
          ['Contact Mohamed', 'contact'],
        ];
      case 'Window':
        return [
          min,
          zoom,
          fullscreen,
          ...(front && windows.canTile()
            ? [[], ['Move to Left', 'left', '⌥⇧←'], ['Move to Right', 'right', '⌥⇧→'], ['Center', 'center']]
            : []),
          [],
          all,
          home,
          [],
          ...windows.openKeys().map((id) => [names[id], 'switch-' + id, '', false, id === front]),
          ...(!windows.openKeys().includes('finder') ? [['Finder', 'finder']] : []),
        ];
      case 'Help':
        return [
          spotlight,
          ['Replay Welcome', 'replay'],
          [],
          ['About Mohamed', 'about'],
          ['Contact Mohamed', 'contact'],
        ];
      default:
        return [];
    }
  }
  function position(x, y) {
    menu.hidden = false;
    menu.style.left = Math.max(5, Math.min(root.clientWidth - menu.offsetWidth - 5, x)) + 'px';
    menu.style.top =
      Math.max(bar.offsetHeight, Math.min(root.clientHeight - menu.offsetHeight - 7, y)) + 'px';
  }
  function displayMenu(items, x, y) {
    menu.replaceChildren(
      ...items.map(([title, key, hint, disabled, checked]) => {
        if (!title) return document.createElement('hr');
        const button = document.createElement('button');
        button.dataset.action = key;
        button.textContent = title;
        if (checked) button.classList.add('ms-checked');
        button.disabled = !!disabled;
        if (hint) {
          const hintLabel = document.createElement('small');
          hintLabel.textContent = hint;
          button.append(hintLabel);
        }
        return button;
      }),
    );
    position(x, y);
  }
  function openMenu(button) {
    const open = button.hasAttribute('aria-expanded');
    dismiss();
    if (open) return;
    button.setAttribute('aria-expanded', 'true');
    const key = button.dataset.menu;
    if (status.has(key)) {
      panel(key);
      menu.hidden = false;
      position(button.offsetLeft + button.offsetWidth - menu.offsetWidth, bar.offsetHeight + 3);
    } else displayMenu(commands(key), button.offsetLeft, bar.offsetHeight);
  }
  function dockMenu(e) {
    const tile = e.target.closest('[data-app]');
    if (!tile) return;
    e.preventDefault();
    dismiss();
    const id = tile.dataset.app,
      running = windows.openKeys().includes(id),
      visible = windows.visibleKeys().includes(id);
    const icon = (tile.querySelector('.dock-tile') || tile).getBoundingClientRect();
    const opts = [
      [running ? (visible ? 'Show ' + names[id] : 'Restore ' + names[id]) : 'Open', 'switch-' + id],
      ...(visible ? [['Minimize', 'min-' + id]] : []),
      ...(id === 'finder'
        ? [
            ['Applications', 'finder'],
            ['Documents', 'location-documents'],
          ]
        : []),
      ...(['projects', 'education', 'experience', 'resume'].includes(id)
        ? [['Show in Finder', 'reveal-' + id]]
        : []),
      ...(running ? [[], ['Quit ' + names[id], 'quit-' + id]] : []),
    ];
    displayMenu(opts, 0, 0);
    position(icon.left + (icon.width - menu.offsetWidth) / 2, icon.top - menu.offsetHeight - 12);
    menu.querySelector('button')?.focus({ preventScroll: true });
  }
  root.addEventListener('contextmenu', dockMenu);
  // Support both a normal click and one continuous press, drag and release.
  let tracking;
  bar.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-menu]');
    if (!b || e.pointerType !== 'mouse' || e.button !== 0) return;
    tracking = b;
    openMenu(b);
  });
  bar.addEventListener('click', (e) => {
    if (tracking && e.detail && e.target.closest('[data-menu]') === tracking) e.stopPropagation();
  });
  window.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    const command = e.target.closest('.mc-menu button[data-action]:enabled');
    if (command) command.click();
    setTimeout(() => {
      tracking = null;
    }, 0);
  });
  window.addEventListener('pointercancel', () => {
    tracking = null;
  });
  window.addEventListener('blur', () => {
    tracking = null;
    if (!menu.hidden) dismiss();
  });
  window.addEventListener('resize', () => {
    if (!menu.hidden) dismiss();
  });
  bar.onpointerover = (e) => {
    const next = e.target.closest('[data-menu]');
    if (
      e.pointerType === 'mouse' &&
      next &&
      !status.has(next.dataset.menu) &&
      !next.hasAttribute('aria-expanded') &&
      !menu.hidden &&
      !menu.dataset.panel &&
      bar.querySelector('[aria-expanded=true]')
    )
      openMenu(next);
  };
  return { openMenu, displayMenu };
}
