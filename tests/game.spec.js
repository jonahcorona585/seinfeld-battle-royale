import { test, expect } from '@playwright/test';

async function loadGame(page) {
  await page.locator('#play-button').click();
  await expect(page.locator('#play-button')).toHaveText(/START SESSION|RETRY LOADING/);
  const label = await page.locator('#play-button').textContent();
  if (label.includes('RETRY')) throw new Error(await page.evaluate(() => window.__NY_LOAD_ERROR__ || '3D runtime failed without an error detail'));
  await page.locator('#play-button').click();
}

test('title screen loads and enters the 3D city', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#loading-screen')).toBeHidden();
  await expect(page.locator('#title-screen')).toBeVisible();
  await expect(page.locator('#play-button')).toBeVisible();
  await page.locator('#character-select').selectOption('Kramer');
  await loadGame(page);
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#title-screen')).toBeHidden();
  await page.waitForTimeout(1200);
  const result = await page.evaluate(() => ({
    width: document.querySelector('#renderCanvas').width,
    height: document.querySelector('#renderCanvas').height,
    sceneReady: Boolean(window.__NY_SHOWDOWN__?.scene?.activeCamera),
    minimapReady: Boolean(document.querySelector('#minimap').getContext('2d'))
  }));
  expect(result.width).toBeGreaterThan(0);
  expect(result.height).toBeGreaterThan(0);
  expect(result.sceneReady).toBeTruthy();
  expect(await page.evaluate(() => window.__NY_SHOWDOWN__.getState().character)).toBe('Kramer');
  expect(result.minimapReady).toBeTruthy();
  await page.keyboard.press('i');
  await expect(page.locator('#inventory-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#inventory-menu')).toBeHidden();
  await page.evaluate(() => window.__NY_SHOWDOWN__.setPlayerPosition(-40, -27.5));
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().interior)).toBe("MONK'S CAFE");
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().interior)).toBe(null);
  expect(pageErrors).toEqual([]);
});

test('keyboard movement updates the player in the browser runtime', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#loading-screen')).toBeHidden();
  await loadGame(page);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__NY_SHOWDOWN__.getState().paused)).toBeFalsy();
  const before = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  await page.keyboard.down('w');
  await page.waitForTimeout(1000);
  await page.keyboard.up('w');
  const after = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  expect(Math.abs(after[0] - before[0]) + Math.abs(after[2] - before[2])).toBeGreaterThan(0.15);
});
