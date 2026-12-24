import { test, expect } from '@playwright/test';

test.setTimeout(180000);

async function waitForRuntime(page) {
  await page.waitForFunction(() => Boolean(window.__NY_LOAD_ERROR__) || Boolean(window.__NY_SHOWDOWN__), null, { timeout: 30000 });
  const error = await page.evaluate(() => window.__NY_LOAD_ERROR__ || null);
  if (error) throw new Error(error);
}

async function enterCity(page, character = 'Jerry') {
  await page.goto('/');
  await waitForRuntime(page);
  await page.waitForFunction(() => window.__NY_SHOWDOWN__?.getState().ready || Boolean(window.__NY_LOAD_ERROR__), null, { timeout: 90000 });
  const worldError = await page.evaluate(() => window.__NY_LOAD_ERROR__ || null);
  if (worldError) throw new Error(worldError);
  await expect(page.locator('#title-screen')).toBeVisible();
  await page.locator('#character-select').selectOption(character);
  await page.locator('#enter-world').click();
  await page.waitForFunction(() => !document.querySelector('#hud')?.classList.contains('hidden') || Boolean(window.__NY_LOAD_ERROR__), null, { timeout: 90000 });
  const startError = await page.evaluate(() => window.__NY_LOAD_ERROR__ || null);
  if (startError) throw new Error(startError);
  await expect(page.locator('#hud')).toBeVisible();
  await page.waitForFunction(() => window.__NY_SHOWDOWN__?.getState().playerLoaded, null, { timeout: 90000 });
}

test('authored city, rigged cast, third-person movement, and taxi all work', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterCity(page, 'Kramer');

  const state = await page.evaluate(() => window.__NY_SHOWDOWN__.getState());
  expect(state.ready).toBeTruthy();
  expect(state.playerLoaded).toBeTruthy();
  expect(state.character).toBe('Kramer');
  expect(state.assets.length).toBeGreaterThanOrEqual(5);
  expect(state.assets).toContain('brownstone');
  expect(state.npcCount).toBe(3);
  await page.screenshot({ path: 'test-results/city-scene.png' });
  expect(await page.locator('#title-screen').evaluate(el => getComputedStyle(el).visibility)).toBe('hidden');

  const before = await page.evaluate(() => ({
    player: window.__NY_SHOWDOWN__.getPlayerPosition(),
    camera: window.__NY_SHOWDOWN__.getCameraPosition()
  }));
  await page.locator('#renderCanvas').focus();
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.__NY_SHOWDOWN__.getState().keys.includes('KeyW'), null, { timeout: 3000 });
  await page.waitForTimeout(550);
  const during = await page.evaluate(() => ({ player: window.__NY_SHOWDOWN__.getPlayerPosition(), state: window.__NY_SHOWDOWN__.getState() }));
  expect(during.state.keys).toContain('KeyW');
  await page.waitForTimeout(550);
  await page.keyboard.up('w');
  const after = await page.evaluate(() => ({
    player: window.__NY_SHOWDOWN__.getPlayerPosition(),
    camera: window.__NY_SHOWDOWN__.getCameraPosition()
  }));
  const distance = Math.abs(after.player[0] - before.player[0]) + Math.abs(after.player[2] - before.player[2]);
  const cameraDistance = Math.abs(after.camera[0] - before.camera[0]) + Math.abs(after.camera[2] - before.camera[2]);
  const movementDebug = await page.evaluate(() => window.__NY_SHOWDOWN__.getState());
  expect(movementDebug.started).toBeTruthy();
  expect(movementDebug.frameCount).toBeGreaterThan(0);
  expect(during.state.lastMovement?.moving, JSON.stringify({ before, during, after, movementDebug })).toBeTruthy();
  expect(distance, JSON.stringify({ before, during, after, movementDebug })).toBeGreaterThan(0.5);
  expect(cameraDistance).toBeGreaterThan(0.2);

  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle)).toBeTruthy();
  const taxiBefore = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  await page.locator('#renderCanvas').focus();
  await page.keyboard.down('w');
  await page.waitForTimeout(550);
  const taxiDuring = await page.evaluate(() => window.__NY_SHOWDOWN__.getState());
  expect(taxiDuring.keys).toContain('KeyW');
  await page.waitForTimeout(350);
  await page.keyboard.up('w');
  const taxiAfter = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  expect(Math.abs(taxiAfter[0] - taxiBefore[0]) + Math.abs(taxiAfter[2] - taxiBefore[2]), JSON.stringify(taxiDuring.lastTaxiMovement)).toBeGreaterThan(0.4);
  await page.locator('#renderCanvas').focus();
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle), { timeout: 8000 }).toBeFalsy();
  expect(errors).toEqual([]);
});

test('mobile controls are available on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#touch-pad')).toBeVisible();
  await expect(page.locator('#character-select')).toBeVisible();
});
