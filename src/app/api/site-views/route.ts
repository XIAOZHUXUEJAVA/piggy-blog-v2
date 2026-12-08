import type { NextRequest } from 'next/server';
import { siteViewPages } from '@/data/site-views';
import { recordPageView, viewResponse } from '@/data/site-views-server';

export async function POST(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path');
  if (!path || !siteViewPages.includes(path)) return viewResponse({ error: 'Page not found' }, 404);

  return recordPageView(request, { path });
}
