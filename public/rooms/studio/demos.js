// Local illustrations of the interaction behind each project. No network or connected devices.
const families = {
  maya: ['investor-platform', 'data-room', 'website', 'crm', 'reporting'],
  personal: ['bot', 'editor', 'films', 'portfolio'],
  research: ['debate', 'course', 'search', 'fingerprint', 'cipher'],
  play: ['movies', 'football', 'mlops', 'robot', 'music', 'tchu', 'arcade', 'ships'],
  aura: ['aura'],
  'journey-planner': ['journey-planner'],
  'road-mapping': ['road-mapping'],
};
const loaders = {
  maya: () => import('./demo-maya.js'),
  personal: () => import('./demo-personal.js'),
  research: () => import('./demo-research.js'),
  play: () => import('./demo-play.js'),
  aura: () => import('./demo-aura.js'),
  'journey-planner': () => import('./demo-rail.js'),
  'road-mapping': () => import('./demo-vision.js'),
};
const familyFor = new Map(Object.entries(families).flatMap(([group, ids]) => ids.map((id) => [id, group])));
const launch = {
  aura: 'Open apartment',
  'journey-planner': 'Plan a trip',
  'road-mapping': 'Trace roads',
  debate: 'Try debate',
  course: 'Quiz yourself',
  search: 'Compare search',
  fingerprint: 'See prototype',
  cipher: 'Encode text',
  editor: 'Try the editor',
  films: 'Edit a cut',
};
export function demoLabel(id) {
  return familyFor.has(id) ? launch[id] || 'Try demo' : '';
}

export function projectDemos({ host, title, navigate, voice, state, reduced }) {
  const panel = document.createElement('div');
  panel.className = 'mc-demo';
  panel.hidden = true;
  host.append(panel);
  const back = document.createElement('button');
  back.className = 'dm-back';
  back.setAttribute('aria-label', 'Back to project');
  back.title = 'Back to project';
  back.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14.5 5l-7 7 7 7"/></svg><span>Back</span>';
  back.hidden = true;
  title.append(back);
  let session;
  const heading = title.querySelector('b');
  const original = heading.textContent;
  async function show(item) {
    const id = item?.id;
    if (id === session?.id) return;
    if (session) session.abort();
    session = null;
    panel.replaceChildren();
    panel.scrollTop = 0;
    back.hidden = panel.hidden = !item;
    heading.textContent = item?.title || original;
    title.parentElement.classList.toggle('dm-open', !!item);
    if (!item) return;
    const controller = new AbortController();
    session = controller;
    session.id = id;
    const signal = controller.signal;
    const family = familyFor.get(id);
    panel.dataset.family = family;
    back.onclick = () => {
      navigate('projects/' + id);
      host.querySelector('.sc-demo')?.focus({ preventScroll: true });
    };
    if (!reduced.matches)
      panel.animate(
        [
          { opacity: 0, scale: '.98' },
          { opacity: 1, scale: '1' },
        ],
        { duration: 250, easing: 'ease-out' },
      );
    panel.textContent = 'Loading…';
    try {
      const module = await loaders[family]();
      if (signal.aborted) return;
      panel.replaceChildren();
      panel.scrollTop = 0;
      module.mount({ panel, signal, id, item, state, reduced, voice, cue: () => voice.cue('next'), navigate });
    } catch (error) {
      if (signal.aborted) return;
      console.warn('Could not open demo', error);
      panel.textContent = 'The preview is unavailable. Select Back to return to the project.';
    }
  }
  return { show, back };
}
