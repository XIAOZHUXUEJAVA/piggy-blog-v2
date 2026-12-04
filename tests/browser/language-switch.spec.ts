import { expect, test } from '@playwright/test';

test('language changes retain the article query and section in both directions', async ({ page }) => {
  const pathname = '/blog/hospital';
  const query = '?ref=archive&tag=a%20b&tag=c';
  const hash = '#article-start';
  const expectedQuery = new URLSearchParams(query).toString();
  const matches = (url: URL, path: string) =>
    url.pathname === path && url.searchParams.toString() === expectedQuery && url.hash === hash;
  await page.goto(`/en${pathname}${query}${hash}`);

  await page.getByRole('button', { name: 'Switch language', exact: true }).click();
  await page.getByRole('option', { name: '中文', exact: true }).click();
  await expect(page).toHaveURL((url) => matches(url, pathname));
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

  await page.getByRole('button', { name: '切换语言', exact: true }).click();
  await page.getByRole('option', { name: 'English', exact: true }).click();
  await expect(page).toHaveURL((url) => matches(url, `/en${pathname}`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
