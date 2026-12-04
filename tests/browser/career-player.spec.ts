import { expect, test } from '@playwright/test';

for (const { path, width, height } of [
  { path: '/en/career', width: 1280, height: 720 },
  { path: '/career', width: 390, height: 844 },
]) {
  test(`career player keeps its first-paint height at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    let releaseScripts!: () => void;
    const scripts = new Promise<void>((resolve) => {
      releaseScripts = resolve;
    });
    await page.route('**/_next/static/**/*.js*', async (route) => {
      await scripts;
      await route.continue();
    });

    const player = page.locator('[data-career-player]');
    const playback = player.locator('[data-career-playback]');
    const viewport = player.locator('[data-career-viewport]');
    const measure = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      return {
        playerHeight: (await player.boundingBox())?.height,
        viewportHeight: (await viewport.boundingBox())?.height,
      };
    };

    let before: Awaited<ReturnType<typeof measure>>;
    try {
      await page.goto(path, { waitUntil: 'commit' });
      await expect(viewport).toBeVisible();
      await expect(playback).toBeHidden();
      before = await measure();
    } finally {
      releaseScripts();
    }

    await expect(playback).toBeVisible();
    expect(await measure()).toEqual(before);
  });
}
