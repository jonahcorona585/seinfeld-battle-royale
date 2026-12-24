import { test, expect } from '@playwright/test';

test.setTimeout(120000);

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
  await page.waitForFunction(() => window.__NY_SHOWDOWN__?.getState().ready && window.__NY_SHOWDOWN__?.getState().playerLoaded, null, { timeout: 90000 });
}

test('new runtime opens the city with an authored 3D character', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await enterCity(page, 'Kramer');
  const state = await page.evaluate(() => window.__NY_SHOWDOWN__.getState());
  expect(state.ready).toBeTruthy();
  expect(state.playerLoaded).toBeTruthy();
  expect(state.character).toBe('Kramer');
  expect(state.assets.length).toBeGreaterThanOrEqual(4);
  expect(state.npcCount).toBe(3);
  await page.screenshot({ path: 'test-results/city-scene.png' });
  expect(await page.locator('#title-screen').evaluate(el => getComputedStyle(el).visibility)).toBe('hidden');
  expect(await page.locator('#hud').isVisible()).toBeTruthy();
  expect(errors).toEqual([]);
});

test('third-person movement advances the character and camera', async ({ page }) => {
  await enterCity(page);
  const before = await page.evaluate(() => ({
    player: window.__NY_SHOWDOWN__.getPlayerPosition(),
    camera: window.__NY_SHOWDOWN__.getCameraPosition()
  }));
  await page.keyboard.down('w');
  await page.waitForTimeout(1100);
  await page.keyboard.up('w');
  const after = await page.evaluate(() => ({
    player: window.__NY_SHOWDOWN__.getPlayerPosition(),
    camera: window.__NY_SHOWDOWN__.getCameraPosition()
  }));
  const distance = Math.abs(after.player[0] - before.player[0]) + Math.abs(after.player[2] - before.player[2]);
  const cameraDistance = Math.abs(after.camera[0] - before.camera[0]) + Math.abs(after.camera[2] - before.camera[2]);
  expect(distance).toBeGreaterThan(0.5);
  expect(cameraDistance).toBeGreaterThan(0.2);
});

test('a nearby taxi can be entered, driven, and exited', async ({ page }) => {
  await enterCity(page);
  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle)).toBeTruthy();
  const before = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  await page.keyboard.down('w');
  await page.waitForTimeout(900);
  await page.keyboard.up('w');
  const after = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  expect(Math.abs(after[0] - before[0]) + Math.abs(after[2] - before[2])).toBeGreaterThan(0.4);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle)).toBeFalsy();
});

test('mobile controls are available on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#touch-pad')).toBeVisible();
  await expect(page.locator('#character-select')).toBeVisible();
});
