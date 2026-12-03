import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const localize = createMiddleware(routing);
const adminPaths = ['/admin', '/zh/admin', '/en/admin'];

export default function proxy(request: NextRequest) {
  const localized = localize(request);
  const { pathname } = request.nextUrl;
  if (!adminPaths.includes(pathname) || localized.headers.has('location')) return localized;

  // Keep the admin's document layout separate while using the blog's public locale URLs.
  const destination = request.nextUrl.clone();
  destination.pathname = pathname === '/en/admin' ? '/admin/en' : '/admin/zh';
  const rewritten = NextResponse.rewrite(destination);
  for (const cookie of localized.cookies.getAll()) rewritten.cookies.set(cookie);
  return rewritten;
}

export const config = {
  matcher: ['/admin', '/((?!api|admin(?:/|$)|_next|_vercel|.*\\..*).*)'],
};
