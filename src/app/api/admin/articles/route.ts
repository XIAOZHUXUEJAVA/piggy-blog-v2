import type { NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { isBlogAdmin } from '@/auth';
import { articleSizeLimit } from '@/data/admin-article';
import {
  ArticleError, articleDeploymentStatus, deleteArticle, importArticle, listRepositoryArticles, loadArticle, saveArticle,
} from '@/data/admin-article-server';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function failed(error: unknown) {
  if (error instanceof ArticleError) return json({ error: error.message }, error.status);
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return json({ error: [issue.path.join('.'), issue.message].filter(Boolean).join(' · ') }, 400);
  }
  if (error instanceof SyntaxError) return json({ error: '请求格式有误。' }, 400);
  return json({ error: '暂时无法完成请求，请重试。' }, 502);
}

export async function GET(request: NextRequest) {
  if (!(await isBlogAdmin())) return json({ error: '请先登录文章后台。' }, 401);
  const slug = request.nextUrl.searchParams.get('slug');
  const revision = request.nextUrl.searchParams.get('revision');
  try {
    if (slug && revision) return json(articleDeploymentStatus(slug, revision));
    if (slug) return json(await loadArticle(slug));
    return json(await listRepositoryArticles());
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: NextRequest) {
  if (!(await isBlogAdmin())) return json({ error: '请先登录文章后台。' }, 401);
  const origin = process.env.AUTH_URL ? new URL(process.env.AUTH_URL).origin : request.nextUrl.origin;
  if (request.headers.get('origin') !== origin) return json({ error: '请求来源无效。' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return json({ error: '请求必须使用 JSON。' }, 415);
  }
  try {
    const body = await request.text();
    // JSON escaping can grow the request beyond the original file size.
    if (Buffer.byteLength(body) > 6 * articleSizeLimit + 4096) {
      return json({ error: '文章大小不能超过 256 KB。' }, 413);
    }
    const input: unknown = JSON.parse(body);
    if (input && typeof input === 'object' && 'action' in input) {
      if (input.action === 'import') return json(await importArticle(input));
      if (input.action === 'publish' || input.action === 'saveDraft') return json(await saveArticle(input));
      if (input.action === 'delete') return json(await deleteArticle(input));
    }
    return json({ error: '无效的文章操作。' }, 400);
  } catch (error) {
    return failed(error);
  }
}
