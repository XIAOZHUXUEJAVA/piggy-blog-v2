import type { MDXContent } from 'mdx/types';
import type { ArticleHeading } from '@/components/blog/ArticleReadingProvider';
import { articles, authors } from './generated/metadata';

export interface PostSummary {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  wordCount: number;
  summary?: string;
  images?: string | string[];
}

export interface AuthorSummary {
  name: string;
  avatar?: string;
  github?: string;
  twitter?: string;
  email?: string;
}

export interface Article extends PostSummary {
  authors: string[];
  lastmod?: string;
  readingMinutes: number;
  layout: 'PostLayout' | 'PostSimple' | 'PostBanner';
  canonicalUrl?: string;
}

export interface ArticleModule {
  default: MDXContent;
  headings: ArticleHeading[];
}

export { articles, authors };
export const author = authors.default;
export const posts: PostSummary[] = articles.map(({ slug, title, date, tags, wordCount, summary, images }) => ({
  slug, title, date, tags, wordCount, summary, images,
}));
