'use client';

import Giscus from '@giscus/react';
import { MessageSquare } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { colorModeChangeEvent } from '@/utils/colorMode';
import { defaultPalette, isPalette, paletteChangeEvent } from '@/utils/palettes';

const repo = 'XIAOZHUXUEJAVA/piggy-blog-v2';
const repoId = process.env.NEXT_PUBLIC_GISCUS_REPO_ID;
const category = process.env.NEXT_PUBLIC_GISCUS_CATEGORY;
const categoryId = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID;

export default function ArticleComments({ slug }: { slug: string }) {
  const t = useTranslations('Post');
  const locale = useLocale();
  const section = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<string>();

  useEffect(() => {
    const element = section.current;
    if (!element) return;

    function updateTheme() {
      const { palette, colorScheme } = document.documentElement.dataset;
      const themePalette = isPalette(palette) ? palette : defaultPalette;
      const suffix = colorScheme === 'dark' ? '-dark' : '';
      const url = new URL(`/giscus/${themePalette}${suffix}/theme.css`, window.location.origin);
      setTheme(url.href);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      updateTheme();
      window.addEventListener(paletteChangeEvent, updateTheme);
      window.addEventListener(colorModeChangeEvent, updateTheme);
    }, { rootMargin: '240px' });
    observer.observe(element);

    return () => {
      observer.disconnect();
      window.removeEventListener(paletteChangeEvent, updateTheme);
      window.removeEventListener(colorModeChangeEvent, updateTheme);
    };
  }, []);

  if (!repoId || !category || !categoryId) return null;

  return (
    <section ref={section} id="comments" className="min-w-0 scroll-mt-24 border-t border-paper-line py-6" aria-labelledby="comments-title">
      <h2 id="comments-title" className="mb-4 flex items-center gap-2 text-base font-semibold">
        <MessageSquare size={16} className="text-paper-accent" aria-hidden="true" />
        {t('comments')}
      </h2>
      {theme && (
        <Giscus
          key={slug}
          repo={repo}
          repoId={repoId}
          category={category}
          categoryId={categoryId}
          mapping="specific"
          term={`/blog/${slug}`}
          strict="1"
          reactionsEnabled="1"
          inputPosition="top"
          lang={locale === 'zh' ? 'zh-CN' : 'en'}
          theme={theme}
        />
      )}
    </section>
  );
}
