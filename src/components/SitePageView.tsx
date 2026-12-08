'use client';

import { usePageView } from '@/hooks/use-page-view';
import { usePathname } from '@/i18n/navigation';

export default function SitePageView({ paths }: { paths: string[] }) {
  const path = usePathname();
  const endpoint = paths.includes(path)
    ? `/api/site-views?${new URLSearchParams({ path })}`
    : null;
  usePageView(endpoint, false);
  return null;
}
