// This is a public portfolio. Persist only presentation choices, public IDs and
// the solved flag. The portfolio still works in a storage-restricted browser.
const keys = {
  desktop: 'charfi-desktop-v1',
  projects: 'charfi.projects.v1',
  playback: 'charfi.playback.v1',
  solved: 'charfi.solved.v1',
  windows: 'charfi.windows.v1',
  positions: 'charfi.positions.v1',
};
let resetting = false;

export function recall(key) {
  try {
    return JSON.parse(localStorage.getItem(keys[key]));
  } catch {
    return null;
  }
}

export function store(key, value) {
  if (resetting) return;
  try {
    localStorage.setItem(keys[key], JSON.stringify(value));
  } catch {}
}

export function resetVisit() {
  // Prevent pagehide handlers from recreating the data during navigation.
  resetting = true;
  for (const name of Object.values(keys)) {
    try {
      localStorage.removeItem(name);
    } catch {}
  }
  try {
    sessionStorage.removeItem(keys.projects);
  } catch {}
  history.replaceState({}, '', location.pathname + location.search);
  location.reload();
}
