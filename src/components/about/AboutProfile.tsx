import Image from 'next/image';
import type { CSSProperties } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import GitHubIcon from '@/components/ui/GitHubIcon';
import type { AuthorSummary } from '@/data/published-content';
import { Link } from '@/i18n/navigation';
import { AsciiCover, FastfetchTerminal, LocalTime, TerminalCommand } from './AboutTerminalLive';
import pageStyles from './AboutPage.module.css';
import styles from './AboutProfile.module.css';
import terminal from './AboutTerminal.module.css';
import AboutMotion from './AboutMotion';
import AboutShowcase from './AboutShowcase';

const ASCII_PIG = String.raw`       ,--.      ,--.
      /    \____/    \
     |   ,-.    ,-.   |
     |  ( o )  ( o )  |
     |   '-'    '-'   |
     |     ,----.     |
     |    ( o  o )    |
     |     '----'     |
      \              /
       '.          .'
         '--------'`;

interface AboutProfileProps {
  author: AuthorSummary;
  postCount: number;
}

export default async function AboutProfile({ author, postCount }: AboutProfileProps) {
  const t = await getTranslations('AboutProfile');
  const details = [
    { label: t('roleLabel'), value: t('role') },
    { label: t('focusLabel'), value: 'Java · TypeScript · AI' },
    { label: t('stackLabel'), value: 'Spring Boot · React · Next.js' },
    { label: t('locationLabel'), value: t('location') },
    { label: t('timeLabel'), value: <LocalTime /> },
    { label: t('writingLabel'), value: t('writing') },
    {
      label: t('postsLabel'),
      value: (
        <Link href="/archive" className={terminal.inlineLink}>
          {t('postsCount', { count: postCount })}
        </Link>
      ),
    },
  ];

  return (
    <AboutMotion className={pageStyles.about} showcase={<AboutShowcase />}>
      <div className={styles.terminalStage} data-terminal-stage>
        <div className={styles.window} data-terminal-surface aria-labelledby="profile-name">
          <div className={styles.titleBar} aria-hidden="true">
            <span className={styles.windowControls}>
              <span />
              <span />
              <span />
            </span>
            <span className={styles.windowTitle}>piggy@blog: ~/about</span>
            <span className={styles.shell}>zsh</span>
          </div>

          <div className={styles.windowBody}>
            <aside className={styles.profile} aria-label={t('contactLabel')}>
              <div className={styles.avatarFrame}>
                <Image
                  src={author.avatar || '/static/images/my-avatar.jpg'}
                  alt={t('avatarAlt', { name: author.name })}
                  width={160}
                  height={160}
                  sizes="(max-width: 639px) 88px, 160px"
                  className={styles.avatar}
                  preload
                />
              </div>
              <p className={styles.handle}>@piggy</p>
              <p className={styles.profileNote}>{t('profileNote')}</p>

              <div className={styles.socials}>
                {author.github && (
                  <a
                    href={author.github}
                    className={styles.socialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('githubLabel')}
                  >
                    <GitHubIcon size={18} strokeWidth={1.6} aria-hidden="true" />
                    <span className="paper-icon-tooltip" aria-hidden="true">GitHub</span>
                  </a>
                )}
                {author.email && (
                  <a
                    href={`mailto:${author.email}`}
                    className={styles.socialLink}
                    aria-label={t('emailLabel')}
                  >
                    <Mail size={18} strokeWidth={1.6} aria-hidden="true" />
                    <span className="paper-icon-tooltip" aria-hidden="true">{t('emailLabel')}</span>
                  </a>
                )}
              </div>

              <Link href="/archive" className={styles.readLink}>
                {t('readPosts')}
                <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            </aside>

            <FastfetchTerminal>
              <div className={terminal.fetchRow}>
                <div className={terminal.fetchMain}>
                  <div className={terminal.identity}>
                    <h2 id="profile-name" className={terminal.name}>
                      {author.name}
                      <span className={terminal.nameDot}>.</span>
                    </h2>
                    <p className={terminal.tagline}>{t('tagline')}</p>
                  </div>

                  <dl className={terminal.details}>
                    {details.map(({ label, value }, index) => (
                      <div
                        className={terminal.detail}
                        key={label}
                        style={{ '--fetch-delay': `${170 + index * 70}ms` } as CSSProperties}
                      >
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div
                    className={terminal.palette}
                    style={{ '--fetch-delay': `${170 + details.length * 70}ms` } as CSSProperties}
                    aria-hidden="true"
                  >
                    {Array.from({ length: 8 }, (_, index) => (
                      <span key={index} />
                    ))}
                  </div>
                </div>

                <div className={terminal.asciiWrap} aria-hidden="true">
                  <pre className={terminal.asciiArt}>{ASCII_PIG}</pre>
                  <AsciiCover />
                </div>
              </div>

              <div
                className={terminal.fetchPrompt}
                style={{ '--fetch-delay': `${170 + details.length * 70 + 450}ms` } as CSSProperties}
              >
                <TerminalCommand />
              </div>
            </FastfetchTerminal>
          </div>
        </div>
        <div className={styles.windowCaption}>
          <span>FASTFETCH / PIGGY OS</span>
        </div>
      </div>
    </AboutMotion>
  );
}
