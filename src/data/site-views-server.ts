import { createHash } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { articles } from './published-content';

const publishedSlugs = new Set(articles.map(({ slug }) => slug));
const browserIdPattern = /^[a-f0-9]{32}$/;
const deduplicationSeconds = 30 * 60;
const dateInShanghai = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});
const count = z.int().nonnegative();
const resultSchema = z.object({ result: z.tuple([count, count, count, count, count, count]) });

// Seed totals from existing counters, then update them together under the same deduplication check.
const countView = `
  local totalKey, dayKey, monthKey, seenKey, articleKey = unpack(KEYS, 1, 5)
  local lastArticleKey = 5 + tonumber(ARGV[2])

  local function readCounters(first, last)
    if first > last then return {} end
    return redis.call('MGET', unpack(KEYS, first, last))
  end

  local function sumCounters(counters)
    local sum = 0
    for _, views in ipairs(counters) do
      sum = sum + (tonumber(views) or 0)
    end
    return sum
  end

  local total = redis.call('GET', totalKey)
  local includeMostViewed = ARGV[4] == '1'
  local articleCounts = {}
  if not total or includeMostViewed then
    articleCounts = readCounters(6, lastArticleKey)
  end
  if not total then
    total = sumCounters(articleCounts)
    redis.call('SET', totalKey, total)
  end

  local topIndex, topViews = 0, 0
  if includeMostViewed then
    for index, value in ipairs(articleCounts) do
      local views = tonumber(value) or 0
      if views > topViews then
        topIndex, topViews = index, views
      end
    end
  end

  local month = redis.call('GET', monthKey)
  if not month then
    month = sumCounters(readCounters(lastArticleKey + 1, #KEYS))
    redis.call('SET', monthKey, month, 'EX', ARGV[3])
  end

  local isArticle = articleKey ~= totalKey
  if redis.call('EXISTS', seenKey) == 1 then
    local today = tonumber(redis.call('GET', dayKey)) or 0
    local views = isArticle and (tonumber(redis.call('GET', articleKey)) or 0) or 0
    return {views, tonumber(total), today, tonumber(month), topIndex, topViews}
  end

  local views = 0
  if isArticle then
    views = redis.call('INCR', articleKey)
  end
  total = redis.call('INCR', totalKey)
  month = redis.call('INCR', monthKey)
  local today = redis.call('INCR', dayKey)
  if today == 1 then
    redis.call('EXPIRE', dayKey, 172800)
  end
  redis.call('SET', seenKey, '1', 'EX', ARGV[1])
  return {views, total, today, month, topIndex, topViews}
`;

export function isPublishedArticle(slug: string | null): slug is string {
  return slug !== null && publishedSlugs.has(slug);
}

export function viewResponse(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function recordPageView(request: NextRequest, page: { slug: string } | { path: string }) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') return viewResponse({ error: 'Invalid request origin' }, 403);

  const browserId = request.headers.get('x-article-view-id');
  if (!browserId || !browserIdPattern.test(browserId)) return viewResponse({ error: 'Invalid view ID' }, 400);

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const unavailable = () => viewResponse({ error: 'Page views unavailable' }, 503);
  if (!url || !token) return unavailable();

  const prefix = process.env.NODE_ENV === 'development' ? 'blog:dev' : 'blog';
  const articlePrefix = `${prefix}:article-views`;
  const sitePrefix = `${prefix}:site-views`;
  const articleKey = 'slug' in page ? `${articlePrefix}:${page.slug}` : null;
  const totalKey = `${sitePrefix}:total`;
  const pageKey = 'path' in page ? `${sitePrefix}:${page.path}` : `${articlePrefix}:${page.slug}`;
  const visitor = createHash('sha256').update(pageKey).update(':').update(browserId).digest('hex');
  const date = dateInShanghai.format(new Date());
  const month = date.slice(0, 7);
  const daysThisMonth = Array.from({ length: Number(date.slice(-2)) }, (_, index) =>
    `${sitePrefix}:days:${month}-${String(index + 1).padStart(2, '0')}`,
  );
  const keys = [
    totalKey,
    `${sitePrefix}:days:${date}`,
    `${sitePrefix}:months:${month}`,
    `${articleKey ? articlePrefix : sitePrefix}:seen:${visitor}`,
    articleKey ?? totalKey,
    ...Array.from(publishedSlugs, (slug) => `${articlePrefix}:${slug}`),
    ...daysThisMonth,
  ];
  const monthRetentionSeconds = 62 * 24 * 60 * 60;
  const includeMostViewed = 'path' in page && page.path === '/archive';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        'EVAL', countView, keys.length, ...keys,
        deduplicationSeconds, publishedSlugs.size, monthRetentionSeconds, Number(includeMostViewed),
      ]),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) {
      const data = resultSchema.safeParse(await response.json());
      if (data.success) {
        const [views, total, today, month, topIndex, topViews] = data.data.result;
        if (articleKey) return viewResponse({ views });

        const topArticle = articles[topIndex - 1];
        return viewResponse({
          total, today, month,
          ...(topArticle && { mostViewed: { slug: topArticle.slug, views: topViews } }),
        });
      }
    }
  } catch {
    return unavailable();
  }
  return unavailable();
}
