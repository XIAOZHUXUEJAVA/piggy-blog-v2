import { resolve } from 'node:path';
import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const withMDX = createMDX({
  options: {
    remarkPlugins: [resolve('scripts/mdx/remark-article.mjs')],
    rehypePlugins: [resolve('scripts/mdx/rehype-article.mjs')],
  },
});

const nextConfig: NextConfig = {
  output: process.env.NEXT_STANDALONE === '1' ? 'standalone' : undefined,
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
    return ['', '/en', '/zh'].flatMap((prefix) =>
      ['/blog', '/blog/page/:page(\\d+)'].map((path) => ({
        source: prefix + path,
        destination: (prefix === '/zh' ? '' : prefix) + '/archive',
        permanent: true,
      })),
    );
  },
};

export default withNextIntl(withMDX(nextConfig));
