import assert from 'node:assert/strict';

export async function extras(page, url) {
  const find = (selector) => page.locator(selector);
  const route = (hash) => page.waitForURL((target) => target.hash === hash);
  const exit = () => find('#exhibit').waitFor({ state: 'hidden' });

  await page.goto(url + '#terminal');
  await find('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  const prompt = find('.term-prompt input');
  await prompt.fill('cat aura');
  await prompt.press('Enter');
  await find('.term-log').getByText('Aura Home', { exact: true }).waitFor();
  await prompt.press('ArrowUp');
  assert.equal(await prompt.inputValue(), 'cat aura');
  await prompt.fill('open inv');
  await prompt.press('Tab');
  assert.equal((await prompt.inputValue()).trim(), 'open investor-platform');
  await prompt.press('Enter');
  await route('#projects/investor-platform');
  const projects = find('[data-window=projects]');
  const title = projects.locator('.sf-detail h2');
  assert.equal(await title.innerText(), 'Investor platform');
  assert.equal(await projects.locator('.sf-detail .sf-links a, .sf-detail .sf-play').count(), 0);

  await projects.locator('[data-sf=home]').click();
  await projects.locator('[data-project=aura] strong').click();
  await route('#projects/aura');
  assert.equal(await title.innerText(), 'Aura Home');
  assert.equal(await projects.locator('.sf-detail .sf-links a').innerText(), 'YouTube');
  assert.equal(await projects.locator('.sf-detail [data-play=aura]').isVisible(), true);

  await find('.mc-bar [data-action=developer]').click();
  await route('#developer');
  await find('[data-shade=materials]').click();
  await find('[data-shade=materials][aria-pressed=true]').waitFor();
  await find('#explode').fill('35');
  await find('[data-part=keyboard]').click();
  await find('[data-part=keyboard][aria-pressed=true]').waitFor();
  assert.equal(await find('#explode').inputValue(), '35');
  await find('.ex-return').click();
  await exit();
  await route('#projects/aura');
}

// Exercise the desktop as one system. An app switch should preserve a draft,
// the current Finder location and the project behind the other windows.
export async function macInteractions(page, url) {
  const at = (selector) => page.locator(selector);
  const click = (selector) => at(selector).click();
  const keys = page.keyboard;
  const route = (hash) => page.waitForURL((target) => target.hash === hash);
  await page.goto(url + '#intro');
  await at('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    });
  });
  await click('.ml-help');
  await click('#guest-hint');
  await click('#take-code');
  assert.equal(await page.evaluate(() => window.copied), '1984');
  await at('#mac:not(.mc-locked) #mac-dock').waitFor();
  const icon = at('[data-launch=projects]');
  const box = await icon.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 160, y, { steps: 10 });
  await page.mouse.up();
  assert(Math.abs((await icon.boundingBox()).x - box.x + 160) < 2);
  await click('[data-menu=View]');
  await click('.mc-menu [data-action=clean]');
  assert(Math.abs((await icon.boundingBox()).x - box.x) < 2);
  await click('[data-menu=Control]');
  await at('[data-level=volume]').fill('40');
  await at('#speaker[aria-pressed=true]').waitFor();
  await at('[data-level=volume]').fill('0');
  await at('#speaker[aria-pressed=false]').waitFor();
  await at('[data-level=display]').fill('65');
  assert(await at('.ms-dimmer').evaluate((node) => Number(node.style.opacity) > 0));
  await at('[data-level=display]').fill('100');
  await click('[data-status=light]');
  await at('body.dusk').waitFor();
  await click('[data-menu=Calendar]');
  const month = await at('.ms-month b').textContent();
  await click('[aria-label="Next month"]');
  assert.notEqual(await at('.ms-month b').textContent(), month);
  await keys.press('Escape');
  await click('[data-app=finder]');
  await click('[data-location=documents]');
  assert.equal(await at('.mc-item').count(), 16);
  await click('[data-visit=back]');
  assert.equal(await at('.mc-item').count(), 3);
  await click('[data-visit=forward]');
  await click('.fn-find');
  await at('.fn-query input').fill('Aura Home');
  await click('[data-room="projects/aura"]');
  await keys.press('Space');
  await at('.mc-preview .fn-details').waitFor();
  await click('.mc-preview [data-action=open]');
  await route('#projects/aura');
  await click('[data-app=contact]');
  await at('[data-window=contact] textarea').fill('Unsent');
  await click('[data-menu=Window]');
  await click('.mc-menu [data-action=overview]');
  assert.equal(await at('.ms-overview button').count(), 3);
  await click('.ms-overview button:has-text("Finder")');
  await route('#finder');
  assert.equal(await at('.fn-query input').inputValue(), 'Aura Home');
  await keys.down('Control');
  await keys.press('Backquote');
  await at('.ms-overview:not([hidden])').waitFor();
  await keys.up('Control');
  await route('#contact');
  assert.equal(await at('[data-window=contact] textarea').inputValue(), 'Unsent');
  await at('[data-app=projects]').click({ button: 'right' });
  await click('.mc-menu [data-action=quit-projects]');
  await at('[data-app=projects]:not([data-running])').waitFor();
  await click('[data-menu=Control]');
  await click('[data-status=light]');
  await keys.press('Escape');
  await at('[data-window=contact] [data-action=zoom]').hover();
  await click('.mx-tiling [data-place=top-right]');
  await at('[data-window=contact][data-tile=top-right]').waitFor();
  await keys.press('Alt+Shift+ArrowDown');
  await at('[data-window=contact]:not([data-tile])').waitFor();
  await click('.mc-bar [data-action=search]');
  await at('.mc-search input').fill('ArgueMate');
  await at('.ms-inspector strong').filter({ hasText: 'ArgueMate' }).waitFor();
  await keys.press('Enter');
  await route('#projects/debate');
}
