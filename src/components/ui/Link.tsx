import type { AnchorHTMLAttributes } from 'react';
import { useLocale } from 'next-intl';
import { getPathname, Link as NextLink } from '@/i18n/navigation';

export default function Link({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const locale = useLocale();

  if (href === '/' || href === '/archive' || href === '/projects' || href === '/career' || href === '/about' || href === '/photos'
      || href?.startsWith('/blog/') || (href && /^\/tags\/[^/]+$/.test(href))) {
    return <NextLink href={href} {...props} />;
  }

  if (href?.startsWith('/') && !href.startsWith('//')) {
    return <a href={getPathname({ href, locale })} {...props} />;
  }

  if (href?.startsWith('#')) return <a href={href} {...props} />;

  return <a href={href} target="_blank" rel="noopener noreferrer" {...props} />;
}
