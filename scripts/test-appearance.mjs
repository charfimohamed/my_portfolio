import assert from 'node:assert/strict';

// Exercise local time in a different time zone from the simulated Mac's clock.
export async function appearance(page, url) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args);
    };
  });
  const light = page.locator('#light');
  async function open(time, dusk) {
    await page.clock.setFixedTime(new Date('2026-01-15T' + time + ':00-05:00'));
    await page.goto(url);
    await page.locator('#loader').waitFor({ state: 'hidden' });
    assert.equal(await light.getAttribute('aria-pressed'), String(dusk));
    assert.equal(await page.locator('body.dusk').count(), Number(dusk));
  }
  async function still(name) {
    const src = await page.locator('#stage').evaluate((node) => getComputedStyle(node).backgroundImage);
    assert(src.endsWith('/workstation' + name + '.jpg")'), src);
  }
  await open('06:59', true);
  await still('-dusk');
  await open('07:00', false);
  await still('');
  await open('18:59', false);
  await open('19:00', true);
  for (const [width, height, suffix] of [
    [1300, 1030, '-compact'],
    [930, 1040, '-tablet'],
    [390, 844, '-phone'],
  ]) {
    await page.setViewportSize({ width, height });
    await still(suffix + '-dusk');
  }
  await light.click();
  await still('-phone');
  await page.goto(url + '#projects');
  await page.locator('[data-menu=Control]').click();
  const toggle = page.locator('[data-status=light]');
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  await page.goBack();
  await light.waitFor();
  await still('-phone-dusk');
  await light.click();
  await page.reload();
  await page.locator('#loader').waitFor({ state: 'hidden' });
  await still('-phone-dusk');
}
