import assert from 'node:assert/strict';

export async function sound(page, url) {
  // Use the real media and Web Audio clocks. Count play requests, not just
  // "playing" events, so an unwanted restart cannot race the assertion.
  await page.addInitScript(() => {
    window.speech = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (this instanceof HTMLAudioElement) {
        window.speech.push({ file: this.src.split('/').pop(), at: this.currentTime });
        this.playbackRate = 4;
        window.narration = this;
      }
      return play.apply(this, args);
    };
    window.cues = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.ambience = this.context;
      else window.cues++;
      return start.apply(this, args);
    };
  });
  const click = (selector) => page.locator(selector).click();
  const speech = () => page.evaluate(() => window.speech);
  const reenter = async () => {
    await page.keyboard.press('Escape');
    await page.locator('#home').waitFor();
    await click('#screen-start');
    await page.locator('#mac.mc-live:not(.mc-locked)').waitFor();
  };
  await page.goto(url);
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await click('#screen-start');
  await page.waitForFunction(() => window.narration?.currentTime > 0);
  await click('#listen');
  await click('#screen-start');
  await click('.ml-back');
  await click('#screen-start');
  await page.locator('#guest-code').fill('1984');
  await page.waitForFunction(() => window.narration?.paused && window.narration.currentTime > 17.9);
  const heard = await speech();
  assert.deepEqual(
    heard.map(({ file }) => file),
    ['find-code.mp3', 'welcome.mp3'],
  );
  await reenter();
  assert.deepEqual(await speech(), heard, 'Returning to the Mac restarted the welcome');
  await page.locator('#speaker[aria-pressed=true]').waitFor();
  await click('#speaker');
  await reenter();
  assert.deepEqual(await speech(), heard, 'Returning muted restarted the welcome');
  await page.locator('#speaker[aria-pressed=false]').waitFor();
  await click('#speaker');
  await click('[data-menu=Help]');
  await click('.mc-menu [data-action=replay]');
  assert.deepEqual((await speech()).slice(heard.length), [{ file: 'welcome.mp3', at: 0 }]);

  // A silent cross-origin frame keeps the portfolio's own audio observable
  // without depending on YouTube's network, autoplay policy or API timing.
  await page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: '' }),
  );
  await page.route('https://www.youtube-nocookie.com/embed/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<main>Demo loaded</main>' }),
  );
  await page.goto(url + '#projects/aura');
  const ambient = (state) => page.waitForFunction((s) => window.ambience?.state === s, state);
  const player = page.locator('.sf-player iframe');
  const watch = async (id, viaSuggestion = false) => {
    await click(viaSuggestion ? `.sf-suggestion[data-project="${id}"]` : `.sf-detail [data-play="${id}"]`);
    await page.waitForURL((target) => target.hash === '#projects/' + id);
    await player.contentFrame().getByText('Demo loaded').waitFor({ state: 'attached' });
    await ambient('suspended');
  };
  await page.locator('#speaker[aria-pressed=true]').waitFor();
  await ambient('running');
  await watch('aura');
  // Replacing one player with another must never bring the desk back in between.
  await page.evaluate(() => {
    window.restarts = 0;
    const resume = window.ambience.resume.bind(window.ambience);
    window.ambience.resume = () => {
      window.restarts++;
      return resume();
    };
  });
  const suggestions = await page
    .locator('.sf-suggestion')
    .evaluateAll((cards) => cards.map((card) => card.dataset.project));
  assert.equal(new Set(suggestions).size, 9);
  assert(suggestions.includes('fingerprint'));
  for (const id of suggestions) await watch(id, true);
  await watch('aura', true);
  assert.equal(await page.evaluate(() => window.restarts), 0);
  const cues = await page.evaluate(() => window.cues);
  await click('#speaker');
  await click('#speaker');
  assert.equal(await page.evaluate(() => window.cues), cues, 'UI sounds leaked into the film');
  await ambient('suspended');
  await click('[data-sf=done]');
  await ambient('running');
  await watch('aura');
  await click('#speaker');
  await click('[data-sf=done]');
  await page.locator('#speaker[aria-pressed=false]').waitFor();
  await ambient('suspended');
}
