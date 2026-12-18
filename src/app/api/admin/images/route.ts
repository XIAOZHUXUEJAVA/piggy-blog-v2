import type { NextRequest } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { isBlogAdmin } from '@/auth';
import { ArticleError, articleImageSizeLimit, uploadArticleImage } from '@/data/admin-article-server';
import { routing } from '@/i18n/routing';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function failed(request: NextRequest, error: unknown) {
  const language = request.headers.get('accept-language');
  const locale = hasLocale(routing.locales, language) ? language : routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'Admin.errors' });
  if (error instanceof ArticleError) return json({ error: t(error.key, error.values) }, error.status);
  return json({ error: t('imageUploadFailed') }, 502);
}

export async function POST(request: NextRequest) {
  if (!(await isBlogAdmin())) return failed(request, new ArticleError('notSignedIn', 401));
  const origin = process.env.AUTH_URL ? new URL(process.env.AUTH_URL).origin : request.nextUrl.origin;
  if (request.headers.get('origin') !== origin) return failed(request, new ArticleError('invalidOrigin', 403));

  try {
    const form = await request.formData();
    const slug = form.get('slug');
    const file = form.get('file');
    if (!(file instanceof File)) throw new ArticleError('imageUploadFailed');
    if (file.size > articleImageSizeLimit) throw new ArticleError('imageTooLarge');
    return json(await uploadArticleImage(typeof slug === 'string' ? slug : '', file));
  } catch (error) {
    return failed(request, error);
  }
}
