export const articleSizeLimit = 256 * 1024;

export type ArticleDraft = {
  slug: string;
  sha: string | null;
  title: string;
  date: string;
  tags: string;
  summary: string;
  body: string;
  frontmatter: string;
};

export type ArticlePublication = {
  slug: string;
  sha: string;
  revision: string;
  commit: string | null;
  articleUrl: string;
};
