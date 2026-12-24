import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Keep browser tests deterministic: keyboard input should not depend on a real pointer-lock grant.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = function () {};
    document.exitPointerLock = function () {};
  });
});

async function waitForRuntime(page) {
  await page.waitForFunction(() => Boolean(window.__NY_LOAD_ERROR__) || Boolean(window.__NY_SHOWDOWN__), null, { timeout: 30000 });
  const error = await page.evaluate(() => window.__NY_LOAD_ERROR__ || null);
  if (error) throw new Error(error);
}

async function loadGame(page) {
  await waitForRuntime(page);
  await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 10000 });
  if (await page.evaluate(() => Boolean(window.__NY_LOAD_ERROR__))) {
    throw new Error(await page.evaluate(() => window.__NY_LOAD_ERROR__));
  }
  await page.locator('#play-button').click();
  await expect(page.locator('#hud')).toBeVisible();
}

test('title screen loads and enters the 3D city', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 10000 });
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
  const interiors = [
    [-40, -27.5, "MONK'S CAFE"],
    [42, 27.5, "JERRY'S APARTMENT"],
    [-95, 82.5, "BODEGA"],
    [95, -82.5, "PETERMAN'S"]
  ];
  for (const [x, z, name] of interiors) {
    await page.evaluate(([px, pz]) => window.__NY_SHOWDOWN__.setPlayerPosition(px, pz), [x, z]);
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().interior)).toBe(name);
    await page.keyboard.press('e');
    await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().interior)).toBe(null);
  }
  expect(pageErrors).toEqual([]);
});

test('the title screen renders the live city and moving street traffic', async ({ page }) => {
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#title-screen')).toBeVisible();
  const before = await page.evaluate(() => window.__NY_SHOWDOWN__.getVehiclePositions());
  const cameraBefore = await page.evaluate(() => window.__NY_SHOWDOWN__.getCameraPosition());
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => window.__NY_SHOWDOWN__.getVehiclePositions());
  const cameraAfter = await page.evaluate(() => window.__NY_SHOWDOWN__.getCameraPosition());
  expect(before.length).toBeGreaterThan(5);
  expect(after.some((p, i) => Math.abs(p[0] - before[i][0]) > 0.2)).toBeTruthy();
  expect(Math.abs(cameraAfter[0]-cameraBefore[0])+Math.abs(cameraAfter[2]-cameraBefore[2])).toBeGreaterThan(0.02);
});

test('weapons, building pieces, and taxis are usable', async ({ page }) => {
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 10000 });
  await loadGame(page);

  const ammoBefore = await page.evaluate(() => window.__NY_SHOWDOWN__.getState().ammo);
  await page.evaluate(() => window.__NY_SHOWDOWN__.fireWeapon());
  expect(await page.evaluate(() => window.__NY_SHOWDOWN__.getState().ammo)).toBe(ammoBefore - 1);

  const materialsBefore = await page.evaluate(() => window.__NY_SHOWDOWN__.getState().materials);
  await page.keyboard.press('q');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().buildMode)).toBeTruthy();
  await page.waitForTimeout(180);
  await page.evaluate(() => window.__NY_SHOWDOWN__.placeBuild());
  expect(await page.evaluate(() => window.__NY_SHOWDOWN__.getState().buildPieces)).toBe(1);
  expect(await page.evaluate(() => window.__NY_SHOWDOWN__.getState().materials)).toBe(materialsBefore - 10);
  await page.keyboard.press('q');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().buildMode)).toBeFalsy();

  const taxi = await page.evaluate(() => window.__NY_SHOWDOWN__.getVehiclePositions()[5]);
  await page.evaluate(([x, , z]) => window.__NY_SHOWDOWN__.setPlayerPosition(x, z), taxi);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle)).toBeTruthy();
  const beforeDrive = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  await page.keyboard.down('w');
  await page.waitForTimeout(650);
  await page.keyboard.up('w');
  const afterDrive = await page.evaluate(() => window.__NY_SHOWDOWN__.getPlayerPosition());
  expect(Math.abs(afterDrive[0] - beforeDrive[0]) + Math.abs(afterDrive[2] - beforeDrive[2])).toBeGreaterThan(0.2);
  await page.keyboard.press('e');
  await expect.poll(() => page.evaluate(() => window.__NY_SHOWDOWN__.getState().vehicle)).toBeFalsy();
});

test('keyboard movement updates the player in the browser runtime', async ({ page }) => {
  await page.goto('/');
  await waitForRuntime(page);
  await expect(page.locator('#loading-screen')).toBeHidden({ timeout: 10000 });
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
