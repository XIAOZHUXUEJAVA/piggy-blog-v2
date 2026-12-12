'use client';

import { Children } from 'react';
import Image from 'next/image';
import { Mail, Rss, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { RoughNotation } from 'react-rough-notation';
import type { AuthorSummary } from '@/data/published-content';
import Link from '@/components/ui/Link';
import GitHubIcon from '@/components/ui/GitHubIcon';
import { TypingAnimation } from '@/components/ui/typing-animation';
import siteMetadata from '@/data/siteMetadata';
import styles from './HomeIntro.module.css';
import paperStyles from './PaperSurface.module.css';

export default function HomeIntro({
  author,
  postCount,
  topicCount,
}: {
  author?: AuthorSummary;
  postCount: number;
  topicCount: number;
}) {
  const t = useTranslations('Homepage');
  const github = author?.github || siteMetadata.github;

  return (
    <section className={styles.intro} aria-labelledby="home-intro-title">
      <Link href="/about" className={styles.introAvatarLink} aria-label={t('introAbout')}>
        <Image
          src={author?.avatar || '/static/images/my-avatar.jpg'}
          alt={t('introAvatarAlt', { name: siteMetadata.author })}
          width={96}
          height={96}
          sizes="96px"
          className={styles.introAvatar}
          preload
        />
      </Link>

      <h1 id="home-intro-title" className={styles.introGreeting}>
        {t.rich('introGreeting', {
          name: (chunks) => (
            <span className={styles.introName}>
              <RoughNotation
                type="underline"
                show
                color="var(--paper-accent)"
                strokeWidth={2}
                padding={[0, 0, 4, 0]}
                animationDuration={600}
              >
                <TypingAnimation delay={250} duration={120}>
                  {Children.toArray(chunks).join('')}
                </TypingAnimation>
              </RoughNotation>
            </span>
          ),
        })}
        <span className={styles.introWave} aria-hidden="true">
          👋
        </span>
      </h1>

      <p className={styles.introStatement}>{t('introDescription')}</p>

      <div className={styles.introFooter}>
        <p className={styles.introMotto}>{t('introMotto')}</p>
        <div className={styles.introStats}>
          <Link href="/archive" className={paperStyles.handwrittenUnderline}>{t('articlesCount', { count: postCount })}</Link>
          <span aria-hidden="true">·</span>
          <Link href="/archive" className={paperStyles.handwrittenUnderline}>{t('topicsCount', { count: topicCount })}</Link>
        </div>

        <nav className={styles.introSocials} aria-label={t('introSocials')}>
          <a href={github} target="_blank" rel="noopener noreferrer">
            <GitHubIcon size={18} strokeWidth={1.6} aria-hidden="true" />
            <span className="paper-icon-tooltip">GitHub</span>
          </a>
          {author?.twitter && (
            <a href={author.twitter} target="_blank" rel="noopener noreferrer">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l7.9-9L.8 2h6.5l5.7 6.8L18.9 2Zm-1.1 18h1.7L6.4 3.9H4.6L17.8 20Z" />
              </svg>
              <span className="paper-icon-tooltip">X</span>
            </a>
          )}
          {author?.email && (
            <a href={`mailto:${author.email}`}>
              <Mail size={18} strokeWidth={1.6} aria-hidden="true" />
              <span className="paper-icon-tooltip">{t('introEmail')}</span>
            </a>
          )}
          <a href={`${process.env.BASE_PATH || ''}/feed.xml`}>
            <Rss size={17} strokeWidth={1.6} aria-hidden="true" />
            <span className="paper-icon-tooltip">{t('introRss')}</span>
          </a>
          <Link href="/about">
            <UserRound size={18} strokeWidth={1.6} aria-hidden="true" />
            <span className="paper-icon-tooltip">{t('introAbout')}</span>
          </Link>
        </nav>
      </div>
    </section>
  );
}
