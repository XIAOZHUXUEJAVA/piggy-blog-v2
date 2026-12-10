import { expect, test, type Page } from '@playwright/test';

const site = 'https://xiaozhulzq.netlify.app';

async function readFeed(page: Page, path: string) {
  const response = await page.request.get(path, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/rss+xml');
  return page.evaluate((xml) => {
    const feed = new DOMParser().parseFromString(xml, 'application/xml');
    const channel = feed.querySelector('rss > channel');
    const self = channel?.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0];
    return {
      parseError: feed.querySelector('parsererror')?.textContent,
      self: self?.getAttribute('href'),
      items: Array.from(channel?.querySelectorAll('item') ?? [], (item) => ({
        link: item.querySelector('link')?.textContent,
        guid: item.querySelector('guid')?.textContent,
        categories: Array.from(item.querySelectorAll('category'), (tag) => tag.textContent),
      })),
    };
  }, await response.text());
}

test('article tags open a localized list with links to the archive and tag feed', async ({ page }) => {
  await page.goto('/en/blog/vmware_centos7');
  const tag = page.locator('article > header').getByRole('link', { name: 'linux', exact: true });
  await expect(tag).toHaveAttribute('href', '/en/tags/linux');
  await tag.click();
  await expect(page).toHaveURL(/\/en\/tags\/linux$/);
  await expect(page.getByRole('heading', { name: 'Tag: linux' })).toBeAttached();
  await expect(page.locator('main a[href="/en/blog/vmware_centos7"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to archive' })).toHaveAttribute('href', '/en/archive');
  await expect(page.getByRole('link', { name: 'Subscribe to the linux RSS feed' })).toHaveAttribute('href', '/tags/linux/feed.xml');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', site + '/en/tags/linux');
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', site + '/tags/linux/feed.xml');

  await page.getByRole('button', { name: 'Switch language', exact: true }).click();
  await page.getByRole('option', { name: '中文', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/tags/linux');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await expect(page.getByRole('heading', { name: '标签：linux' })).toBeAttached();
  await expect(page.locator('main a[href="/blog/vmware_centos7"]')).toBeVisible();
  await page.goto('/en/tags/no-such-tag');
  await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content="noindex"]')).toBeAttached();
});

test('v2 serves valid global and per-tag RSS while retaining existing item IDs', async ({ page }) => {
  const all = await readFeed(page, '/feed.xml');
  const linux = await readFeed(page, '/tags/linux/feed.xml');
  expect(all.parseError).toBeUndefined();
  expect(linux.parseError).toBeUndefined();
  expect(all.self).toBe(site + '/feed.xml');
  expect(linux.self).toBe(site + '/tags/linux/feed.xml');
  expect(all.items).toContainEqual(expect.objectContaining({
    link: site + '/blog/gemini',
    guid: 'https://piggy-blog.netlify.app//blog/gemini',
  }));
  expect(all.items.map(({ link }) => link)).not.toContain(site + '/blog/augment_vscode');
  expect(linux.items.length).toBeGreaterThan(0);
  expect(linux.items).toEqual(all.items.filter(({ categories }) => categories.includes('linux')));
  expect((await page.request.get('/tags/no-such-tag/feed.xml')).status()).toBe(404);
});
