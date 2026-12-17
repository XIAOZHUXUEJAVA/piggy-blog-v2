import { expect, test } from '@playwright/test';

test('the About music player fills the available mobile scene width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/zh/about');
  const player = page.locator('article[aria-labelledby="about-life"] [data-music-paused]');
  await player.scrollIntoViewIfNeeded();
  await expect(player).toBeVisible();

  const widths = await player.evaluate((element) => ({
    player: element.getBoundingClientRect().width,
    scene: element.parentElement!.parentElement!.getBoundingClientRect().width,
  }));
  expect(widths.player).toBeGreaterThan(widths.scene * 0.95);
  expect(widths.player).toBeLessThanOrEqual(widths.scene);
});
