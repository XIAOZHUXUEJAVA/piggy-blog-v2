import { expect, test } from '@playwright/test';

test('archive opens in Categories and shares selections with the Tags tab', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/archive');

  const tabs = page.getByRole('tablist', { name: '按标签筛选' });
  const tagsTab = tabs.getByRole('tab', { name: '标签', exact: true });
  const categoriesTab = tabs.getByRole('tab', { name: '分类' });
  await expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
  await expect(tagsTab).toHaveAttribute('aria-controls', /.+/);
  await categoriesTab.press('ArrowRight');
  await expect(tagsTab).toHaveAttribute('aria-selected', 'true');
  await tagsTab.press('ArrowRight');
  await expect(categoriesTab).toHaveAttribute('aria-selected', 'true');

  const panel = page.getByRole('tabpanel', { name: '分类' });
  const life = panel.getByRole('button', { name: /^生活/ });
  const think = panel.getByRole('button', { name: 'think', exact: true });
  await expect(think).toHaveCount(0);
  const systems = panel.getByRole('button', { name: /^系统与部署/ });
  const archive = page.getByRole('region', { name: '归档', exact: true });
  const documentTop = (element: Element) => element.getBoundingClientRect().top + window.scrollY;
  await page.evaluate(() => document.fonts.ready);
  const folderTop = await systems.evaluate(documentTop);
  const archiveTop = await archive.evaluate(documentTop);

  await systems.click();
  await expect(panel.getByRole('button', { name: 'deploy', exact: true })).toBeVisible();
  const systemPills = panel.getByRole('button', { name: /^(deploy|centos|linux|ssh)$/ });
  await expect(systemPills).toHaveCount(4);
  const rowPositions = await systemPills.evaluateAll((pills) => pills.map((pill) => pill.getBoundingClientRect().top));
  expect(Math.max(...rowPositions) - Math.min(...rowPositions)).toBeLessThan(16);
  expect(await systems.evaluate(documentTop)).toBeCloseTo(folderTop, 0);
  expect(await archive.evaluate(documentTop)).toBeCloseTo(archiveTop, 0);

  await life.click();
  await expect(systems).toHaveAttribute('aria-expanded', 'false');
  expect(await systems.evaluate(documentTop)).toBeCloseTo(folderTop, 0);
  expect(await archive.evaluate(documentTop)).toBeCloseTo(archiveTop, 0);
  await expect(panel.getByRole('button', { name: 'tip', exact: true })).toBeVisible();
  await think.click();
  await expect(think).toHaveAttribute('aria-pressed', 'true');

  const articleLinks = archive.getByRole('link');
  await expect(articleLinks.first()).toBeVisible();
  for (const link of await articleLinks.all()) await expect(link).toContainText(/#think\b/i);

  await think.press('Escape');
  await expect(life).toBeFocused();
  await expect(life).toHaveAttribute('aria-expanded', 'false');
  await tagsTab.click();
  await expect(page.getByRole('tabpanel', { name: '标签' }).getByRole('button', { name: /^think/ })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await categoriesTab.click();
  await panel.getByRole('button', { name: '移除 think 标签筛选' }).click();
  await expect(page.getByRole('button', { name: '清除筛选', exact: true })).toHaveCount(0);
});

test.describe('narrow touch viewport', () => {
  test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true });

  test('category tags stay within the viewport and switching folders closes the old one', async ({ page }) => {
    await page.goto('/en/archive');
    const categoriesTab = page.getByRole('tab', { name: 'Categories' });
    await expect(categoriesTab).toHaveAttribute('aria-selected', 'true');
    await expect(categoriesTab).toHaveAttribute('aria-controls', /.+/);

    const development = page.getByRole('button', { name: /^Development/ });
    await development.tap();
    const algorithm = page.getByRole('button', { name: 'algorithm', exact: true });
    await algorithm.tap();
    await expect(algorithm).toHaveAttribute('aria-pressed', 'true');
    const items = page.getByRole('tabpanel', { name: 'Categories' }).getByRole('button', { pressed: false });
    await expect(items.first()).toBeVisible();
    for (const item of await items.all()) {
      const box = await item.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect(box ? box.x + box.width : Infinity).toBeLessThanOrEqual(320);
    }

    await page.getByRole('button', { name: /^Life/ }).tap();
    await expect(development).toHaveAttribute('aria-expanded', 'false');
    await expect(algorithm).toHaveCount(0);
  });
});
