import { expect, test } from '@playwright/test';

const photosSelector = 'main [data-scenery-photo]';

test('the desktop header opens Photos from About without reloading the document', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/en/about');
  await expect(page.locator(photosSelector)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Recently listening' })).toBeAttached();

  const link = page.getByRole('link', { name: 'Photos', exact: true });
  const documentStart = await page.evaluate(() => performance.timeOrigin);
  await link.click();
  await expect(page).toHaveURL(/\/en\/photos$/);
  await expect(link).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Photos', exact: true })).toBeAttached();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentStart);
  await expect(page.getByRole('region', { name: 'Today', exact: true })).toBeVisible();
  await expect(page.locator(photosSelector)).toHaveCount(30);
});

test('the mobile menu links to Photos and marks it active', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/zh/about');
  await expect(page.locator('[data-about-ready]')).toBeAttached();
  await page.getByRole('button', { name: 'Toggle Menu' }).click();
  await page.getByRole('navigation').getByRole('link', { name: '照片', exact: true }).click();
  await expect(page).toHaveURL(/\/photos$/);
  await expect(page.getByRole('heading', { name: '照片', exact: true })).toBeAttached();
  await page.getByRole('button', { name: 'Toggle Menu' }).click();
  await expect(page.getByRole('navigation').getByRole('link', { name: '照片', exact: true }))
    .toHaveAttribute('aria-current', 'page');
});

test('snapshot tiles scroll normally and open a keyboard-accessible photo preview', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/zh/photos');
  await expect(page.getByRole('heading', { name: '照片' })).toBeVisible();
  const photos = page.locator(photosSelector);
  await expect(photos).toHaveCount(30);
  for (const id of ['photos-today', 'photos-last-week']) {
    const group = page.locator(`section[aria-labelledby="${id}"]`);
    const tiles = group.locator('[data-scenery-photo]');
    await expect(tiles).toHaveCount(15);
    await expect(group.getByText('15 张照片', { exact: true })).toBeVisible();
    await expect.poll(() => tiles.first().evaluate((tile) => {
      const grid = tile.parentElement!;
      return getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    })).toBe(5);
    const tileWidth = await tiles.first().evaluate((tile) => tile.getBoundingClientRect().width);
    expect(tileWidth).toBeCloseTo((43 * 16 - 8) / 3, 1);
  }
  const tile = photos.filter({ hasNot: page.locator('.pixel-swap') }).first();
  const trigger = tile.getByRole('button', { name: /^放大图片/ });
  const preview = page.getByRole('dialog');
  const scrollY = () => page.evaluate(() => window.scrollY);

  await trigger.hover();
  await expect(tile.getByText('点击放大', { exact: true })).toHaveCSS('opacity', '1');
  await expect(trigger).toHaveCSS('cursor', 'pointer');
  const beforeWheel = await scrollY();
  await page.mouse.wheel(0, 100);
  await expect.poll(scrollY).toBeGreaterThan(beforeWheel);
  await expect(preview).toHaveCount(0);

  await trigger.click();
  await expect(preview).toBeVisible();
  await expect(preview.getByRole('group', { name: '照片版本' })).toHaveCount(0);
  const image = preview.getByRole('img', { name: '海浪与沙滩' });
  const zoomFrame = preview.locator('[data-scenery-zoom-frame]');
  const zoomWidths = await zoomFrame.evaluate(async (element) => {
    const [animation] = element.getAnimations();
    if (!animation || !animation.effect) throw new Error('Expected a zoom animation');
    animation.pause();
    await animation.ready;
    // Sample the timeline directly so slow frames don't change the assertions.
    const activeDuration = animation.effect.getComputedTiming().activeDuration;
    if (typeof activeDuration !== 'number') throw new Error('Expected a finite zoom duration');
    const widths = [0, activeDuration / 3, activeDuration].map((time) => {
      animation.currentTime = time;
      return element.getBoundingClientRect().width;
    });
    animation.finish();
    return widths;
  });
  const [openingWidth, growingWidth, expandedWidth] = zoomWidths;
  expect(growingWidth).toBeGreaterThan(openingWidth);
  expect(growingWidth).toBeLessThan(expandedWidth);
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  // The thumbnails pause behind the modal while the enlarged photo remains visible.
  await expect(tile.locator('.refine-frame')).toHaveCSS('animation-play-state', 'paused');
  await expect(image).toHaveCSS('opacity', '1');
  const close = preview.getByRole('button', { name: '收起照片' });
  await expect(close).toBeFocused();
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  await page.keyboard.press('Escape');
  await expect.poll(() => zoomFrame.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThan(expandedWidth * 0.8);
  await expect(preview).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');

  await page.keyboard.press('Enter');
  await expect(preview).toBeVisible();
  await page.mouse.click(16, 120);
  await expect(preview).toHaveCount(0);
});

test('painted snapshots can switch versions on hover and in the enlarged view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/zh/photos');
  await expect(page.getByRole('heading', { name: '照片' })).toBeVisible();
  const photos = page.locator(photosSelector);
  const frames = photos.locator('.refine-frame');
  await expect(frames).toHaveCount(30);
  await expect(frames.last()).toHaveAttribute('data-status', 'queued');
  const variants = photos.filter({ has: page.locator('.pixel-swap') });
  await expect(variants).toHaveCount(2);
  for (const tile of await variants.all()) {
    const swap = tile.locator('.pixel-swap');
    const trigger = tile.getByRole('button', { name: /^放大图片/ });
    await trigger.scrollIntoViewIfNeeded();
    await expect(tile.locator('.refine-frame[data-resolved]')).toBeAttached();
    await expect(swap).not.toHaveAttribute('data-active', '');
    await trigger.hover();
    await expect(tile.getByText('点击放大 · 悬浮切换')).toHaveCSS('opacity', '1');
    await expect(swap).toHaveAttribute('data-active', '');
    await page.mouse.move(16, 120);
    await expect(swap).not.toHaveAttribute('data-active', '');

    await trigger.hover();
    await expect(swap).toHaveAttribute('data-active', '');
    const originalAlt = await tile.locator('.refine-frame img').getAttribute('alt');
    const paintedAlt = await swap.locator('img').last().getAttribute('alt');
    await trigger.click();
    const preview = page.getByRole('dialog');
    const versions = preview.getByRole('group', { name: '照片版本' });
    const original = versions.getByRole('button', { name: '原图' });
    const painting = versions.getByRole('button', { name: '油画' });
    await expect(painting).toHaveAttribute('aria-pressed', 'true');
    await expect(preview.getByRole('img', { name: paintedAlt ?? '' })).toBeVisible();

    const frame = preview.locator('[data-scenery-zoom-frame]');
    await expect.poll(() => frame.evaluate((element) => element.getAnimations().length)).toBe(0);
    const bounds = await frame.boundingBox();
    for (const [button, alt] of [[original, originalAlt], [painting, paintedAlt]] as const) {
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      const image = preview.getByRole('img', { name: alt ?? '' });
      await expect(image).toBeVisible();
      await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      expect(await frame.boundingBox()).toEqual(bounds);
      expect(await frame.evaluate((element) => element.getAnimations().length)).toBe(0);
    }
    await preview.getByRole('button', { name: '收起照片' }).click();
    await expect(preview).toHaveCount(0);
  }
});

test('tapping a painted variant opens the original on a touch screen', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto('/zh/photos');
    await expect(page.getByRole('heading', { name: '照片', exact: true })).toBeAttached();
    const tile = page.locator(photosSelector).first();
    const originalAlt = await tile.locator('.refine-frame img').getAttribute('alt');
    await tile.getByRole('button', { name: /^放大图片/ }).tap();
    const preview = page.getByRole('dialog');
    await expect(preview.getByRole('img', { name: originalAlt ?? '' })).toBeVisible();
    await expect(preview.getByRole('button', { name: '原图' })).toHaveAttribute('aria-pressed', 'true');
    await preview.getByRole('button', { name: '油画' }).tap();
    await expect(preview.getByRole('button', { name: '油画' })).toHaveAttribute('aria-pressed', 'true');
    const paintedAlt = await tile.locator('.pixel-swap img').last().getAttribute('alt');
    await expect(preview.getByRole('img', { name: paintedAlt ?? '' })).toBeVisible();
    await preview.getByRole('button', { name: '收起照片' }).tap();
    await expect(preview).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('Masonry rearranges the same photos and keeps the existing preview', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/zh/photos');
  const controls = page.getByRole('group', { name: '照片布局' });
  const grouped = controls.getByRole('button', { name: '日历', exact: true });
  const masonry = controls.getByRole('button', { name: '瀑布', exact: true });
  const photos = page.locator(photosSelector);
  await expect(grouped).toHaveAttribute('aria-pressed', 'true');
  const labels = await photos.getByRole('button', { name: /^放大图片/ }).evaluateAll((buttons) => (
    buttons.map((button) => button.getAttribute('aria-label'))
  ));
  expect(labels).toHaveLength(30);

  await masonry.click();
  await expect(masonry).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: '今天', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '上周', exact: true })).toHaveCount(0);
  const items = page.locator('.masonry > [role="listitem"]');
  await expect(items).toHaveCount(30);
  expect(await photos.getByRole('button', { name: /^放大图片/ }).evaluateAll((buttons) => (
    buttons.map((button) => button.getAttribute('aria-label'))
  ))).toEqual(labels);
  const first = (await items.nth(0).boundingBox())!;
  const second = (await items.nth(1).boundingBox())!;
  expect(first.width).toBeCloseTo(second.width, 0);
  expect(first.height).toBeLessThan(second.height);

  const variant = photos.filter({ has: page.locator('.pixel-swap') }).first();
  const trigger = variant.getByRole('button', { name: /^放大图片/ });
  await trigger.hover();
  await expect(variant.locator('.pixel-swap')).toHaveAttribute('data-active', '');
  await trigger.click();
  const preview = page.getByRole('dialog');
  await expect(preview.getByRole('button', { name: '油画' })).toHaveAttribute('aria-pressed', 'true');
  await preview.getByRole('button', { name: '原图' }).click();
  await expect(preview.getByRole('button', { name: '原图' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(preview).toHaveCount(0);
  await expect(trigger).toBeFocused();

  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(async () => {
      const left = await items.nth(0).boundingBox();
      const right = await items.nth(1).boundingBox();
      const next = await items.nth(2).boundingBox();
      return !!left && !!right && !!next && right.x > left.x && Math.abs(left.x - next.x) < 1 && left.width < width / 2;
    }, { message: `Expected two masonry columns at ${width}px` }).toBe(true);
  }
  await grouped.click();
  await expect(grouped).toHaveAttribute('aria-pressed', 'true');
  await expect(items).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '上周', exact: true })).toBeVisible();
  await expect(photos).toHaveCount(30);
});

test('photo layout waits for the slider and respects reversals and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en/photos');
  const control = page.getByRole('group', { name: 'Photo layout' });
  const calendar = control.getByRole('button', { name: 'Calendar' });
  const waterfall = control.getByRole('button', { name: 'Waterfall' });
  const thumb = control.locator('[aria-hidden="true"]');
  const items = page.locator('.masonry > [role="listitem"]');

  await expect(page.locator('.refine-frame').first()).toHaveAttribute('data-status', 'complete');
  await waterfall.click();
  await expect(items).toHaveCount(30);
  expect(await thumb.boundingBox()).toEqual(await waterfall.boundingBox());

  // Freeze the return trip halfway instead of relying on machine-dependent click timing.
  await thumb.evaluate((node) => {
    node.addEventListener('transitionrun', () => {
      const [slide] = node.getAnimations();
      slide.pause();
      slide.currentTime = Number(slide.effect!.getComputedTiming().endTime) / 2;
    }, { once: true });
  });
  await calendar.click();
  await expect.poll(() => thumb.evaluate((node) => node.getAnimations()[0]?.playState)).toBe('paused');
  const halfway = (await thumb.boundingBox())!.x;
  expect(halfway).toBeGreaterThan((await calendar.boundingBox())!.x);
  expect(halfway).toBeLessThan((await waterfall.boundingBox())!.x);
  await expect(items).toHaveCount(30);

  await waterfall.click();
  await expect.poll(() => thumb.boundingBox()).toEqual(await waterfall.boundingBox());
  await expect(items).toHaveCount(30);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await calendar.press('Enter');
  await expect(page.getByRole('region', { name: 'Today' })).toBeVisible();
  expect(await thumb.evaluate((node) => node.getAnimations().length)).toBe(0);
  expect(await thumb.boundingBox()).toEqual(await calendar.boundingBox());
});
