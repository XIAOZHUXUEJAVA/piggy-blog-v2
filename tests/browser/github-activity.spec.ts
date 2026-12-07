import { expect, test } from '@playwright/test';
import { githubActivityWeeks } from '../../src/data/github-activity';

test.use({ locale: 'zh-CN', isMobile: true, hasTouch: true });

const weeks = Array.from({ length: githubActivityWeeks }, (_, week) =>
  Array.from({ length: week === githubActivityWeeks - 1 ? 2 : 7 }, (_, weekday) => ({
    date: new Date(Date.UTC(2026, 11, 6 - (githubActivityWeeks - 1 - week) * 7 + weekday)).toISOString().slice(0, 10),
    count: 1,
    level: 1,
    weekday,
  })),
);

test('the heatmap fits the latest whole weeks and keeps the snake inside them', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/github/activity', (route) => route.fulfill({
    json: { weeks, total: weeks.flat().length, streak: 6, publicRepos: 82 },
  }));
  await page.goto('/');

  const section = page.getByRole('region', { name: /GitHub ·/ });
  await section.scrollIntoViewIfNeeded();
  const heatmap = section.getByRole('img', { name: /贡献热力图/ });
  const columns = heatmap.locator('[data-snake-week]');
  const head = heatmap.locator('[data-snake="head"]');

  async function checkLayout(expectedWeeks: number) {
    await expect(columns).toHaveCount(expectedWeeks);
    const formatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeZone: 'UTC' });
    const firstDate = weeks[weeks.length - expectedWeeks][0].date;
    await expect(columns.first().locator('[data-snake-row]').first()).toHaveAttribute('title', new RegExp(formatter.format(new Date(firstDate))));
    await expect(columns.last().locator('[data-snake-row]').last()).toHaveAttribute('title', /2026年12月7日/);
    await expect(heatmap).toHaveAccessibleName(`最近 ${expectedWeeks} 周的贡献热力图，共 ${7 * (expectedWeeks - 1) + 2} 次贡献`);

    const geometry = await heatmap.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const columns = Array.from(element.querySelectorAll('[data-snake-week]'));
      const last = columns[columns.length - 1].getBoundingClientRect();
      return {
        overflow: element.scrollWidth - element.clientWidth,
        remaining: Math.abs(bounds.right - last.right),
        monthsFit: columns.flatMap((column) => Array.from(column.querySelectorAll('span:not([data-snake-row])'))).every((month) => {
          const text = document.createRange();
          text.selectNodeContents(month);
          const { left, right } = text.getBoundingClientRect();
          return left >= bounds.left && right <= bounds.right;
        }),
      };
    });
    expect(geometry.overflow).toBe(0);
    expect(geometry.remaining).toBeLessThan(1);
    expect(geometry.monthsFit).toBe(true);
  }

  await checkLayout(23);
  await expect(head).toBeVisible();
  expect(await head.evaluate((segment) => {
    const bounds = segment.closest('[role="img"]')!.getBoundingClientRect();
    const head = segment.getBoundingClientRect();
    return head.left >= bounds.left && head.right <= bounds.right;
  })).toBe(true);

  await section.getByRole('button', { name: '暂停贪吃蛇动画' }).click();
  await page.setViewportSize({ width: 320, height: 812 });
  await checkLayout(18);
  await page.setViewportSize({ width: 440, height: 812 });
  await checkLayout(28);
  await expect(head).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 812 });
  await checkLayout(githubActivityWeeks);
  await section.getByRole('button', { name: '播放贪吃蛇动画' }).click();
  await expect(head).toBeVisible();
});
