import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { ZodError } from 'zod';
import { isBlogAdmin } from '@/auth';
import { articleSizeLimit } from '@/data/admin-article';
import {
  ArticleError, articleDeploymentStatus, deleteArticle, importArticle, listRepositoryArticles, loadArticle, saveArticle,
} from '@/data/admin-article-server';
import { routing } from '@/i18n/routing';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function failed(request: NextRequest, error: unknown) {
  const language = request.headers.get('accept-language');
  const locale = hasLocale(routing.locales, language) ? language : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'Admin' });
  if (error instanceof ArticleError) return json({ error: t(`errors.${error.key}`, error.values) }, error.status);
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    const [field] = issue.path;
    if (field === 'slug') return json({ error: t('errors.invalidSlug') }, 400);
    const fields = ['title', 'date', 'tags', 'summary', 'body'] as const;
    const label = fields.find((name) => name === field);
    const message = label ? t(`editor.${label}`) : issue.path.join('.');
    return json({ error: message ? t('errors.invalidField', { field: message }) : t('errors.invalidJson') }, 400);
  }
  if (error instanceof SyntaxError) return json({ error: t('errors.invalidJson') }, 400);
  return json({ error: t('errors.requestFailed') }, 502);
}

export async function GET(request: NextRequest) {
  if (!(await isBlogAdmin())) return failed(request, new ArticleError('notSignedIn', 401));
  const slug = request.nextUrl.searchParams.get('slug');
  const revision = request.nextUrl.searchParams.get('revision');
  try {
    if (slug && revision) return json(await articleDeploymentStatus(slug, revision, request.nextUrl.searchParams.get('sha')));
    if (slug) return json(await loadArticle(slug));
    return json(await listRepositoryArticles());
  } catch (error) {
    return failed(request, error);
  }
}

export async function POST(request: NextRequest) {
  if (!(await isBlogAdmin())) return failed(request, new ArticleError('notSignedIn', 401));
  const origin = process.env.AUTH_URL ? new URL(process.env.AUTH_URL).origin : request.nextUrl.origin;
  if (request.headers.get('origin') !== origin) return failed(request, new ArticleError('invalidOrigin', 403));
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return failed(request, new ArticleError('jsonRequired', 415));
  }
  try {
    const body = await request.text();
    // JSON escaping can grow the request beyond the original file size.
    if (Buffer.byteLength(body) > 6 * articleSizeLimit + 4096) {
      return failed(request, new ArticleError('sizeLimit', 413));
    }
    const input: unknown = JSON.parse(body);
    if (input && typeof input === 'object' && 'action' in input) {
      if (input.action === 'import') return json(await importArticle(input));
      if (input.action === 'publish' || input.action === 'saveDraft') return json(await saveArticle(input));
      if (input.action === 'delete') return json(await deleteArticle(input));
    }
    return failed(request, new ArticleError('invalidAction'));
  } catch (error) {
    return failed(request, error);
  }
}
