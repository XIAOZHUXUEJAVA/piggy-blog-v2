import { useTranslations } from 'next-intl';
import type { ArticleLayoutProps } from './PostLayout';
import Image from '@/components/ui/Image';
import Link from '@/components/ui/Link';
import PageTitle from '@/components/ui/PageTitle';
import SectionContainer from '@/components/ui/SectionContainer';
import ArticleViewCount from '@/components/blog/ArticleViewCount';
import ArticleComments from '@/components/blog/ArticleComments';

export default function PostMinimal({ content, next, prev, children }: ArticleLayoutProps) {
  const t = useTranslations('Post');
  const { title, images, slug } = content;
  const displayImage = (typeof images === 'string' ? images : images?.[0]) ?? 'https://picsum.photos/seed/picsum/800/400';

  return (
    <SectionContainer size="article">
      <article className="paper-reading">
        <div>
          <div className="space-y-1 pb-10 text-center">
            <div className="w-full">
              <div className="relative aspect-[2/1] w-full">
                <Image src={displayImage} alt={title} fill className="object-cover" />
              </div>
            </div>
            <div className="relative pt-10">
              <PageTitle>{title}</PageTitle>
              <dl className="text-xs leading-6 text-paper-muted sm:text-sm">
                <ArticleViewCount key={slug} slug={slug} />
              </dl>
            </div>
          </div>
          <div className="prose mx-auto max-w-3xl py-4">{children}</div>
          <ArticleComments key={slug} slug={slug} />
          <footer>
            <div className="flex flex-col text-sm font-medium sm:flex-row sm:justify-between sm:text-base">
              {prev && (
                <div className="pt-4 xl:pt-8">
                  <Link
                    href={prev.href}
                    className="text-primary-500 hover:text-primary-600"
                    aria-label={t('previousPost', { title: prev.title })}
                  >
                    &larr; {prev.title}
                  </Link>
                </div>
              )}
              {next && (
                <div className="pt-4 xl:pt-8">
                  <Link
                    href={next.href}
                    className="text-primary-500 hover:text-primary-600"
                    aria-label={t('nextPost', { title: next.title })}
                  >
                    {next.title} &rarr;
                  </Link>
                </div>
              )}
            </div>
          </footer>
        </div>
      </article>
    </SectionContainer>
  );
}
