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

  await projects.locator('[data-file=aura]').click();
  await route('#projects/aura');
  assert.equal(await projects.locator('.sc-links a').count(), 0);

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
