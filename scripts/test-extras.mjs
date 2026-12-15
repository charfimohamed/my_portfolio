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
  await prompt.fill('open fil');
  await prompt.press('Tab');
  assert.equal((await prompt.inputValue()).trim(), 'open films');
  await prompt.press('Enter');
  await route('#projects/films');
  const projects = find('[data-window=projects]');
  await projects.locator('[data-file=films][aria-pressed=true]').waitFor();

  async function demo(shelf, id, interact) {
    await projects.locator(`[data-shelf="${shelf}"]`).click();
    await projects.locator(`[data-file="${id}"]`).click();
    const path = '#projects/' + id;
    await projects.locator('.sc-demo').click();
    await route(path + '/demo');
    await interact();
    await projects.locator('.dm-back').click();
    await route(path);
  }

  await demo('Data', 'journey-planner', async () => {
    const score = find('.rail-score b');
    const chance = await score.textContent();
    await find('#rail-gap').fill('24');
    assert.notEqual(await score.textContent(), chance);
  });
  await demo('Data', 'road-mapping', async () => {
    const edges = find('.mc-demo .dm-switch').getByText('Edges', { exact: true });
    await edges.click();
    assert.equal(await edges.getAttribute('aria-pressed'), 'true');
  });
  await demo('MAYA', 'investor-platform', async () => {
    await find('.mc-demo [data-period="3"]').click();
    await find('.mc-demo [data-period="3"][aria-pressed=true]').waitFor();
  });
  await demo('Personal', 'aura', async () => {
    const light = find('.au-switches button').first();
    const previous = await light.getAttribute('aria-pressed');
    await light.click();
    assert.notEqual(await light.getAttribute('aria-pressed'), previous);
  });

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
