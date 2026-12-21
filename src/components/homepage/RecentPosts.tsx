'use client';

import { useState } from 'react';
import type { PostSummary } from '@/data/published-content';
import { FileText, Folder } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from '@/components/ui/Link';
import { TypingAnimation } from '@/components/ui/typing-animation';
import { tagPath } from '@/utils/article-paths';
import { formatPostDate } from '@/utils/formatDate';
import terminal from './HomeTerminal.module.css';
import styles from './RecentPosts.module.css';

const recentPostLimit = 5;

export default function RecentPosts({ posts, topics }: { posts: PostSummary[]; topics: string[] }) {
  const t = useTranslations('Homepage');
  const recentPosts = posts.slice(0, recentPostLimit);
  const [postsReady, setPostsReady] = useState(false);
  const [topicsReady, setTopicsReady] = useState(false);

  return (
    <div className={styles.recentSection}>
      <section className={styles.terminalPane} aria-labelledby="recent-posts-title">
        <header className={terminal.terminalHeading}>
          <div className={terminal.terminalTitle}>
            <h2 id="recent-posts-title">
              <span className="sr-only">{t('recentPosts')}</span>
              <code className={terminal.command} aria-hidden="true">
                <span>$ </span>
                <TypingAnimation duration={40} delay={200} onComplete={() => setPostsReady(true)}>
                  {`ls -1t ~/blog | head -n ${recentPostLimit}`}
                </TypingAnimation>
              </code>
            </h2>
            <Link href="/archive" className={terminal.archiveLink} data-ready={postsReady} aria-hidden={!postsReady}>
              {t('discoverAllPosts')} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </header>
        <div className={terminal.terminalOutput} data-ready={postsReady} aria-hidden={!postsReady}>
          <p className={terminal.outputPath}>~/blog</p>
          {recentPosts.length > 0 ? (
            <ol className={styles.recentList} role="list">
              {recentPosts.map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`} className={styles.recentRow}>
                    <FileText size={15} aria-hidden="true" />
                    <span className={styles.rowTitle}>{post.title}</span>
                    <time className={styles.rowDate} dateTime={post.date}>
                      {formatPostDate(post.date)}
                    </time>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.emptyState}>{t('noPostsFound')}</p>
          )}
        </div>
      </section>

      <nav className={styles.terminalPane} aria-labelledby="home-topics-title">
        <header className={terminal.terminalHeading}>
          <div className={terminal.terminalTitle}>
            <h2 id="home-topics-title">
              <span className="sr-only">{t('browseTopics')}</span>
              <code className={terminal.command} aria-hidden="true">
                <span>$ </span>
                <TypingAnimation duration={60} delay={350} onComplete={() => setTopicsReady(true)}>
                  {'ls -F ~/tags'}
                </TypingAnimation>
              </code>
            </h2>
            <Link href="/archive" className={terminal.archiveLink} data-ready={topicsReady} aria-hidden={!topicsReady}>
              {t('discoverAllTags')} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </header>
        <div className={terminal.terminalOutput} data-ready={topicsReady} aria-hidden={!topicsReady}>
          <p className={terminal.outputPath}>~/tags</p>
          {topics.length > 0 ? (
            <ul className={styles.topicLinks} role="list">
              {topics.map((tag) => (
                <li key={tag}>
                  <Link href={tagPath(tag)} className={styles.topicLink}>
                    <Folder size={15} aria-hidden="true" />
                    <span>
                      {tag}
                      <span aria-hidden="true">/</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyState}>{t('noTopicsFound')}</p>
          )}
        </div>
      </nav>
    </div>
  );
}
