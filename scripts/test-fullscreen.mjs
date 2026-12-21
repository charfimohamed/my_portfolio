import assert from 'node:assert/strict';

export async function fullscreen(page, url) {
  const app = page.locator('[data-window=contact]');
  const green = app.locator('[data-action=zoom]');
  const draft = app.locator('textarea');
  const bar = page.locator('.mc-bar');
  const dock = page.locator('#mac-dock');
  const { mouse, keyboard } = page;
  const viewport = page.viewportSize();
  const bounds = async () => {
    await app.evaluate((node) => Promise.allSettled(node.getAnimations().map((a) => a.finished)));
    return app.boundingBox();
  };
  const checkFull = async () => {
    assert.deepEqual(await bounds(), { x: 0, y: 0, ...page.viewportSize() });
    assert.equal(await green.getAttribute('aria-label'), 'Exit Full Screen');
  };

  await page.goto(url + '#contact');
  await page.locator('#loader').waitFor({ state: 'hidden', timeout: 18000 });
  await draft.fill('Unsent draft');
  const initial = await bounds();

  // A fullscreen app owns the viewport, but both screen edges remain usable.
  await green.click();
  await checkFull();
  const hiddenBar = await bar.boundingBox();
  assert(hiddenBar.y + hiddenBar.height < 1, 'Menu bar should retract');
  assert((await dock.boundingBox()).y >= viewport.height - 1, 'Dock should retract');
  await mouse.move(viewport.width / 2, 1);
  await page.locator('[data-menu=View]').click();
  await page.locator('.mc-menu [data-action=fullscreen]').click();
  assert.deepEqual(await bounds(), initial);

  await keyboard.press('Control+Shift+f');
  await checkFull();
  await mouse.move(viewport.width / 2, viewport.height - 1);
  await dock.locator('[data-app=finder]').click();
  await app.waitFor({ state: 'hidden' });
  await dock.locator('[data-app=contact]').click();
  await checkFull();
  await mouse.move(300, 150);
  await keyboard.press('Escape');
  assert.deepEqual(await bounds(), initial);
  assert.equal(await green.getAttribute('aria-label'), 'Enter Full Screen');

  // Fullscreen is temporary even when starting from an existing tile.
  await keyboard.press('Alt+Shift+ArrowLeft');
  const tile = await bounds();
  assert(tile.x < initial.x && tile.width <= viewport.width / 2);
  await green.click();
  await checkFull();
  await green.click();
  assert.deepEqual(await bounds(), tile);
  await keyboard.press('Alt+Shift+ArrowDown');
  assert.deepEqual(await bounds(), initial);

  // Preserve a dragged window's position while clamping it on a smaller screen.
  await app.locator('.mx-title').hover();
  await mouse.down();
  await mouse.move(initial.x + initial.width / 2 + 140, initial.y + 130, { steps: 6 });
  await mouse.up();
  const moved = await bounds();
  assert(moved.x > initial.x && moved.y > initial.y);
  await green.click();
  const small = { width: 900, height: 540 };
  await page.setViewportSize(small);
  await checkFull();
  await keyboard.press('Escape');
  const restored = await bounds();
  assert(restored.x >= 0 && restored.x + restored.width <= small.width);
  assert(restored.y >= 0 && restored.y + restored.height <= small.height);
  await page.setViewportSize(viewport);
  assert.deepEqual(await bounds(), moved);
  assert.equal(await draft.inputValue(), 'Unsent draft');
}
