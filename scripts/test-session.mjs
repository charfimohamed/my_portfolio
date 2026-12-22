import assert from 'node:assert/strict';
import { youtubeFixture } from './test-youtube.mjs';

// An ordinary first visit, a return to the desk, a deliberate
// re-lock and finally a reset. The YouTube fixture never contacts the service.
export async function session(page, url) {
  const requests = await youtubeFixture(page);
  const click = (selector) => page.locator(selector).click();
  const dock = (app) => click(`#mac-dock [data-app="${app}"]`);
  const path = (hash) => page.waitForURL((address) => address.hash === hash);
  const loaded = () => page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  const unlock = async () => {
    await page.locator('#guest-code').fill('1984');
    await page.locator('#mac.mc-live:not(.mc-locked)').waitFor();
  };
  const command = async (name) => {
    await click('[data-menu=Mac]');
    await click('.mc-menu [data-action=' + name + ']');
  };
  const snapshots = () => page.evaluate(() => JSON.stringify(localStorage));
  await page.goto(url + '#intro');
  await loaded();
  await unlock();
  await dock('settings');
  await click('[data-wallpaper=coast] img');
  await page.locator('.pref-row input[type=range]').fill('75');
  await click('[data-window=settings] [data-action=close]');
  const icon = page.locator('[data-launch=education]');
  const initial = await icon.boundingBox();
  await page.mouse.move(initial.x + 30, initial.y + 30);
  await page.mouse.down();
  await page.mouse.move(initial.x - 100, initial.y + 30, { steps: 4 });
  await page.mouse.up();
  await dock('contact');
  await page.locator('[data-window=contact] textarea').fill('private draft');
  await click('[data-window=contact] [data-action=min]');
  await dock('about');
  await click('[data-menu=Window]');
  await click('.mc-menu [data-action=left]');
  await dock('projects');
  await page.locator('.sf-address input').fill('private query');
  await page.locator('.sf-address input').fill('');
  await click('.sf-card[data-project=bot] .sf-cover');
  await page.waitForFunction(() => window.testPlayer?.state === 1);
  await page.evaluate(() => {
    window.testPlayer.seekTo(17);
    window.testPlayer.pauseVideo();
  });
  assert.doesNotMatch(await snapshots(), /private draft|private query|1984/);
  await page.evaluate(() => sessionStorage.removeItem('charfi.projects.v1'));
  await page.goto('about:blank');
  await page.goto(url);
  await loaded();
  await page.getByRole('button', { name: 'Return to my Mac', exact: true }).and(page.locator('#listen')).click();
  await path('#projects/bot');
  await page.locator('#mac.mc-live[data-wallpaper=coast]').waitFor();
  assert(Math.abs((await icon.boundingBox()).x - initial.x + 130) <= 1);
  await page.locator('[data-window=about][data-tile=left]').waitFor();
  await page.locator('[data-window=contact][data-minimized=true]').waitFor({ state: 'attached' });
  assert.equal(await page.locator('[data-window=contact] textarea').inputValue(), '');
  assert.equal(await page.locator('#caption').isVisible(), false);
  assert.equal(await page.locator('.sf-player iframe').count(), 0);
  assert.equal(requests.length, 1, 'Resuming the desktop must never autoplay a video');
  await click('[data-play=bot]');
  await page.waitForFunction(() => window.testPlayer?.state === 1);
  assert.equal(requests.at(-1).searchParams.get('start'), '17');
  await command('lock');
  await page.locator('#guest-code').waitFor();
  await path('#intro');
  assert.equal(await page.locator('.sf-player iframe').count(), 0);
  await page.reload();
  await loaded();
  await unlock();
  await path('#projects/bot');
  await page.goto(url + '#projects/aura');
  await path('#projects/aura');
  assert.equal(await page.locator('.sf-detail h2').innerText(), 'Aura Home');
  await dock('settings');
  assert.equal(await page.locator('.pref-row input[type=range]').inputValue(), '75');
  await click('.pref-reset');
  await click('.pref-cancel');
  await click('.pref-reset');
  await click('.pref-erase');
  await page.locator('#mac.mc-locked[data-wallpaper=ember]').waitFor();
  await path('');
  await loaded();
  assert.doesNotMatch(await snapshots(), /charfi[.-](windows|solved|playback|projects|desktop|positions)/);
}
