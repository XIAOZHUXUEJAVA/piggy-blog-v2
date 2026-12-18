import { expect, test } from '@playwright/test';
import { encode } from 'next-auth/jwt';

const testSecret = 'local-admin-browser-regression-test-secret';

test('drag handle registers once when the editor mounts and modes remount it', async ({ page, context }) => {
  const runtimeErrors: string[] = [];
  const mutations: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  // This cookie is valid only on the isolated server configured for this test.
  const cookieName = 'authjs.session-token';
  await context.addCookies([{
    name: cookieName,
    value: await encode({
      secret: testSecret,
      salt: cookieName,
      token: { sub: 'local-browser-test', githubAccountId: '81864199' },
    }),
    url: 'http://localhost:3101',
  }]);
  const article = {
    slug: 'drag-handle-regression', sha: 'a'.repeat(40), title: 'Drag handle regression',
    date: '2026-12-18', tags: '', summary: '', frontmatter: '',
    body: 'First paragraph\n\nSecond paragraph', isDraft: true,
  };
  await page.route('**/api/admin/**', async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') {
      mutations.push(request.url());
      await route.abort();
      return;
    }
    await route.fulfill({ json: new URL(request.url()).searchParams.has('slug') ? article : [article] });
  });

  await page.goto('/en/admin');
  const body = page.locator('.tiptap');
  await expect(body).toBeVisible();
  await page.getByRole('button', { name: 'Drag handle regression' }).click();
  await expect(body).toContainText('First paragraph');
  const pluginKeys = () => body.evaluate((element) => {
    const editor = (element as HTMLElement & { editor: { state: { plugins: { key: string }[] } } }).editor;
    return editor.state.plugins.filter((plugin) => plugin.key.startsWith('dragHandle$')).map((plugin) => plugin.key);
  });
  await expect.poll(pluginKeys).toEqual(['dragHandle$']);

  for (let cycle = 0; cycle < 3; cycle++) {
    await page.getByRole('button', { name: 'Markdown', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Markdown', exact: true })).toHaveValue(article.body);
    await page.getByRole('button', { name: 'Rich text', exact: true }).click();
    await expect(body).toContainText('Second paragraph');
    await expect.poll(pluginKeys).toEqual(['dragHandle$']);
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(body).toHaveCount(0);
    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await expect(body).toContainText('First paragraph');
    await expect.poll(pluginKeys).toEqual(['dragHandle$']);
  }

  await body.locator('p').first().hover();
  await expect(page.getByRole('button', { name: 'Block actions', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Block actions', exact: true }).click();
  const blockMenu = page.getByRole('menu');
  await expect(blockMenu).toBeVisible();
  const duplicate = blockMenu.getByRole('menuitem', { name: 'Duplicate block' });
  await duplicate.hover();
  await expect(duplicate).toBeVisible();
  await duplicate.click();
  await expect(body.locator('p').filter({ hasText: 'First paragraph' })).toHaveCount(2);
  await body.locator('p').filter({ hasText: 'First paragraph' }).last().hover();
  await page.getByRole('button', { name: 'Block actions', exact: true }).click();
  const deleteItem = page.getByRole('menu').getByRole('menuitem', { name: 'Delete block' });
  await deleteItem.hover();
  await deleteItem.click();
  await expect(body.locator('p').filter({ hasText: 'First paragraph' })).toHaveCount(1);
  await body.click();
  await body.press('ControlOrMeta+End');
  await body.press('End');
  await body.pressSequentially(' edited');
  await expect(body).toContainText('Second paragraph edited');
  await expect.poll(pluginKeys).toEqual(['dragHandle$']);
  expect(runtimeErrors).toEqual([]);
  expect(mutations).toEqual([]);
});
