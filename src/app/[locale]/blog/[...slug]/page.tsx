import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { articleMdxComponents } from '@/components/blog/articleMdxComponents';
import { bodyModules } from '@/data/generated/body-modules';
import { articles, authors } from '@/data/published-content';
import siteMetadata from '@/data/siteMetadata';
import { routing } from '@/i18n/routing';
import PostLayout from '@/layouts/PostLayout';
import PostBanner from '@/layouts/PostBanner';
import '@/css/prism.css';
import 'katex/dist/katex.css';
import 'react-medium-image-zoom/dist/styles.css';
import 'remark-github-blockquote-alert/alert.css';

type Props = { params: Promise<{ locale: string; slug: string[] }> };

// Article navigation can wait for slug validation before rendering.
export const instant = false;

function articlePath(slug: string) {
  return '/blog/' + slug.split('/').map(encodeURIComponent).join('/');
}

async function resolveArticle(params: Props['params']) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const index = articles.findIndex((post) => post.slug === slug.join('/'));
  if (index < 0) notFound();
  return { locale, post: articles[index], index };
}

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug: slug.split('/') }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, post } = await resolveArticle(params);
  const path = articlePath(post.slug);
  const canonical = post.canonicalUrl ?? path;
  const images = typeof post.images === 'string' ? [post.images] : post.images;
  const authorNames = post.authors.map((slug) => authors[slug].name);

  return {
    title: post.title,
    description: post.summary,
    authors: authorNames.map((name) => ({ name })),
    alternates: { canonical, types: { 'application/rss+xml': '/feed.xml' } },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.summary,
      siteName: siteMetadata.title,
      url: locale === 'en' ? '/en' + path : path,
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
      publishedTime: post.date,
      modifiedTime: post.lastmod ?? post.date,
      authors: authorNames,
      images,
    },
    twitter: {
      card: images?.length ? 'summary_large_image' : 'summary',
      title: post.title,
      description: post.summary,
      images,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { locale, post, index } = await resolveArticle(params);
  setRequestLocale(locale);
  const { default: Body, headings } = await bodyModules[post.slug]();
  const authorDetails = post.authors.map((slug) => authors[slug]);
  const previous = articles[index + 1];
  const following = articles[index - 1];
  const prev = previous && { href: articlePath(previous.slug), title: previous.title };
  const next = following && { href: articlePath(following.slug), title: following.title };
  const Layout = post.layout === 'PostBanner' ? PostBanner : PostLayout;
  const images = typeof post.images === 'string' ? [post.images] : post.images;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    dateModified: post.lastmod ?? post.date,
    author: authorDetails.map(({ name }) => ({ '@type': 'Person', name })),
    url: new URL(post.canonicalUrl ?? articlePath(post.slug), siteMetadata.siteUrl).href,
    image: images?.map((image) => new URL(image, siteMetadata.siteUrl).href),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Layout content={post} authorDetails={authorDetails} headings={headings} prev={prev} next={next}>
        <Body components={articleMdxComponents} />
      </Layout>
    </>
  );
}
