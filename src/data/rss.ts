import type { PostSummary } from './published-content';
import siteMetadata from './siteMetadata';
import { articlePath } from '@/utils/article-paths';

function escapeXml(value: string) {
  // XML 1.0 forbids these code points.
  const text = value.toWellFormed().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function absoluteUrl(path: string) {
  return new URL(path, siteMetadata.siteUrl).href;
}

export function rssResponse(posts: PostSummary[], feedPath: string, pagePath: string, title = siteMetadata.title) {
  const items = posts.map((post) => {
    const path = articlePath(post.slug);
    // Retain the original feed's exact item IDs so existing entries are not reimported.
    const guid = siteMetadata.legacySiteUrl + '/blog/' + post.slug;
    const fields = [
      `<title>${escapeXml(post.title)}</title>`,
      `<link>${escapeXml(absoluteUrl(path))}</link>`,
      `<guid isPermaLink="false">${escapeXml(guid)}</guid>`,
      `<pubDate>${new Date(post.date).toUTCString()}</pubDate>`,
    ];
    if (post.summary) fields.push(`<description>${escapeXml(post.summary)}</description>`);
    fields.push(...post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`));
    return ['    <item>', ...fields.map((field) => `      ${field}`), '    </item>'].join('\n');
  });
  const buildDate = posts[0] ? `\n    <lastBuildDate>${new Date(posts[0].date).toUTCString()}</lastBuildDate>` : '';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(absoluteUrl(pagePath))}</link>
    <description>${escapeXml(siteMetadata.description)}</description>
    <atom:link href="${escapeXml(absoluteUrl(feedPath))}" rel="self" type="application/rss+xml" />${buildDate}
${items.join('\n')}
  </channel>
</rss>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
