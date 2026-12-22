import { build } from 'esbuild';
import { films } from '../public/rooms/studio/films.js';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const base = fileURLToPath(new URL('../', import.meta.url));
const source = join(base, 'public'),
  dist = join(base, 'dist'),
  local = join(base, '.local');
const assets = new Map();
const text = (path) => readFileSync(join(source, path), 'utf8');
const include = (dir, files) => {
  for (const f of files) {
    const name = join(dir, f);
    assets.set(name, readFileSync(join(source, name)));
  }
};

// Keep the static release independent of the development server, experiments,
// APIs, source maps, test fixtures and working files.
include('', ['resume.pdf', 'robots.txt', 'sitemap-index.xml', 'sitemap-0.xml', 'llms.txt', 'llms-full.txt']);
include('rooms/studio', [
  'credits.txt',
  'wood-table.jpg',
  'desk-occlusion.webp',
  'welcome.mp3',
  'find-code.mp3',
  'mobile-guide.mp3',
  'inside.mp3',
  'resume-1.svg',
  'resume-2.svg',
  'workstation.jpg',
  'workstation-phone.jpg',
  'workstation-tablet.jpg',
  'workstation-compact.jpg',
  'workstation-dusk.jpg',
  'workstation-phone-dusk.jpg',
  'workstation-tablet-dusk.jpg',
  'workstation-compact-dusk.jpg',
  'flight.webp',
  'education.jpg',
  'education-2.jpg',
  'education-3.jpg',
  'education-phone.jpg',
  'education-2-phone.jpg',
  'education-3-phone.jpg',
  // Also used by Finder previews and Spotlight.
  'experience.jpg',
  'experience-2.jpg',
  'experience-3.jpg',
  'experience-4.jpg',
  'experience-5.jpg',
  'experience-6.jpg',
]);
include('rooms/studio/posters', ['leman', ...Object.keys(films)].map((id) => id + '.webp'));
include('rooms/studio/album', ['aura', 'bot', 'robot', 'tchu', 'journey-planner', 'debate'].map((id) => id + '.webp'));
include('vendor/three180', ['LICENSE']);
include('fonts', [
  'instrument-serif-LICENSE.txt',
  'instrument-serif-regular-latin.woff2',
  'instrument-serif-italic-latin.woff2',
  'geist-latin-wght-normal.woff2',
  'licenses/geist.txt',
  'jetbrains-mono-latin-wght-normal.woff2',
  'licenses/jetbrainsmono.txt',
]);
include('images/room', ['signature.svg', 'charfi.png']);
include('images/resume', ['mac.jpg']);
include('images/editions', [
  'journey-planner.svg',
  'investor-platform.svg',
  'data-room.svg',
  'road-mapping.svg',
  'website.svg',
  'crm.svg',
  'reporting.svg',
]);
assets.set('static/media/resume.451c4ccd.pdf', assets.get('resume.pdf'));

let html = text('index.html');
if (/noindex/i.test(html) || !html.includes('class="studio finder"'))
  throw new Error('Expected the indexable Mac homepage.');
const styles = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="\/([^"]+)"\s*\/?>/g)];
// The shared stylesheets still contain old fallback URLs. The Mac styles supply
// their own set of rendered stills, so don't ship artwork from other editions.
if (!styles.length) throw new Error('Missing portfolio stylesheets.');
const css = styles
  .map(([, path]) => {
    const sourceText = text(path);
    if (!sourceText.trim()) throw new Error('Empty stylesheet: ' + path);
    return sourceText;
  })
  .join('\n')
  .replace(
    /url\(['"]?\/(?:images\/stills|four\/stills|images\/resume|rooms\/studio\/paper-model)[^)]*\)/g,
    'none',
  );
const compact = await build({
  stdin: { contents: css, loader: 'css' },
  write: false,
  minify: true,
  target: 'es2022',
});
const sheet = compact.outputFiles[0].contents;
for (const [, url] of Buffer.from(sheet)
  .toString()
  .matchAll(/url\(["']?\/([^"')?#]+)/g)) {
  if (!assets.has(url)) throw new Error('Missing stylesheet asset ' + url);
}
const cssPath = 'assets/site-' + createHash('sha256').update(sheet).digest('hex').slice(0, 12) + '.css';
assets.set(cssPath, sheet);
styles.forEach(
  ([tag], i) => (html = html.replace(tag, i === 0 ? '<link rel="stylesheet" href="/' + cssPath + '">' : '')),
);
const entry = 'rooms/studio/boot.js';
const result = await build({
  absWorkingDir: source,
  entryPoints: { portfolio: entry },
  bundle: true,
  minify: true,
  target: 'es2022',
  splitting: true,
  format: 'esm',
  legalComments: 'eof',
  write: false,
  metafile: true,
  entryNames: '[name]-[hash]',
  chunkNames: '[name]-[hash]',
  outdir: join(dist, 'assets'),
  plugins: [
    {
      name: 'site-root',
      setup(builder) {
        builder.onResolve({ filter: /^\// }, ({ path }) => ({ path: join(source, path) }));
      },
    },
  ],
});
for (const file of result.outputFiles) assets.set(relative(dist, file.path), file.contents);
const entryOutput = Object.entries(result.metafile.outputs).find(([, f]) => f.entryPoint === entry)?.[0];
if (!entryOutput) throw new Error('Could not find the Mac entry point');
html = html.replace('/' + entry, '/' + relative(dist, resolve(source, entryOutput)));
assets.set('index.html', html.replace(/\n\s*\n/g, '\n'));

// Preserve old bookmarks on any static host, including links to individual projects.
for (const name of [
  'intro',
  'developer',
  'iphone',
  'terminal',
  'education',
  'experience',
  'projects',
  'about',
  'contact',
  'resume',
  'rooms',
  'desktop',
  'finder',
]) {
  const hash = name === 'rooms' ? '' : '#' + name;
  assets.set(
    name + '/index.html',
    `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Mohamed Charfi</title><link rel="canonical" href="https://mohamedcharfi.com/">
<script>location.replace('/'+location.search+(location.hash||'${hash}'))</script>
<noscript><meta http-equiv="refresh" content="0;url=/${hash}"></noscript>
<a href="/${hash}">Open Mohamed’s portfolio</a></html>`,
  );
}
assets.set(
  '404.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found — Mohamed Charfi</title><style>body{font:18px/1.5 system-ui;padding:12vw;background:#f6f3eb;color:#222}a{color:inherit}h1{font:clamp(40px,7vw,110px)/1 Georgia;margin:0}</style><h1>Page not found</h1><p><a href="/">Open Mohamed’s portfolio</a> &nbsp; <a href="/resume.pdf">Résumé</a></p></html>',
);
for (const [name, contents] of assets) {
  if (!contents.length || name.startsWith('..')) throw new Error('Invalid asset ' + name);
  if (
    /\.(js|html|css|txt)$/.test(name) &&
    /(?:127\.0\.0\.1:|localhost:|\/Users\/|sk_[a-z0-9]{24,})/i.test(Buffer.from(contents).toString())
  )
    throw new Error('Unexpected development reference or token in ' + name);
}
mkdirSync(local, { recursive: true });
const next = mkdtempSync(join(local, 'build-'));
chmodSync(next, 0o755);
for (const [name, contents] of assets) {
  const path = join(next, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}
let previous;
if (existsSync(dist)) {
  if (!lstatSync(dist).isDirectory()) throw new Error('dist must be a directory');
  previous = join(mkdtempSync(join(local, 'previous-portfolio-')), 'dist');
  renameSync(dist, previous);
}
try {
  renameSync(next, dist);
} catch (e) {
  if (previous) renameSync(previous, dist);
  throw e;
}
console.log('Built', assets.size, 'files in dist/ for mohamedcharfi.com');
