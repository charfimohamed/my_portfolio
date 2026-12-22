import assert from 'node:assert/strict';
import { youtubeFixture } from './test-youtube.mjs';

export async function iphone(page, url) {
  const fixture = await youtubeFixture(page);
  const at = (selector) => page.locator(selector);
  const tap = async (selector) => at(selector).click();
  const launch = (key) => tap(`.ip-apps [data-ip="${key}"]`);
  const back = () => tap('.ip-navbar button[aria-label=Back]');
  const home = () => tap('.ip-indicator');
  const closed = () => at('#iphone').waitFor({ state: 'hidden' });
  const unlocked = () => at('#iphone.ip-ready .ip-spring').waitFor();
  async function typeCode() {
    await at('.ip-asking .ip-pad').waitFor();
    await page.keyboard.type('1984');
  }
  await page.goto(url);
  await at('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await tap('#quick');
  await at('#quick-access[open]').waitFor();
  assert.equal(await at('#quick-access a').count(), 7);
  await page.keyboard.press('Escape');
  const screen = await at('#desk-phone').boundingBox();
  await page.mouse.click(screen.x + screen.width / 2, screen.y + screen.height / 2);
  await at('#iphone.ip-ready .ip-alert').waitFor();
  await tap('.ip-alert');
  await at('.ip-asking .ip-pad').waitFor();
  assert.equal(await at('.ip-chat').count(), 0);
  await page.keyboard.type('0000');
  await at('.ip-question p').filter({ hasText: 'Try again' }).waitFor();
  await at('.ip-filled').first().waitFor({ state: 'hidden' });
  await typeCode();
  await at('.ip-chat').waitFor();
  await launch('projects/bot');
  assert.equal(fixture.length, 0);
  await tap('.ip-navbar [data-save]');
  await tap('.ip-media [data-film]');
  await page.waitForFunction(() => window.testPlayer?.state === 1);
  assert.equal(fixture.length, 1);
  await tap('.ip-side [data-key=down]');
  assert.equal(await page.evaluate(() => window.testPlayer.getVolume()), 94);
  await tap('.ip-side [data-key=mute]');
  assert.equal(await page.evaluate(() => window.testPlayer.isMuted()), true);
  await tap('.ip-side [data-key=up]');
  assert.equal(await page.evaluate(() => window.testPlayer.isMuted()), false);
  await page.evaluate(() => (window.testPlayer.time = 17));
  await home();
  await unlocked();
  assert.equal(await at('#iphone iframe').count(), 0);
  await launch('projects');
  assert.equal(await at('.ip-project').count(), 15);
  await launch('projects/history');
  assert.equal(await at('.ip-project strong').innerText(), 'Aura Bot');
  await launch('projects/saved');
  await launch('projects/bot');
  await back();
  await launch('projects/all');
  await launch('projects/website');
  assert.equal(await at('#iphone [data-film],#iphone .ip-scroll a').count(), 0);
  await home();
  await launch('education');
  assert.equal(await at('.ip-story').count(), 3);
  await back();
  await launch('experience');
  assert.equal(await at('.ip-story').count(), 6);
  await back();
  await launch('notes');
  await launch('notes/2');
  await at('.ip-paper svg').waitFor();
  await home();
  await launch('resume');
  assert.equal(await at('.ip-document').count(), 2);
  await home();
  await launch('photos');
  await launch('photos/0');
  await page.keyboard.press('ArrowRight');
  await at('.ip-photo img[alt="Aura Bot"]').waitFor();
  await home();
  await launch('contact');
  assert.equal(await at('#iphone [download]').count(), 1);
  await home();
  await launch('search');
  await at('.ip-search input').fill('fingerprint');
  await at('.ip-search input').press('Enter');
  await at('.ip-media [aria-label^="Play Fingerprint"]').waitFor();
  await tap('.ip-control');
  await launch('theme');
  await at('body.dusk').waitFor();
  assert.equal(await at('.ip-apps [data-ip=theme]').innerText(), 'Light mode');
  await launch('sound');
  assert.equal(await at('.ip-apps [data-ip=sound]').innerText(), 'Mute');
  await launch('sound');
  assert.equal(await at('.ip-apps [data-ip=sound]').innerText(), 'Sound on');
  await launch('lock');
  await at('.ip-unlock').waitFor();
  await tap('.ip-unlock');
  await typeCode();
  await unlocked();
  await tap('.ip-side [data-key=lock]');
  await at('.ip-unlock').waitFor();
  await tap('.ip-unlock');
  await typeCode();
  await unlocked();
  await page.keyboard.press('Escape');
  await closed();
  await page.waitForURL(url);
  await tap('.desk-links [href="#iphone"]');
  await at('#iphone.ip-ready').waitFor();
  const lock = await at('.ip-unlock').boundingBox();
  const x = lock.x + lock.width / 2;
  await page.mouse.move(x, lock.y + lock.height * 0.53);
  await page.mouse.down();
  await page.mouse.move(x, lock.y + lock.height * 0.2, { steps: 5 });
  await page.mouse.up();
  await unlocked();
  await launch('projects');
  await launch('projects/bot');
  assert.equal(await at('#iphone [data-ip^="mac/"]').count(), 0);
  await tap('.ip-dismiss');
  await closed();
  // Playback still carries over when a visitor independently opens the desktop URL.
  await page.goto(url + '#projects/bot');
  await at('.sf-detail [data-play=bot]').waitFor();
  await tap('.sf-detail [data-play=bot]');
  await page.waitForFunction(() => window.testPlayer?.time === 17);
  assert.equal(fixture.length, 2);
  await tap('.mc-bar [data-menu=Mac]');
  await tap('.mc-menu [data-action=iphone]');
  await at('#iphone.ip-ready').waitFor();
  assert.equal(await at('.sf-detail iframe').count(), 0);
  await page.keyboard.press('Escape');
  await closed();
  await page.waitForURL(url + '#projects/bot');
}

export async function touchPhone(page, url) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args);
    };
  });
  await page.goto(url);
  const at = (selector) => page.locator(selector);
  await at('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await at('#desk-phone').tap();
  await at('#iphone.ip-ready').waitFor();
  await at('.ip-unlock').tap();
  await at('.ip-asking .ip-pad').waitFor();
  await at('[data-digit="2"]').tap();
  await at('.ip-delete').tap();
  assert.equal(await at('.ip-filled').count(), 0);
  await at('.ip-delete').tap();
  await at('.ip-actions [data-ip=photos]').tap();
  await at('.ip-asking .ip-pad').waitFor();
  assert.equal(await at('.ip-photos').count(), 0);
  for (const n of '1984') await at('[data-digit="' + n + '"]').tap();
  await at('.ip-photos').waitFor();
  await at('.ip-indicator').tap();
  await at('.ip-spring').waitFor();
  await at('.ip-spring [data-ip=projects]').tap();
  assert.equal(await at('.ip-project').count(), 15);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height });
    const size = await at('.ip-scroll').evaluate((node) => [node.scrollWidth, node.clientWidth]);
    assert.equal(size[0], size[1]);
    await at('.ip-project').last().scrollIntoViewIfNeeded();
    await at('.ip-project').last().tap();
    await at('.ip-navbar button[aria-label=Back]').tap();
  }
  await at('.ip-return').tap();
  await at('#iphone').waitFor({ state: 'hidden' });
  await at('#quick').tap();
  await at('#quick-access [href="#iphone/resume"]').tap();
  await at('.ip-document').first().waitFor();
  assert.equal(await at('#mac.mc-live').count(), 0);
  await at('.ip-indicator').tap();
  await pages(page);
}

async function pages(page) {
  const at = (sel) => page.locator(sel);
  const tap = (sel) => at(sel).tap();
  const launch = (path) => tap('.ip-apps [data-ip="' + path + '"]');
  const home = () => tap('.ip-indicator');
  const back = () => tap('.ip-navbar [aria-label=Back]');
  const cd = await page.context().newCDPSession(page);
  const touch = (mode, x, y) =>
    cd.send('Input.dispatchTouchEvent', { type: 'touch' + mode, touchPoints: x ? [{ x, y }] : [] });
  async function swipe(x, y, toX, toY, hold = 0) {
    await touch('Start', x, y);
    for (let i = 1; i <= 6; i++) await touch('Move', x + ((toX - x) * i) / 6, y + ((toY - y) * i) / 6);
    if (hold) await page.waitForTimeout(hold);
    await touch('End');
  }
  async function turn(start, end, n) {
    await swipe(start, 411, end, 410);
    await at('.ip-spring[data-page="' + n + '"]').waitFor();
    assert.equal(await at('.ip-apps [data-ip^="mac/"]').count(), 0);
    assert.equal(await at('.ip-tray').isVisible(), true);
    assert.equal(await at('.ip-tray').evaluate((dock) => dock.inert), n === 0 || n === 3);
  }
  await turn(310, 52, 2);
  await launch('calculator');
  for (const key of ['7', '*', '6', '=']) await tap('[data-calc="' + key + '"]');
  assert.equal(await at('.ip-readout > :last-child').innerText(), '42');
  await home();
  await turn(320, 60, 3);
  assert.equal(await at('.ip-collections button').count(), 16);
  await launch('files');
  await at('.ip-files input').fill('aura');
  await launch('projects/aura');
  await back();
  assert.equal(await at('.ip-files input').inputValue(), 'aura');
  await swipe(190, 843, 190, 560, 365);
  await tap('[aria-label="Resume Calculator"]');
  assert.equal(await at('.ip-readout > :last-child').innerText(), '42');
  await home();
  await turn(42, 300, 2);
  await launch('settings');
  const toggle = at('.ip-settings [data-setting=theme]');
  const before = await toggle.getAttribute('aria-checked');
  await toggle.tap();
  assert.notEqual(await toggle.getAttribute('aria-checked'), before);
  await toggle.tap();
  await home();
  await launch('calendar');
  await tap('[data-jump="2022-08"]');
  await at('.ip-month h2').filter({ hasText: 'August' }).waitFor();
  await home();
  await tap('[data-page-index="1"]');
  await launch('maps');
  await tap('.ip-map-picks [data-place="2"]');
  await launch('education/2');
  await at('.ip-story').nth(1).waitFor();
  assert(await at('.ip-scroll').evaluate((el) => el.scrollTop > 0));
  await back();
  assert.equal(await at('.ip-map-picks [data-place="2"]').getAttribute('aria-pressed'), 'true');
  await home();
  await launch('shortcuts');
  await launch('projects/epfl');
  assert.equal(await at('.ip-project').count(), 7);
  await home();
  await turn(33, 330, 0);
  await launch('notes/0');
  await at('.ip-paper').waitFor();
  await home();
  await home();
  await launch('mail');
  await at('.ip-write input').fill('Portfolio & projects');
  assert.match(await at('.ip-mailto').getAttribute('href'), /subject=Portfolio%20%26%20projects/);
  await cd.detach();
}
