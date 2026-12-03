import { createHash } from 'node:crypto';
import { compile } from '@mdx-js/mdx';
import matter from 'gray-matter';
import rehypeKatex from 'rehype-katex';
import rehypePrism from 'rehype-prism-plus';
import rehypeSlug from 'rehype-slug';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { visit } from 'unist-util-visit';
import { z } from 'zod';
import { articleSchema } from '../../scripts/mdx/article-schema.mjs';
import rehypeArticle from '../../scripts/mdx/rehype-article.mjs';
import remarkArticle from '../../scripts/mdx/remark-article.mjs';
import { githubOwner } from '@/auth';
import {
  articleSizeLimit, type ArticleDeletion, type ArticleDraft, type ArticleSave, type RepositoryArticle,
} from './admin-article';
import { articleIndex } from './generated/article-index';
import { authors } from './generated/metadata';

const repoApi = 'https://api.github.com/repos/' + githubOwner + '/piggy-blog-v2';
const branch = 'main';
const articleDirectory = 'src/content/blog/';

export class ArticleError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const slugSchema = z.string().max(200).regex(
  /^[\p{L}\p{N}][\p{L}\p{N}_-]*(?:\/[\p{L}\p{N}][\p{L}\p{N}_-]*)*$/u,
  '文章路径只能使用文字、数字、下划线、连字符和目录分隔符。',
);
const shaSchema = z.string().regex(/^[a-f0-9]{40}$/);
const saveInput = z.object({
  action: z.enum(['publish', 'saveDraft']),
  slug: slugSchema,
  sha: shaSchema.nullable(),
  title: z.string().trim().min(1, '请输入标题。').max(200),
  date: z.string().trim().min(1, '请输入发布日期。'),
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
    throw new ArticleError('文章开头的 YAML 信息格式有误。');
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
  if (!token) throw new ArticleError('Netlify 尚未配置博客发文凭据。', 503);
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
  throw new ArticleError('GitHub 请求失败，请检查发文 Token 的有效期和仓库权限。', 502);
}

function githubFilePath(slug: string) {
  return '/contents/' + articleDirectory + slug.split('/').map(encodeURIComponent).join('/') + '.mdx';
}

async function listArticleFiles() {
  const response = await github('/git/trees/' + branch + '?recursive=1');
  if (!response.ok) throw new ArticleError('无法读取博客仓库的 main 分支。', 502);
  const data: { truncated?: boolean; tree: { path: string; type: string; sha: string; size?: number }[] } = await response.json();
  if (data.truncated) throw new ArticleError('GitHub 传回的文章列表不完整。', 502);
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
      if (!response.ok) throw new ArticleError('无法读取 GitHub 文章状态，请重试。', 502);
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

async function fetchArticle(slug: string) {
  const response = await github(githubFilePath(slug) + '?ref=' + branch);
  if (response.status === 404) return null;
  if (!response.ok) throw new ArticleError('无法从 GitHub 读取文章。', 502);
  const file: { content: string; sha: string; encoding: string; size: number } = await response.json();
  if (file.size > articleSizeLimit || file.encoding !== 'base64') {
    throw new ArticleError('文章大于 256 KB，网页编辑器无法打开。');
  }
  return { source: Buffer.from(file.content, 'base64').toString('utf8'), sha: file.sha };
}

export async function loadArticle(slug: string) {
  const path = slugSchema.parse(slug);
  const file = await fetchArticle(path);
  if (!file) throw new ArticleError('找不到这篇文章。', 404);
  const { editor, isDraft } = readArticle(file.source, path, file.sha);
  return { ...editor, isDraft };
}

export function articleDeploymentStatus(slug: string, revision: string) {
  const path = slugSchema.parse(slug);
  const deployed = Object.hasOwn(articleIndex, path) ? articleIndex[path] : undefined;
  const hash = z.union([z.literal('deleted'), z.string().regex(/^[a-f0-9]{64}$/)]).parse(revision);
  const matches = hash === 'deleted' ? !deployed : deployed?.revision === hash;
  return { deployed: matches, published: matches && deployed?.isDraft === false };
}

function rejectExecutableMdx() {
  return (tree: { type: string }) => {
    visit(tree, (node) => {
      if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        const jsx = node as typeof node & { name: string; attributes: unknown[] };
        if (jsx.name === 'br' && jsx.attributes.length === 0) return;
      }
      if (node.type.startsWith('mdx')) {
        throw new Error('网页发布支持 Markdown 和 <br />。请将 JSX 或 JavaScript 表达式放进代码块。');
      }
    });
  };
}

async function validateMdx(source: string) {
  try {
    await compile(source, {
      format: 'mdx',
      remarkPlugins: [remarkFrontmatter, remarkGfm, remarkMath, rejectExecutableMdx, remarkArticle],
      rehypePlugins: [rehypeSlug, rehypeArticle, rehypeKatex, [rehypePrism, { defaultLanguage: 'js', ignoreMissing: true }]],
    });
  } catch (error) {
    throw new ArticleError('正文无法编译。' + (error instanceof Error ? error.message : '请检查 Markdown 格式。'));
  }
}

export async function importArticle(input: unknown) {
  const { filename, source } = importInput.parse(input);
  if (!/\.mdx?$/i.test(filename)) throw new ArticleError('请选择 .md 或 .mdx 文件。');
  const slug = filename.replace(/\.mdx?$/i, '').toLowerCase()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^[-_]+|[-_]+$/g, '');
  return readArticle(source, slug.slice(0, 200), null).editor;
}

export async function saveArticle(input: unknown): Promise<ArticleSave> {
  const draft = saveInput.parse(input);
  const isDraft = draft.action === 'saveDraft';
  if (!isDraft && !draft.body.trim()) throw new ArticleError('请输入文章正文。');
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
    if (!Object.hasOwn(authors, author)) throw new ArticleError('找不到文章作者 ' + author + '。');
  }

  if (draft.sha) data.lastmod = new Date().toISOString();
  const source = matter.stringify(draft.body, data).replace(/\r\n/g, '\n');
  if (Buffer.byteLength(source) > articleSizeLimit) throw new ArticleError('文章大小不能超过 256 KB。');
  await validateMdx(source);

  if (!draft.sha && (await listArticleFiles()).some((file) => file.slug.toLowerCase() === slug.toLowerCase())) {
    throw new ArticleError('这条文章路径已经存在，请换一个路径，或打开旧文章进行修改。', 409);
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
    throw new ArticleError('GitHub 没有接受提交。请重新打开文章确认版本，或检查 main 分支的写入权限。', 409);
  }
  if (!response.ok) throw new ArticleError('无法提交文章，请检查 GitHub 仓库权限。', 502);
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
    throw new ArticleError('无法删除此版本。请重新打开文章确认版本，或检查 main 分支的写入权限。', 409);
  }
  if (!response.ok) throw new ArticleError('无法删除文章，请检查 GitHub 仓库权限。', 502);
  const result: { commit?: { html_url?: string } } = await response.json();
  return { kind: 'deleted', slug, revision: 'deleted', commit: result.commit?.html_url ?? null };
}
