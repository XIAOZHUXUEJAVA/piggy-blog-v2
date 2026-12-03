import { Suspense, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, LogOut } from 'lucide-react';
import { isBlogAdmin, signIn, signOut } from '@/auth';
import GitHubIcon from '@/components/ui/GitHubIcon';
import PageHeader from '@/components/ui/PageHeader';
import { getPathname } from '@/i18n/navigation';
import { routing, type SiteLocale } from '@/i18n/routing';
import ArticleEditor from '../ArticleEditor';
import styles from '../Admin.module.css';

type Props = PageProps<'/admin/[locale]'>;

export default async function AdminPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Admin' });
  return (
    <Suspense fallback={
      <AccessSheet title={t('title')}>
        <p className={styles.description} role="status">{t('checkingLogin')}</p>
      </AccessSheet>
    }>
      <AdminContent locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}

function AccessSheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.access}>
      <PageHeader path="~/admin" />
      <section className={`paper-reading post-article ${styles.loginSheet}`}>
        <div className={styles.loginMark}>
          <GitHubIcon size={24} aria-hidden="true" />
        </div>
        <h1 className="post-title">{title}</h1>
        {children}
      </section>
    </div>
  );
}

async function AdminContent({ locale, searchParams }: { locale: SiteLocale; searchParams: Props['searchParams'] }) {
  await connection();
  const t = await getTranslations({ locale, namespace: 'Admin' });
  const adminPath = getPathname({ href: '/admin', locale });
  const configured = Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
  if (!configured || !(await isBlogAdmin())) {
    const { error } = configured ? await searchParams : {};

    return (
      <AccessSheet title={t('title')}>
        <p className={styles.description}>
          {t('signInDescription')}
        </p>
        <div className={styles.loginActions}>
          {configured ? (
            <form action={async () => {
              'use server';
              await signIn('github', { redirectTo: adminPath });
            }}>
              {error && (
                <p role="alert" className={styles.notice}>
                  {t(error === 'AccessDenied' ? 'accessDenied' : 'signInFailed')}
                </p>
              )}
              <button type="submit" className={`paper-button ${styles.primary}`}>
                {t('signIn')}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <p className={styles.notice}>
              {t('signInNotConfigured')}
            </p>
          )}
        </div>
      </AccessSheet>
    );
  }

  return (
    <>
      <div className={styles.editorHeading}>
        <div className={styles.headingText}>
          <PageHeader path="~/admin" />
          <h1 className="post-title">{t('title')}</h1>
        </div>
        <form action={async () => {
          'use server';
          await signOut({ redirectTo: adminPath });
        }}>
          <button type="submit" className={`paper-button ${styles.signOut}`}>
            <LogOut size={15} aria-hidden="true" />
            {t('signOut')}
          </button>
        </form>
      </div>
      <ArticleEditor />
    </>
  );
}
