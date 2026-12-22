import { iphone, touchPhone } from './test-iphone.mjs';
import { session } from './test-session.mjs';
import { youtubeFixture } from './test-youtube.mjs';
import { viewer } from './test-viewer.mjs';
import { fullscreen } from './test-fullscreen.mjs';
import { sound } from './test-sound.mjs';
import { appearance } from './test-appearance.mjs';
import { films } from '../public/rooms/studio/films.js';
// Run against the finished static build, with an isolated Chrome profile.
import { extras, macInteractions } from './test-extras.mjs';
import { deskBudget } from '../public/rooms/studio/desk-budget.js';
import { welcome } from '../public/rooms/studio/welcome.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url);
const maya = ['investor-platform', 'data-room', 'reporting', 'crm', 'website'];
const epfl = ['cipher', 'arcade', 'tchu', 'robot', 'road-mapping', 'journey-planner', 'debate'];
const videos = ['aura', 'bot', 'fingerprint', ...epfl.slice().reverse()];
const shortlist = [...videos, ...maya];
const repos = [...epfl.filter((id) => id !== 'debate'), 'fingerprint'];
const auraDemos = { aura: '-hBR72Wn830', bot: 'PKd_hJWxLY0' };
const filters = {
  Videos: videos,
  GitHub: shortlist.filter((id) => repos.includes(id)),
  Personal: ['aura', 'bot'],
  Internship: ['fingerprint'],
  MAYA: maya,
  EPFL: epfl,
  All: shortlist,
};
assert.deepEqual(Object.keys(films).sort(), videos.slice().sort());
const app = (page, name) => page.locator(`[data-window="${name}"]`);
const route = (page, hash) => page.waitForURL((url) => url.hash === hash);

function checkDeskBudget() {
  const budget = deskBudget();
  let time = 0;
  const frames = (count, delta) => {
    for (let i = 0; i < count; i++) budget.sample((time += delta));
  };
  frames(10, 16);
  frames(1, 80);
  frames(20, 16);
  assert.equal(budget.scale, 1, 'One slow frame should not lower quality');
  for (let i = 0; i < 10; i++) {
    budget.pause();
    frames(4, 85);
  }
  assert.equal(budget.scale, 1, 'Idle gaps should not lower quality');
  frames(20, 33);
  assert.equal(budget.level, 1, 'Sustained misses should lower quality');
  frames(10, 70);
  assert.equal(budget.level, 3, 'Very slow frames should trigger the lightest settings');
  frames(250, 16);
  assert.equal(budget.level, 2, 'Restore detail gradually after recovery');
  frames(500, 16);
  assert.equal(budget.scale, 1);
  budget.pause();
  frames(24, 33);
  assert.equal(budget.level, 1);
  for (let i = 0; i < 3; i++) {
    frames(100, 16);
    frames(1, 33);
    budget.pause(true);
    time += 5000;
  }
  assert.equal(budget.level, 0, 'Recovery should carry over between short visits to the desk');
}

async function checkProjects(page) {
  const projects = app(page, 'projects');
  const detail = projects.locator('.sf-detail');
  const home = projects.locator('[data-sf=home]');
  const cards = projects.locator('.sf-library button[data-project]:visible');
  await home.click();
  await route(page, '#projects');
  await cards.first().waitFor();
  // Take a snapshot of the IDs. Each navigation replaces the library.
  const ids = await cards.evaluateAll((items) => items.map((card) => card.dataset.project));
  assert.deepEqual(ids, shortlist, 'Expected the approved projects in shelf order');
  const destinations = new Set();
  for (const id of ids) {
    const card = projects.locator(`.sf-library button[data-project="${id}"]`);
    const title = await card.getAttribute('aria-label');
    assert(title?.trim(), `Missing project title for ${id}`);
    await card.scrollIntoViewIfNeeded();
    await card.locator('img').evaluate((image) => image.decode());
    await card.locator('strong').click();
    await route(page, '#projects/' + id);
    assert.equal(await detail.locator('h2').textContent(), title, id);
    assert((await detail.locator('p').first().textContent()).trim(), `Missing description for ${id}`);
    assert.equal(await projects.locator('iframe, video').count(), 0, `Demo loaded without a click for ${id}`);
    const links = await detail.locator('.sf-links a').all();
    const expected = [];
    if (repos.includes(id)) expected.push('GitHub');
    if (videos.includes(id)) expected.push('YouTube');
    const labels = await detail.locator('.sf-links a').allTextContents();
    assert.deepEqual(
      labels.map((label) => label.trim()),
      expected,
      id,
    );
    for (const link of links) {
      const target = new URL(await link.getAttribute('href'));
      assert.equal(target.protocol, 'https:', id);
      assert.equal(await link.getAttribute('target'), '_blank');
      assert((await link.getAttribute('rel')).includes('noopener'));
      assert(!destinations.has(target.href), id + ' duplicate destination');
      destinations.add(target.href);
      const label = (await link.textContent()).trim();
      if (target.hostname === 'github.com') {
        assert.equal(label, 'GitHub');
        assert(target.pathname.startsWith('/charfimohamed/'), id);
      } else if (target.hostname === 'www.youtube.com') {
        assert.equal(label, 'YouTube');
        assert(target.searchParams.has('v'), id);
      } else assert.fail('Unexpected project link for ' + id);
    }
    assert.equal(await detail.locator('.sf-play:visible').count(), Number(videos.includes(id)), id);
    if (maya.includes(id)) {
      assert.equal(await detail.locator('.sf-article a, .sf-article button, canvas').count(), 0, id);
    }
    if (films[id]) {
      await detail.locator('.sf-play').click();
      const player = projects.locator('.sf-player iframe');
      await player.contentFrame().getByText('Demo loaded').waitFor();
      const embed = new URL(await player.getAttribute('src'));
      const external = new URL(await detail.locator('.sf-links a[href*="youtube.com"]').getAttribute('href'));
      assert.equal(embed.origin, 'https://www.youtube-nocookie.com');
      assert.equal(embed.pathname, '/embed/' + external.searchParams.get('v'));
      assert.equal(embed.searchParams.get('origin'), new URL(page.url()).origin);
      assert.equal(embed.searchParams.get('cc_load_policy'), '0');
      assert.equal(embed.searchParams.get('enablejsapi'), '1');
      assert.equal(embed.searchParams.get('playsinline'), '1');
      assert.equal(embed.searchParams.get('autoplay'), '1');
      assert.equal(await projects.locator('video').count(), 0);
      await projects.locator('[data-sf=done]').click();
      await player.waitFor({ state: 'detached' });
    }
    await home.click();
    await route(page, '#projects');
  }
  console.log(
    `Checked ${ids.length} project routes, descriptions, covers and ${destinations.size} external links`,
  );
}

async function projectBrowser(page, url) {
  const requests = await youtubeFixture(page);
  const projects = app(page, 'projects');
  const tool = (action) => projects.locator(`[data-sf="${action}"]`);
  const frame = projects.locator('iframe');
  const stopped = () => frame.waitFor({ state: 'detached' });
  async function play() {
    const before = requests.length;
    await projects.locator('.sf-detail .sf-play').click();
    await frame.waitFor();
    await frame.contentFrame().getByText('Demo loaded').waitFor();
    assert.equal(requests.length, before + 1);
    return requests.at(-1);
  }

  await page.goto(url + '#projects/aura');
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await projects.locator('.sf-detail h2').waitFor();
  assert.deepEqual(requests, [], 'Opening a project should not contact the player');
  const link = projects.locator('.sf-links a[href^="https://www.youtube.com/"]');
  const video = await play();
  assert.equal(video.origin, 'https://www.youtube-nocookie.com');
  assert.equal(video.pathname, '/embed/' + auraDemos.aura);
  assert.equal(video.searchParams.has('start'), false);
  await tool('done').click();
  await stopped();
  await route(page, '#projects/aura');

  await play();
  await tool('new').click();
  await route(page, '#projects');
  await stopped();
  const tabs = projects.locator('.sf-tab');
  assert.equal(await tabs.count(), 2);
  await projects.locator('[data-project=bot] strong').click();
  await route(page, '#projects/bot');
  assert.equal((await play()).pathname, '/embed/' + auraDemos.bot);
  await tabs.first().click();
  await route(page, '#projects/aura');
  await stopped();
  await tabs.last().click();
  await route(page, '#projects/bot');
  await stopped();
  await tool('back').click();
  await route(page, '#projects');
  await tool('forward').click();
  await route(page, '#projects/bot');
  await stopped();

  await play();
  await projects.locator('[data-action=min]').click();
  await stopped();
  await projects.waitFor({ state: 'hidden' });
  await page.locator('[data-app=projects]').click();
  await route(page, '#projects/bot');
  await projects.locator('.sf-detail h2').waitFor();
  await stopped();
  await play();
  await projects.locator('[data-action=close]').click();
  await stopped();
  assert.equal(requests.length, 5, 'Restoring a tab or window must not restart playback');

  await page.locator('[data-app=projects]').click();
  await tool('home').click();
  const cards = projects.locator('.sf-library [data-project]');
  for (const [name, expected] of Object.entries(filters)) {
    await projects.locator(`[data-filter="${name}"]`).click();
    await route(
      page,
      ['MAYA', 'EPFL'].includes(name) ? '#projects/category/' + name.toLowerCase() : '#projects',
    );
    assert.deepEqual(
      await cards.evaluateAll((items) => items.map((el) => el.dataset.project)),
      expected,
      name,
    );
    assert.equal(await projects.locator('.sf-section h3 span').innerText(), String(expected.length));
  }
  await projects.locator('[data-project=robot]').click({ button: 'right' });
  await page.locator('.mc-menu [data-action=sf-separate]').click();
  await route(page, '#projects/robot');
  await tool('tabs').click();
  const overview = projects.locator('.sf-overview');
  await overview.waitFor();
  const before = await overview.locator('.sf-tab').count();
  assert(before >= 2);
  await overview.locator('[data-close]').last().click();
  assert.equal(await overview.locator('.sf-tab').count(), before - 1);
  await overview.locator('.sf-tab').last().click();
  await route(page, '#projects');
  assert(
    await projects.locator('.sf-content').evaluate((el) => el.scrollTop > 0),
    'Preserve scroll across tabs',
  );
  await tool('home').click();
  await projects.locator('.sf-card[data-project=aura] .sf-cover').click();
  await frame.contentFrame().getByText('Demo loaded').waitFor();
  assert.equal(requests.at(-1).pathname, '/embed/' + auraDemos.aura);
  await tool('back').click();
  await stopped();
  await route(page, '#projects');

  // A mounted 3D canvas must leave the play button clickable.
  for (const [id, videoId] of Object.entries(auraDemos)) {
    await tool('home').click();
    await projects.locator(`[data-project="${id}"] strong`).click();
    await route(page, '#projects/' + id);
    await projects.locator('.sf-art canvas').waitFor();
    assert.equal(await link.getAttribute('href'), 'https://www.youtube.com/watch?v=' + videoId);
    const embed = await play();
    assert.equal(embed.origin, 'https://www.youtube-nocookie.com');
    assert.equal(embed.pathname, '/embed/' + videoId);
    await tool('done').click();
    await stopped();
  }
}

async function desktop(page, url) {
  await youtubeFixture(page);
  const dock = (key) => page.locator(`[data-app="${key}"]`).click();
  const scene = (key) => app(page, key).locator('canvas:not(.sc-still)').waitFor();
  await page.goto(url);
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await page.locator('body.webgl').waitFor();
  await page.locator('#mac.mc-locked[data-wallpaper=ember] .ml-clock').waitFor();
  assert.equal(await page.locator('.mc-launch [data-launch]:visible').count(), 0);
  assert.equal(await page.locator('#mac-dock').isVisible(), false);
  const book = page.locator('#desk-book');
  await book.focus();
  assert.equal(await page.locator('#take-code').isVisible(), false);
  await book.press('Enter');
  await page.locator('#journal.jn-live[open]').waitFor();
  // The book itself is drawn in the desk canvas. Wait for the projected
  // action to settle before measuring the slower idle frame rate.
  const deskSize = () => page.locator('#stage > canvas').evaluate((c) => [c.width, c.height]);
  const beforeReading = await deskSize();
  await page.locator('#journal.jn-ready #take-code:enabled').waitFor();
  assert.equal(await page.locator('.jn-book').isVisible(), false);
  assert.equal(await page.locator('#journal').evaluate((el) => getComputedStyle(el).backdropFilter), 'none');
  const code = await page.locator('#take-code').boundingBox();
  assert(code.x > 600 && code.x + code.width <= 1300 && code.height > 400);
  await page.waitForTimeout(680);
  await page.keyboard.press('Escape');
  await page.locator('#journal').waitFor({ state: 'hidden' });
  assert.deepEqual(await deskSize(), beforeReading, 'Reading the notebook reduced desk resolution');
  await page.locator('#light').click();
  await page.locator('body.dusk #light[aria-pressed=true]').waitFor();
  await page.locator('#light').click();
  await page.locator('body:not(.dusk) #light[aria-pressed=false]').waitFor();
  await page.keyboard.press('t');
  assert.equal(page.url(), url);
  const sizes = await page.locator('#mac').evaluateHandle((screen) => {
    let count = 0;
    const observer = new ResizeObserver(() => count++);
    observer.observe(screen);
    return () => {
      observer.disconnect();
      return count;
    };
  });
  await page.locator('#silent').click();
  await page.locator('#listen.jn-seeking').waitFor();
  assert.equal(page.url(), url);
  await page.locator('#listen').click();
  await page.locator('#desk-book.jn-call').waitFor();
  await page.locator('#screen-start').press('Enter');
  await page.locator('#mac.mc-live').waitFor();
  const changes = await sizes.evaluate((stop) => stop());
  await sizes.dispose();
  assert(changes > 0 && changes <= 2, `Desktop laid out ${changes} times during zoom`);
  const guest = page.locator('#guest-code');
  await guest.fill('1875');
  await page.locator('#guest-hint').waitFor();
  assert.equal(await guest.inputValue(), '');
  assert.equal(await page.locator('#mac-dock').isVisible(), false);
  assert.equal(await page.locator('#caption').isVisible(), false);
  await guest.pressSequentially('1984');
  await page.locator('#mac:not(.mc-locked) #mac-dock').waitFor();
  assert.equal(await page.locator('.mc-launch [data-launch]:visible').count(), 4);
  assert.equal(await page.locator('[data-window]:visible').count(), 0);
  for (const key of ['education', 'experience', 'projects']) {
    const dockIcon = await page.locator(`[data-app="${key}"] img`).getAttribute('src');
    const launcher = page.locator(`[data-launch="${key}"] img`);
    await launcher.evaluate((image) => image.decode());
    assert.equal(await launcher.getAttribute('src'), dockIcon, key + ' desktop icon');
    assert.equal(
      await page.locator(`[data-room="${key}"] img`).getAttribute('src'),
      dockIcon,
      key + ' Finder icon',
    );
  }
  await page.locator('#caption').waitFor();
  assert.match(await page.locator('#caption').innerText(), /You’re in/);
  await page.locator('#speaker').click();
  await page.locator('#caption').waitFor({ state: 'hidden' });
  await page.locator('#speaker').click();

  await page.locator('[data-launch=education]').dblclick();
  await scene('education');
  await page.keyboard.press('ArrowRight');
  await route(page, '#education/2');
  const school = app(page, 'education');
  assert.deepEqual(await school.locator('.sc-choices span').allTextContents(), [
    'Master’s',
    'Exchange',
    'Bachelor’s',
  ]);
  await school.locator('.sc-flying').waitFor();
  await school.locator('.sc-flying').waitFor({ state: 'hidden', timeout: 14000 });
  assert.equal(await school.locator('h2').innerText(), 'Exchange in Denmark');
  assert.equal(await school.locator('.sc-links a').count(), 0);
  await school.locator('[data-file="3"]').click();
  await school.locator('.sc-flying').waitFor();
  await page.keyboard.press('Escape');
  await school.locator('.sc-flying').waitFor({ state: 'hidden' });
  assert.equal(await school.locator('h2').innerText(), 'Communication Systems');
  assert.equal(await school.locator('.sc-links a').getAttribute('href'), '#projects/category/epfl');
  await school.locator('[data-action=close]').click();
  await dock('finder');
  const finder = app(page, 'finder');
  await finder.locator('[data-action=list]').click();
  assert.deepEqual(await finder.locator('.mc-kind:visible').allTextContents(), Array(3).fill('Application'));
  await finder.locator('[data-room=experience]').click();
  await page.keyboard.press('Space');
  assert.equal(
    await page.locator('.mc-preview-title img').getAttribute('src'),
    await page.locator('[data-app=experience] img').getAttribute('src'),
  );
  await page.locator('.mc-preview [data-action=open]').click();
  await scene('experience');
  const work = app(page, 'experience');
  const box = await work.locator('.sc-world').boundingBox();
  await page.mouse.click(box.x + box.width * 0.72, box.y + box.height * 0.45);
  await work.locator('.sc-flip[aria-pressed=true]').waitFor();
  assert.match(await work.locator('p').innerText(), /EPFL master’s thesis/);
  await work.locator('.sc-flip').click();
  await work.locator('.sc-flip[aria-pressed=false]').waitFor();
  await work.locator('a[href^="#projects/"]').first().click();
  await route(page, '#projects/category/maya');
  const active = app(page, 'projects');
  await active.locator('[data-filter=MAYA][aria-pressed=true]').waitFor();
  assert.equal(await active.locator('.sf-library [data-project]').count(), maya.length);
  await active.locator('[data-project=investor-platform]').click();
  await route(page, '#projects/investor-platform');
  const heading = active.locator('.sf-detail h2');
  await heading.waitFor();
  const project = page.url();
  await active.locator('[data-action=min]').click();
  await scene('experience');
  await dock('projects');
  await heading.waitFor();
  assert.equal(page.url(), project, 'Restoring the window must preserve the selected project');
  await page.keyboard.press('ArrowRight');
  assert.notEqual(page.url(), project, 'After a Dock launch the arrow keys should navigate the app');
  await checkProjects(page);
  const search = active.locator('.mx-title input[type=search]');
  await search.fill('ArgueMate');
  const match = active.locator('.sf-library [data-project]:visible');
  await match.nth(1).waitFor({ state: 'hidden' });
  assert.equal(await match.getAttribute('data-project'), 'debate');
  await search.press('Enter');
  await route(page, '#projects/debate');
  await active.locator('.sf-library').waitFor({ state: 'hidden' });
  assert.equal(await heading.innerText(), 'ArgueMate');
  await page.locator('[data-menu=Window]').click();
  await page.locator('.mc-menu [data-action=left]').click();
  await page.locator('[data-window=projects][data-tile=left]').waitFor();
  const title = active.locator('.mx-title');
  await title.dblclick({ position: { x: (await title.boundingBox()).width / 2, y: 3 } });
  await page.locator('[data-window=projects]:not([data-tile])').waitFor();

  await active.locator('[data-sf=home]').click();
  await active.locator('[data-project=aura] strong').click();
  await route(page, '#projects/aura');

  // Only inspect the composed URL. Never open the external mail client.
  await dock('contact');
  const mail = app(page, 'contact');
  await mail.locator('input').fill('Café & tea');
  await mail.locator('textarea').fill('Hello / #1');
  const draft = new URL(await mail.locator('a.mc-compose-open').getAttribute('href'));
  assert.equal(draft.protocol, 'mailto:');
  assert.equal(draft.searchParams.get('subject'), 'Café & tea');
  assert.equal(draft.searchParams.get('body'), 'Hello / #1');
  await mail.locator('[data-action=min]').click();
  await mail.waitFor({ state: 'hidden' });
  await dock('contact');
  assert.equal(await mail.locator('textarea').inputValue(), 'Hello / #1');

  await dock('about');
  await app(page, 'about').locator('.mc-note-links button').first().click();
  const preview = app(page, 'resume');
  await preview.locator('.pv-next').click();
  await preview.locator('.pv-count b').filter({ hasText: /^2$/ }).waitFor();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    preview.locator('[download]').click(),
  ]);
  assert.deepEqual(await readFile(await download.path()), await readFile(new URL('dist/resume.pdf', root)));
  await page.locator('.mc-bar [data-action=search]').click();
  await page.locator('.mc-search input').fill('ArgueMate');
  await page.keyboard.press('Enter');
  await route(page, '#projects/debate');
  await page.goBack();
  await route(page, '#resume');
  await page.goForward();
  await route(page, '#projects/debate');
  await heading.waitFor();
  await dock('settings');
  const wallpaper = app(page, 'settings').locator('[data-wallpaper][aria-pressed=false]').first();
  const choice = await wallpaper.getAttribute('data-wallpaper');
  await wallpaper.click();
  await page.reload();
  await page.locator('#loader').waitFor({ state: 'hidden' });
  assert.equal(
    await page.locator('[data-wallpaper][aria-pressed=true]').getAttribute('data-wallpaper'),
    choice,
  );
}

async function notebookPhone(page, url) {
  await page.goto(url);
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await page.locator('#silent').tap();
  await page.locator('#listen').tap();
  await page.locator('#listen.jn-revealed').tap();
  await page.locator('#journal.jn-live.jn-ready').waitFor();
  const code = await page.locator('#take-code').boundingBox();
  assert(code.x >= 170 && code.x + code.width <= 393 && code.height > 200);
  await page.locator('.jn-close').tap();
  await page.locator('#journal').waitFor({ state: 'hidden' });
  assert.equal(page.url(), url);
  await page.locator('#mac.mc-locked').waitFor();
  await page.locator('#desk-phone').tap();
  await page.locator('#iphone.ip-ready .ip-alert').tap();
  await page.locator('.ip-asking .ip-book').tap();
  await page.locator('#journal.jn-live.jn-ready #take-code').tap();
  await page.locator('#iphone.ip-ready .ip-chat').waitFor();
  await route(page, '#iphone/messages');
  await page.locator('.ip-return').tap();
  await page.locator('#iphone').waitFor({state:'hidden'});
  await page.reload();
  await page.locator('#loader').waitFor({state:'hidden'});
  await page.locator('#listen').filter({hasText:'Return to my iPhone'}).tap();
  await page.locator('#iphone.ip-ready .ip-spring').waitFor();
  assert.equal(await page.locator('.ip-asking').count(),0);
}

async function mobile(page, url) {
  await page.addInitScript(() => {
    // Simulate a visitor who has blocked clipboard access.
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copyAttempt = text;
          throw new Error('Clipboard unavailable');
        },
      },
    });
    window.played = [];
    window.speechStarts = {};
    window.Audio = new Proxy(window.Audio, {
      construct(target, args) {
        const clip = new target(...args);
        clip.addEventListener('playing', () => {
          const name = clip.src.split('/').pop();
          window.speechStarts[name] ??= clip.currentTime;
          window.played.push(name);
        });
        return clip;
      },
    });
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args);
    };
  });
  await page.goto(url);
  await page.locator('#listen').tap();
  await page.locator('#listen.jn-seeking').waitFor();
  await page.waitForFunction(() => window.played.includes('mobile-guide.mp3'));
  assert.equal(await page.evaluate(() => window.played.includes('welcome.mp3')), false);
  assert.match(await page.locator('#listen').innerText(), /Skip intro/i);
  assert.equal(await page.locator('#desk-book.jn-call').count(), 0);
  assert(await page.evaluate(() => window.speechStarts['mobile-guide.mp3'] < 0.5));
  await page.locator('#listen').tap();
  assert.match(await page.locator('#listen').innerText(), /Find the code to unlock my iPhone/i);
  assert.equal(page.url(), url);
  await page.locator('#desk-book').tap();
  assert.equal(await page.locator('#journal .jn-label').innerText(), 'iPhone unlock code');
  await page.locator('#take-code').tap();
  await page.locator('#iphone.ip-ready .ip-spring').waitFor();
  assert.equal(await page.evaluate(() => window.copyAttempt), '1984');
  await page.waitForFunction(() => window.played.includes('welcome.mp3'));
  const greetingStart = await page.evaluate(() => window.speechStarts['welcome.mp3']);
  assert(Math.abs(greetingStart - welcome.handoff) < 0.15, 'Expected only the closing line after unlock');
  assert.equal(await page.locator('#iphone [data-ip^="mac/"]').count(),0);
  await page.locator('.ip-return').tap();
  await page.locator('#iphone').waitFor({state:'hidden'});
  assert.doesNotMatch(await page.locator('.desk-links').innerText(), /Mac/);
  await page.locator('#screen-start').tap();
  await page.locator('#mac.mc-live:not(.mc-locked)').waitFor();
  assert.equal(await page.evaluate(()=>window.played.filter(name=>name==='welcome.mp3').length),1);
  await page.locator('#speaker[aria-pressed=true]').waitFor();
  assert.equal(await page.locator('body.webgl').count(), 0);
  await page.locator('[data-launch=experience]').tap();
  await app(page, 'experience').locator('[data-file="4"]').tap();
  await route(page, '#experience/4');
  await app(page, 'experience').locator('[data-action=close]').tap();
  await page.locator('.mc-bar [data-action=developer]').tap();
  await page.locator('.dev-fallback button').tap();
  await route(page, '#terminal');
  await app(page, 'terminal').locator('.term-prompt input').waitFor();
  await app(page, 'terminal').locator('[data-action=close]').tap();
  await page.locator('[data-app=projects]').tap();
  await route(page, '#projects');
  const projects = app(page, 'projects');
  const cards = projects.locator('.sf-library button[data-project]:visible');
  await cards.first().waitFor();
  assert.equal(await cards.count(), shortlist.length);
  const fits = await cards.evaluateAll((items) =>
    items.every((item) => {
      const rect = item.getBoundingClientRect();
      return rect.left >= -1 && rect.right <= innerWidth + 1;
    }),
  );
  assert(fits, 'Project cards must fit within the phone screen');
  await projects.locator('[data-project=investor-platform]').tap();
  await route(page, '#projects/investor-platform');
  await projects.locator('[data-sf=home]').tap();
  await route(page, '#projects');
  await projects.locator('[data-project=aura] strong').tap();
  await route(page, '#projects/aura');
  assert.equal(await projects.locator('.sf-detail h2').innerText(), 'Aura Home');
  await projects.locator('[data-action=close]').tap();
  await page.locator('[data-launch=education]').tap();
  await app(page, 'education').locator('h2').waitFor();
  await page.locator('[data-app=experience]').tap();
  await app(page, 'experience').locator('h2').waitFor();
  await app(page, 'experience').locator('[data-file="3"]').tap();
  const experience = app(page, 'experience');
  await experience.locator('.sc-print[aria-label="Philip Morris International"]').waitFor();
  await experience.locator('.sc-flip').tap();
  await experience.locator('.sc-print[data-side="back"]').waitFor();
  assert.match(await experience.locator('.sc-copy p').innerText(), /SQL/);
  await page.goto(url + '#rooms/projects');
  await route(page, '#projects');
  await projects.locator('.sf-library').waitFor();
}

async function landscape(page, url) {
  await youtubeFixture(page);
  await page.goto(url + '#projects/movies/demo');
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await route(page, '#projects');
  const projects = app(page, 'projects');
  await projects.locator('.sf-library').waitFor();
  await page.goto(url + '#projects/bot/demo');
  await route(page, '#projects/bot');
  const detail = projects.locator('.sf-detail');
  await detail.locator('.sf-links a').last().waitFor();
  for (const [width, height] of [
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => innerWidth === w, width);
    assert.equal(await detail.locator('.sf-links a:visible').count(), 1);
    assert.equal(await detail.locator('.sf-play').isVisible(), true);
    await projects.locator('[data-sf=home]').tap();
    await projects.locator('[data-project=fingerprint] .sf-cover').tap();
    await route(page, '#projects/fingerprint');
    if (films.fingerprint) {
      const player = projects.locator('.sf-player iframe');
      await player.contentFrame().getByText('Demo loaded').waitFor();
      await detail.evaluate((el) => Promise.allSettled(el.getAnimations().map((a) => a.finished)));
      const box = await player.boundingBox();
      const view = await projects.locator('.sf-content').boundingBox();
      assert(box.width > 240 && Math.round(box.height) >= 200);
      assert(box.y >= view.y - 1 && box.y + box.height <= Math.min(view.y + view.height, height) + 1);
      await projects.locator('[data-sf=done]').tap();
    }
    await projects.locator('[data-sf=home]').tap();
    await projects.locator('[data-project=bot] strong').tap();
    await route(page, '#projects/bot');
  }
  await page.goto(url + '#projects/aura/lamp');
  await route(page, '#projects/aura');
  assert.equal(await detail.locator('h2').innerText(), 'Aura Home');
  assert.equal(await detail.locator('.sf-links a').innerText(), 'YouTube');
  assert.equal(await detail.locator('[data-play=aura]').isVisible(), true);
  assert.equal(await projects.locator('iframe, video').count(), 0);
}

async function run(browser, url, test, options) {
  const page = await browser.newPage({ timezoneId: 'Europe/Zurich', ...options });
  page.setDefaultTimeout(8000);
  if (test !== appearance) await page.clock.setFixedTime(new Date('2026-06-20T12:00:00Z'));
  // Production Three.js omits diagnostic logs. Surface GLSL failures here
  // so a blank WebGL layer cannot pass the interactive desktop checks.
  await page.addInitScript(() => {
    const gl = window.WebGL2RenderingContext?.prototype;
    if (!gl) return;
    const compile = gl.compileShader;
    gl.compileShader = function (shader) {
      compile.call(this, shader);
      if (!this.getShaderParameter(shader, this.COMPILE_STATUS)) console.error(this.getShaderInfoLog(shader));
    };
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  try {
    await test(page, url);
    assert.deepEqual(errors, [], `Chrome reported errors on ${test.name}`);
    console.log(`Passed ${test.name}`);
  } catch (error) {
    console.error(`${test.name} failed at ${page.url()}`, ...errors);
    throw error;
  } finally {
    await page.close();
  }
}

checkDeskBudget();
await access(new URL('dist/index.html', root));
const server = spawn(process.execPath, ['server.mjs', '--dist', '--port', '0'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'inherit'],
});
const stopped = once(server, 'exit');
let browser;
try {
  const output = createInterface({ input: server.stdout });
  const ready = once(output, 'line', { signal: AbortSignal.timeout(5000) });
  const [line] = await Promise.race([ready, stopped]);
  const url = String(line).match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
  assert(url, `Failed to start the preview server: ${line}`);
  browser = await chromium.launch({
    channel: 'chrome',
    args: process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : [],
  });
  const desk = { viewport: { width: 1300, height: 820 }, reducedMotion: 'reduce' };
  await run(browser, url, appearance, { ...desk, timezoneId: 'America/New_York' });
  await run(browser, url, sound, desk);
  await run(browser, url, fullscreen, { ...desk, viewport: { width: 1360, height: 820 } });
  await run(browser, url, viewer, desk);
  await run(browser, url, session, desk);
  await run(browser, url, iphone, { viewport: { width: 1380, height: 840 } });
  await run(browser, url, touchPhone, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  await run(browser, url, desktop, { viewport: { width: 1300, height: 820 } });
  await run(browser, url, projectBrowser, { viewport: { width: 1300, height: 820 } });
  await run(browser, url, extras, { viewport: { width: 1300, height: 820 } });
  await run(browser, url, macInteractions, { viewport: { width: 1360, height: 820 } });
  await run(browser, url, notebookPhone, {
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });
  await run(browser, url, landscape, {
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await run(browser, url, mobile, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
} finally {
  server.kill();
  await Promise.all([stopped, browser?.close()]);
}
