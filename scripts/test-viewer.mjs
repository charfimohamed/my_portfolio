import { youtubeFixture } from './test-youtube.mjs';
import assert from 'node:assert/strict';

export async function viewer(page, url) {
  const app = page.locator('[data-window=projects]');
  const click = (selector) => app.locator(selector).click();
  const video = app.locator('.sf-player iframe');
  await youtubeFixture(page);
  const playing = async (id) => {
    await page.waitForURL(url + '#projects/' + id);
    await video.contentFrame().getByText('Demo loaded').waitFor();
    await page.waitForFunction(() => window.testPlayer?.state === 1);
    assert.equal(await app.locator('video,iframe').count(), 1);
  };
  const ids = () => app.locator('.sf-card').evaluateAll((buttons) => buttons.map((b) => b.dataset.project));

  await page.goto(url + '#projects');
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await app.locator('[data-project=fingerprint]').hover();
  await click('[data-save=fingerprint]');
  await click('[data-filter=Saved]');
  assert.deepEqual(await ids(), ['fingerprint']);
  await click('[data-sf=list]');
  await click('[data-project=fingerprint] .sf-cover');
  await playing('fingerprint');
  assert.equal(await page.evaluate(() => window.testPlayer.cc), false);
  await page.evaluate(() => {
    // Once a visitor enables subtitles they must stay on after a pause.
    window.testPlayer.cc = true;
    document.activeElement.blur();
  });
  await page.keyboard.press('k');
  assert.equal(await page.evaluate(() => window.testPlayer.state), 2);
  await page.keyboard.press('m');
  assert(await page.evaluate(() => window.testPlayer.isMuted()));
  await page.keyboard.press('5');
  assert.equal(await page.evaluate(() => window.testPlayer.time), 41);
  await page.keyboard.press('k');
  await playing('fingerprint');
  assert.equal(await page.evaluate(() => window.testPlayer.cc), true);
  await click('[data-action=zoom]');
  await page.keyboard.press('t');
  await app.locator('.sf-theater').waitFor();
  await page.keyboard.press('f');
  await page.waitForFunction(() => document.fullscreenElement?.tagName === 'IFRAME');
  await page.evaluate(() => document.exitFullscreen());
  await page.keyboard.press('Escape');
  await app.locator('.sf-theater').waitFor({ state: 'detached' });
  await page.locator('[data-window=projects].mx-full').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-window=projects]:not(.mx-full)').waitFor();
  await playing('fingerprint');

  await click('.sf-suggestion[data-project=debate]');
  await playing('debate');
  await click('[data-sf=home]');
  await video.waitFor({ state: 'detached' });
  await click('[data-filter=History]');
  assert.deepEqual(await ids(), ['debate', 'fingerprint']);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('charfi.projects.v1')));
  assert.deepEqual(stored, { saved: ['fingerprint'], list: true }, 'Keep watch history separate from layout preferences');
  await page.reload();
  await page.locator('#loader').waitFor({ state: 'hidden' });
  await click('[data-filter=Saved]');
  await app.locator('.sf-list [data-project=fingerprint] .sf-resume').waitFor();
  await click('[data-project=fingerprint] .sf-cover');
  await playing('fingerprint');
  assert.equal(new URL(await video.getAttribute('src')).searchParams.get('start'), '41');
  await click('[data-sf=back]');
  await video.waitFor({ state: 'detached' });
  await click('[data-save=fingerprint]');
  assert.deepEqual(await ids(), []);
}
