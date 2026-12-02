import { resolve } from 'node:path';
import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import siteMetadata from './src/data/siteMetadata';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withMDX = createMDX({
  options: {
    remarkPlugins: [
      'remark-frontmatter', 'remark-gfm', 'remark-math', resolve('scripts/mdx/remark-article.mjs'),
    ],
    rehypePlugins: [
      'rehype-slug', resolve('scripts/mdx/rehype-article.mjs'), 'rehype-katex',
      ['rehype-prism-plus', { defaultLanguage: 'js', ignoreMissing: true }],
    ],
  },
});

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      'tailwind.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  images: {
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
    qualities: [75, 100],
    remotePatterns: [new URL('https://picsum.photos/seed/picsum/**')],
  },
  async redirects() {
    const publishedSite = new URL(siteMetadata.siteUrl);
    const missing = [{ type: 'host' as const, value: publishedSite.hostname.replace(/\./g, '\\.') }];

    // Keep links usable during the staged migration.
    return [
      ...['', '/en', '/zh'].flatMap((prefix) =>
        ['/blog', '/blog/page/:page(\\d+)'].map((path) => ({
          source: prefix + path,
          destination: (prefix === '/zh' ? '' : prefix) + '/archive',
          permanent: true,
        })),
      ),
      ...['', '/en', '/zh'].map((prefix) => ({
        source: prefix + '/tags/:tag',
        destination: publishedSite.origin + (prefix === '/zh' ? '' : prefix) + '/tags/:tag',
        missing,
        permanent: false,
      })),
      { source: '/feed.xml', destination: publishedSite.origin + '/feed.xml', missing, permanent: false },
    ];
  },
};

export default withNextIntl(withMDX(nextConfig));
