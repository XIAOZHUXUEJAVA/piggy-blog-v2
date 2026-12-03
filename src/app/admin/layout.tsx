import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import NextLink from 'next/link';
import { ArrowLeft } from 'lucide-react';
import 'katex/dist/katex.css';
import PiggyLogo from '@/components/header/PiggyLogo';
import PaperDocument from '../PaperDocument';
import AdminAppearance from './AdminAppearance';
import styles from './Admin.module.css';

export const metadata: Metadata = {
  title: '文章管理 · Piggy Blog',
  icons: { icon: '/static/favicons/tennis-racquet.png' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <PaperDocument lang="zh-CN">
      <header className="paper-header sticky top-0 z-40">
        <div className={`paper-header-shell site-container ${styles.siteHeader}`}>
          <div className={styles.brand}>
            <PiggyLogo className="paper-header-logo fill-paper-ink" />
            <span className="paper-header-brand">PiggyBlog</span>
          </div>
          <div className={styles.headerActions}>
            <NextLink href="/" className={`paper-nav-link ${styles.backLink}`}>
              <ArrowLeft size={16} aria-hidden="true" />
              返回博客
            </NextLink>
            <AdminAppearance />
          </div>
        </div>
      </header>
      <main className={`site-container ${styles.main}`}>{children}</main>
    </PaperDocument>
  );
}
