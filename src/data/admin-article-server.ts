import { createHash, randomUUID } from 'node:crypto';
import matter from 'gray-matter';
import { z } from 'zod';
import { articleSchema } from '../../scripts/mdx/article-schema.mjs';
import { compileEditorArticle } from '../../scripts/mdx/compile-editor-article.mjs';
import { UnsupportedArticleMdx } from '../../scripts/mdx/remark-article.mjs';
import { githubOwner } from '@/auth';
import {
  articleSizeLimit, type ArticleDeletion, type ArticleDeploymentStatus, type ArticleDraft, type ArticleSave,
  type RepositoryArticle,
} from './admin-article';
import { articleIndex } from './generated/article-index';
import { authors } from './generated/metadata';

const repoApi = 'https://api.github.com/repos/' + githubOwner + '/piggy-blog-v2';
const branch = 'main';
const articleDirectory = 'src/content/blog/';
const imageDirectory = 'public/static/images/articles/';
export const articleImageSizeLimit = 2 * 1024 * 1024;

export type ArticleErrorKey = keyof typeof import('@/messages/zh.json')['Admin']['errors'];

export class ArticleError extends Error {
  constructor(readonly key: ArticleErrorKey, readonly status = 400, readonly values?: Record<string, string>) {
    super(key);
  }
}

const slugSchema = z.string().max(200).regex(
  /^[\p{L}\p{N}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}][\p{L}\p{N}_-]*)*$/u,
);
const shaSchema = z.string().regex(/^[a-f0-9]{40}$/);
const saveInput = z.object({
  action: z.enum(['publish', 'saveDraft']),
  slug: slugSchema,
  sha: shaSchema.nullable(),
  title: z.string().trim().min(1).max(200),
  date: z.string().trim().min(1),
  tags: z.string().max(1000),
  summary: z.string().trim().max(2000),
  body: z.string().max(articleSizeLimit),
  frontmatter: z.string().max(articleSizeLimit),
});
const deleteInput = z.object({ action: z.literal('delete'), slug: slugSchema, sha: shaSchema });
const importInput = z.object({
  action: z.literal('import'),
  filename: z.string().max(255),
  source: z.string().max(articleSizeLimit),
});

function splitArticle(source: string) {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(normalized);
  if (!match || match.index !== 0) return { frontmatter: '', body: normalized };
  return { frontmatter: match[1], body: normalized.slice(match[0].length) };
}

function parseMetadata(frontmatter: string): Record<string, unknown> {
  if (!frontmatter.trim()) return {};
  try {
    const { data, content } = matter('---\n' + frontmatter + '---\n', { language: 'yaml' });
    if (!data || typeof data !== 'object' || Array.isArray(data) || content) throw new Error();
    return data;
  } catch {
    throw new ArticleError('invalidYaml');
  }
}

function readArticle(source: string, slug: string, sha: string | null): { editor: ArticleDraft; isDraft: boolean | null } {
  const { body, frontmatter } = splitArticle(source);
  const data = parseMetadata(frontmatter);
  const date = data.date instanceof Date ? data.date.toISOString() : data.date;
  const title = /^(?: {0,3})#[ \t]+(.+)$/m.exec(body)?.[1]?.trim();
  const editor = {
    slug, sha, frontmatter, body,
    title: typeof data.title === 'string' ? data.title : title ?? '',
    date: typeof date === 'string' ? date : '',
    tags: Array.isArray(data.tags) ? data.tags.filter((tag) => typeof tag === 'string').join(', ') : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
  };
  return { editor, isDraft: data.draft === undefined || typeof data.draft === 'boolean' ? data.draft ?? false : null };
}

async function github(path: string, options: RequestInit = {}) {
  const token = process.env.BLOG_GITHUB_TOKEN;
  if (!token) throw new ArticleError('missingToken', 503);
  const response = await fetch(repoApi + path, {
    ...options,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (response.ok || [404, 409, 422].includes(response.status)) return response;
  throw new ArticleError('githubFailed', 502);
}

function githubFilePath(slug: string) {
  return '/contents/' + articleDirectory + slug.split('/').map(encodeURIComponent).join('/') + '.mdx';
}

function githubImagePath(slug: string, filename: string) {
  return '/contents/' + imageDirectory + slug.split('/').map(encodeURIComponent).join('/') + '/' + encodeURIComponent(filename);
}

function safeImageFilename(filename: string) {
  const extension = filename.toLowerCase().match(/\.(avif|gif|jpe?g|png|webp)$/)?.[1];
  if (!extension) throw new ArticleError('invalidImageType');
  const stem = filename.slice(0, filename.length - extension.length - 1)
    .normalize('NFKD').replace(/[^\p{L}\p{N}\-_]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'image';
  return `${randomUUID()}-${stem}.${extension}`;
}

export async function uploadArticleImage(slug: string, file: File) {
  const path = slugSchema.parse(slug);
  if (!/^image\/(avif|gif|jpeg|png|webp)$/.test(file.type)) throw new ArticleError('invalidImageType');
  if (file.size > articleImageSizeLimit) throw new ArticleError('imageTooLarge');
  const filename = safeImageFilename(file.name);
  const response = await github(githubImagePath(path, filename), {
    method: 'PUT',
    body: JSON.stringify({
      branch,
      message: `Upload article image: ${path}/${filename}`,
      content: Buffer.from(await file.arrayBuffer()).toString('base64'),
    }),
  });
  if ([409, 422].includes(response.status)) throw new ArticleError('imageUploadFailed', 502);
  if (!response.ok) throw new ArticleError('imageUploadFailed', 502);
  const result: { content?: { sha: string }; commit?: { html_url?: string } } = await response.json();
  return {
    url: `https://raw.githubusercontent.com/${githubOwner}/piggy-blog-v2/main/public/static/images/articles/${path.split('/').map(encodeURIComponent).join('/')}/${encodeURIComponent(filename)}`,
    sha: result.content?.sha ?? null,
    commit: result.commit?.html_url ?? null,
  };
}

async function listArticleFiles() {
  const response = await github('/git/trees/' + branch + '?recursive=1');
  if (!response.ok) throw new ArticleError('branchReadFailed', 502);
  const data: { truncated?: boolean; tree: { path: string; type: string; sha: string; size?: number }[] } = await response.json();
  if (data.truncated) throw new ArticleError('incompleteList', 502);
  return data.tree
    .filter(({ path, type }) => type === 'blob' && path.startsWith(articleDirectory) && path.endsWith('.mdx'))
    .map(({ path, sha, size }) => ({ slug: path.slice(articleDirectory.length, -4), sha, size }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export async function listRepositoryArticles() {
  const files = await listArticleFiles();
  const articles: RepositoryArticle[] = [];
  // Most entries match the deployed snapshot. Read changed blobs from the same Git tree.
  for (let index = 0; index < files.length; index += 8) {
    const batch = await Promise.all(files.slice(index, index + 8).map(async ({ slug, sha, size }) => {
      const deployed = Object.hasOwn(articleIndex, slug) ? articleIndex[slug] : undefined;
      if (deployed?.blobSha === sha) return { slug, title: deployed.title, isDraft: deployed.isDraft };

      const unknown = { slug, title: '', isDraft: null };
      if (size !== undefined && size > articleSizeLimit) return unknown;
      const response = await github('/git/blobs/' + shaSchema.parse(sha));
      if (!response.ok) throw new ArticleError('articleStatusFailed', 502);
      const blob: { content: string; size: number; encoding: string } = await response.json();
      if (blob.size > articleSizeLimit || blob.encoding !== 'base64') return unknown;

      try {
        const { editor, isDraft } = readArticle(Buffer.from(blob.content, 'base64').toString('utf8'), slug, sha);
        return { slug, title: editor.title, isDraft };
      } catch (error) {
        if (error instanceof ArticleError) return unknown;
        throw error;
      }
    }));
    articles.push(...batch);
  }
  return articles;
}

async function fetchArticleFile(slug: string, signal?: AbortSignal) {
  const response = await github(githubFilePath(slug) + '?ref=' + branch, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new ArticleError('articleReadFailed', 502);
  const file: { content: string; sha: string; encoding: string; size: number } = await response.json();
  if (!shaSchema.safeParse(file?.sha).success) throw new ArticleError('articleReadFailed', 502);
  return file;
}

async function fetchArticle(slug: string) {
  const file = await fetchArticleFile(slug);
  if (!file) return null;
  if (file.size > articleSizeLimit || file.encoding !== 'base64') {
    throw new ArticleError('articleTooLarge');
  }
  return { source: Buffer.from(file.content, 'base64').toString('utf8'), sha: file.sha };
}

export async function loadArticle(slug: string) {
  const path = slugSchema.parse(slug);
  const file = await fetchArticle(path);
  if (!file) throw new ArticleError('articleNotFound', 404);
  const { editor, isDraft } = readArticle(file.source, path, file.sha);
  return { ...editor, isDraft };
}

export async function articleDeploymentStatus(
  slug: string, revision: string, sha: string | null,
): Promise<ArticleDeploymentStatus> {
  const path = slugSchema.parse(slug);
  const article = Object.hasOwn(articleIndex, path) ? articleIndex[path] : undefined;
  const hash = z.union([z.literal('deleted'), z.string().regex(/^[a-f0-9]{64}$/)]).parse(revision);
  const isDeletion = hash === 'deleted';
  const expectedSha = isDeletion ? null : shaSchema.nullable().parse(sha);
  const deployed = isDeletion ? !article : article?.revision === hash;
  if (deployed) return { deployed: true, published: article?.isDraft === false };

  // Older clients only send the revision for saves. They can still check for deployment.
  if (!isDeletion && expectedSha === null) return { deployed: false, published: false };

  const file = await fetchArticleFile(path, AbortSignal.timeout(5000));
  return { deployed: false, published: false, superseded: (file?.sha ?? null) !== expectedSha };
}

async function validateMdx(source: string) {
  try {
    await compileEditorArticle(source);
  } catch (error) {
    if (error instanceof UnsupportedArticleMdx) throw new ArticleError('unsupportedMdx');
    throw new ArticleError('compileFailed', 400, { details: error instanceof Error ? error.message : '' });
  }
}

export async function importArticle(input: unknown) {
  const { filename, source } = importInput.parse(input);
  if (!/\.mdx?$/i.test(filename)) throw new ArticleError('incorrectFileType');
  const slug = filename.replace(/\.mdx?$/i, '').toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^[-_]+|[-_]+$/g, '');
  return readArticle(source, slug.slice(0, 200), null).editor;
}

export async function saveArticle(input: unknown): Promise<ArticleSave> {
  const draft = saveInput.parse(input);
  const isDraft = draft.action === 'saveDraft';
  if (!isDraft && !draft.body.trim()) throw new ArticleError('bodyRequired');
  const slug = draft.sha ? draft.slug : draft.slug.toLowerCase();
  const data: Record<string, unknown> = {
    ...parseMetadata(draft.frontmatter),
    title: draft.title,
    date: draft.date,
    tags: draft.tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
    draft: isDraft,
  };
  if (draft.summary) data.summary = draft.summary;
  else delete data.summary;
  const metadata = articleSchema.parse(data);
  for (const author of metadata.authors) {
    if (!Object.hasOwn(authors, author)) throw new ArticleError('unknownAuthor', 400, { author });
  }

  if (draft.sha) data.lastmod = new Date().toISOString();
  const source = matter.stringify(draft.body, data).replace(/\r\n/g, '\n');
  if (Buffer.byteLength(source) > articleSizeLimit) throw new ArticleError('sizeLimit');
  await validateMdx(source);

  if (!draft.sha && (await listArticleFiles()).some((file) => file.slug.toLowerCase() === slug.toLowerCase())) {
    throw new ArticleError('duplicateSlug', 409);
  }
  // GitHub requires the original blob SHA for edits and rejects overwrites without it.
  const response = await github(githubFilePath(slug), {
    method: 'PUT',
    body: JSON.stringify({
      branch,
      message: (isDraft ? 'Save draft: ' : draft.sha ? 'Update article: ' : 'Publish article: ') + slug,
      content: Buffer.from(source).toString('base64'),
      sha: draft.sha ?? undefined,
    }),
  });
  if ([409, 422].includes(response.status) || (response.status === 404 && draft.sha)) {
    throw new ArticleError('saveConflict', 409);
  }
  if (!response.ok) throw new ArticleError('saveFailed', 502);
  const result: { content: { sha: string }; commit?: { html_url?: string } } = await response.json();
  return {
    kind: isDraft ? 'draft' : 'published',
    slug,
    sha: result.content.sha,
    revision: createHash('sha256').update(source).digest('hex'),
    commit: result.commit?.html_url ?? null,
    articleUrl: '/blog/' + slug.split('/').map(encodeURIComponent).join('/'),
  };
}

export async function deleteArticle(input: unknown): Promise<ArticleDeletion> {
  const { slug, sha } = deleteInput.parse(input);
  const response = await github(githubFilePath(slug), {
    method: 'DELETE',
    body: JSON.stringify({ branch, sha, message: 'Delete article: ' + slug }),
  });
  if ([404, 409, 422].includes(response.status)) {
    throw new ArticleError('deleteConflict', 409);
  }
  if (!response.ok) throw new ArticleError('deleteFailed', 502);
  const result: { commit?: { html_url?: string } } = await response.json();
  return { kind: 'deleted', slug, revision: 'deleted', commit: result.commit?.html_url ?? null };
}
