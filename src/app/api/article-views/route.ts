import type { NextRequest } from 'next/server';
import { isPublishedArticle, recordPageView, viewResponse } from '@/data/site-views-server';

export async function POST(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('slug');
  if (!isPublishedArticle(slug)) return viewResponse({ error: 'Article not found' }, 404);

  return recordPageView(request, { slug });
}
