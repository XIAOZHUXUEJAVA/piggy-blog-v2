import { Suspense, type ReactNode } from 'react';
import { connection } from 'next/server';
import { ArrowRight, LogOut } from 'lucide-react';
import { isBlogAdmin, signIn, signOut } from '@/auth';
import GitHubIcon from '@/components/ui/GitHubIcon';
import PageHeader from '@/components/ui/PageHeader';
import { posts } from '@/data/published-content';
import ArticleEditor from './ArticleEditor';
import styles from './Admin.module.css';

const articleTitles = posts.map(({ slug, title }) => [slug, title] as const);

export default function AdminPage({ searchParams }: PageProps<'/admin'>) {
  return (
    <Suspense fallback={
      <AccessSheet>
        <p className={styles.description} role="status">正在检查登录状态…</p>
      </AccessSheet>
    }>
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}

function AccessSheet({ children }: { children: ReactNode }) {
  return (
    <div className={styles.access}>
      <PageHeader path="~/admin" />
      <section className={`paper-reading post-article ${styles.loginSheet}`}>
        <div className={styles.loginMark}>
          <GitHubIcon size={24} aria-hidden="true" />
        </div>
        <h1 className="post-title">文章管理</h1>
        {children}
      </section>
    </div>
  );
}

async function AdminContent({ searchParams }: Pick<PageProps<'/admin'>, 'searchParams'>) {
  await connection();
  const configured = Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
  if (!configured || !(await isBlogAdmin())) {
    const { error } = configured ? await searchParams : {};

    return (
      <AccessSheet>
        <p className={styles.description}>
          使用博客仓库所属的 GitHub 账号登录，即可编辑和发布文章。
        </p>
        <div className={styles.loginActions}>
          {configured ? (
            <form action={async () => {
              'use server';
              await signIn('github', { redirectTo: '/admin' });
            }}>
              {error && (
                <p role="alert" className={styles.notice}>
                  {error === 'AccessDenied'
                    ? '此 GitHub 账号没有后台权限，请使用博客仓库所属的账号重试。'
                    : 'GitHub 登录未完成，请重试。如果仍然失败，请查看服务端的登录日志。'}
                </p>
              )}
              <button type="submit" className={`paper-button ${styles.primary}`}>
                用 GitHub 登录
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <p className={styles.notice}>
              GitHub 登录尚未配置。请在 Netlify 填写登录环境变量后重新部署。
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
          <h1 className="post-title">文章管理</h1>
        </div>
        <form action={async () => {
          'use server';
          await signOut({ redirectTo: '/admin' });
        }}>
          <button type="submit" className={`paper-button ${styles.signOut}`}>
            <LogOut size={15} aria-hidden="true" />
            退出登录
          </button>
        </form>
      </div>
      <ArticleEditor articleTitles={articleTitles} />
    </>
  );
}
