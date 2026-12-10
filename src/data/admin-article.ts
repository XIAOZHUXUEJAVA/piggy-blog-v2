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

export type RepositoryArticle = {
  slug: string;
  title: string;
  isDraft: boolean | null;
};

export type DeployedArticle = {
  blobSha: string;
  revision: string;
  title: string;
  isDraft: boolean;
};

type ArticleCommit = {
  slug: string;
  commit: string | null;
};

export type ArticleSave = ArticleCommit & {
  kind: 'published' | 'draft';
  sha: string;
  revision: string;
  articleUrl: string;
};

export type ArticleDeletion = ArticleCommit & { kind: 'deleted'; revision: 'deleted' };

export type ArticleChange = ArticleSave | ArticleDeletion;

export type ArticleDeploymentStatus = {
  deployed: boolean;
  published: boolean;
  superseded?: boolean;
};
