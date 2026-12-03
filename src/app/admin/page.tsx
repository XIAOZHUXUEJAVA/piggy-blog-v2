import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { isBlogAdmin, signIn, signOut } from '@/auth';
import ArticleEditor from './ArticleEditor';

export default function AdminPage({ searchParams }: PageProps<'/admin'>) {
  return (
    <>
      <header className="mb-6 flex items-center justify-between gap-4 border-b pb-3">
        <h1 className="text-2xl font-semibold">文章管理</h1>
        <Link href="/" className="underline">返回博客</Link>
      </header>
      <Suspense fallback={<p>正在检查登录状态…</p>}>
        <AdminContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AdminContent({ searchParams }: Pick<PageProps<'/admin'>, 'searchParams'>) {
  await connection();
  if (!process.env.AUTH_SECRET || !process.env.AUTH_GITHUB_ID || !process.env.AUTH_GITHUB_SECRET) {
    return <p>GitHub 登录尚未配置。请在 Netlify 填写登录环境变量后重新部署。</p>;
  }
  if (!(await isBlogAdmin())) {
    const { error } = await searchParams;
    return (
      <form action={async () => {
        'use server';
        await signIn('github', { redirectTo: '/admin' });
      }} className="space-y-3">
        {error && (
          <p role="alert">
            {error === 'AccessDenied'
              ? '此 GitHub 账号没有后台权限，请使用博客仓库所属的账号重试。'
              : 'GitHub 登录未完成，请重试。如果仍然失败，请查看服务端的登录日志。'}
          </p>
        )}
        <button className="rounded bg-neutral-900 px-4 py-2 text-white">用 GitHub 登录</button>
      </form>
    );
  }

  return (
    <>
      <form action={async () => {
        'use server';
        await signOut({ redirectTo: '/admin' });
      }} className="mb-4 text-right">
        <button className="underline">退出登录</button>
      </form>
      <ArticleEditor />
    </>
  );
}
