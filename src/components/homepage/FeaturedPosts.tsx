'use client';

import { useState } from 'react';
import type { PostSummary } from '@/data/published-content';
import { useTranslations } from 'next-intl';
import Link from '@/components/ui/Link';
import { TypingAnimation } from '@/components/ui/typing-animation';
import PostCard from './PostCard';
import styles from './FeaturedPosts.module.css';
import terminal from './HomeTerminal.module.css';

export default function FeaturedPosts({ posts }: { posts: PostSummary[] }) {
  const t = useTranslations('Homepage');
  const [outputReady, setOutputReady] = useState(false);
  if (!posts.length) return null;

  return (
    <section className={styles.featured} aria-labelledby="featured-posts-title">
      <header className={terminal.terminalHeading}>
        <div className={terminal.terminalTitle}>
          <h2 id="featured-posts-title">
            <span className="sr-only">{t('featuredPosts')}</span>
            <code className={terminal.command} aria-hidden="true">
              <span>$ </span>
              <TypingAnimation duration={60} delay={200} onComplete={() => setOutputReady(true)}>
                {'ls -l ~/featured'}
              </TypingAnimation>
            </code>
          </h2>
          <Link href="/archive" className={terminal.archiveLink} data-ready={outputReady} aria-hidden={!outputReady}>
            {t('discoverAllPosts')} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>
      <div className={terminal.terminalOutput} data-ready={outputReady} aria-hidden={!outputReady}>
        <p className={terminal.outputPath}>~/featured</p>
        <ol className={styles.featuredList} role="list">
          {posts.map((post) => (
            <li key={post.slug}>
              <PostCard post={post} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
