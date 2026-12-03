import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@/css/tailwind.css';
import 'katex/dist/katex.css';

export const metadata: Metadata = {
  title: '文章管理 · Piggy Blog',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-white font-sans text-neutral-900">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">{children}</main>
      </body>
    </html>
  );
}
