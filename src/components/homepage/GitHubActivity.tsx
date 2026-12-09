'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import GitHubIcon from '@/components/ui/GitHubIcon';
import { githubActivityWeeks, githubUsername, type GitHubActivityData } from '@/data/github-activity';
import siteMetadata from '@/data/siteMetadata';
import { animateGitHubActivitySnake } from './github-activity-snake';
import styles from './GitHubActivity.module.css';
import paperStyles from './PaperSurface.module.css';

const levels = [0, 1, 2, 3, 4];
const labeledWeekdays = [1, 3, 5];
const minCellSizeRem = 0.5625;

export default function GitHubActivity() {
  const t = useTranslations('Homepage.githubActivity');
  const format = useFormatter();
  const [activity, setActivity] = useState<GitHubActivityData | 'unavailable' | null>(null);
  const [weekCapacity, setWeekCapacity] = useState<number>();
  const [snakePaused, setSnakePaused] = useState(false);
  const section = useRef<HTMLElement>(null);
  const heatmap = useRef<HTMLDivElement>(null);
  const snakeLayer = useRef<HTMLDivElement>(null);
  const data = activity === 'unavailable' ? null : activity;
  const weeks = data && weekCapacity ? data.weeks.slice(-weekCapacity) : [];
  const weekCount = weeks.length;
  const total = weeks.flat().reduce((sum, day) => sum + day.count, 0);
  const hasVisibleActivity = total > 0;

  useEffect(() => {
    const element = heatmap.current;
    if (!element) return;

    const observer = new ResizeObserver(([{ contentRect }]) => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const gap = parseFloat(getComputedStyle(element).columnGap);
      const capacity = Math.floor((contentRect.width + gap) / (minCellSizeRem * rem + gap));
      setWeekCapacity(Math.max(1, Math.min(capacity, githubActivityWeeks)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = section.current;
    if (!element) return;

    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/github/activity', { signal: controller.signal });
        if (!response.ok) throw new Error('GitHub activity unavailable');
        const data: GitHubActivityData = await response.json();
        if (!controller.signal.aborted) setActivity(data);
      } catch {
        if (!controller.signal.aborted) setActivity('unavailable');
      }
    }

    if (!('IntersectionObserver' in window)) {
      void load();
      return () => controller.abort();
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      observer.disconnect();
      void load();
    }, { rootMargin: '200px' });
    observer.observe(element);

    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!hasVisibleActivity || snakePaused || !heatmap.current || !snakeLayer.current) return;
    return animateGitHubActivitySnake(heatmap.current, snakeLayer.current);
  }, [data, hasVisibleActivity, snakePaused, weekCount]);

  const snakeAction = t(snakePaused ? 'playSnake' : 'pauseSnake');

  return (
    <section
      ref={section}
      className={styles.section}
      style={{
        '--weeks': weekCount || weekCapacity || githubActivityWeeks,
        '--min-cell-size': `${minCellSizeRem}rem`,
      } as CSSProperties}
      aria-labelledby="github-activity-title"
    >
      <header className={styles.header}>
        <h2 id="github-activity-title" className={styles.heading}>
          <a href={siteMetadata.github}>
            <GitHubIcon size={16} aria-hidden="true" />
            <span className={paperStyles.handwrittenUnderline}>GitHub · @{githubUsername}</span>
          </a>
        </h2>
        {hasVisibleActivity && (
          <button
            type="button"
            className={styles.snakeToggle}
            aria-label={snakeAction}
            onClick={() => setSnakePaused(!snakePaused)}
          >
            <span data-playback-icon={snakePaused ? 'play' : 'pause'} aria-hidden="true" />
            <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
              {snakeAction}
            </span>
          </button>
        )}
      </header>
      <div className={styles.body} data-ready={Boolean(data && weekCapacity)}>
        {activity === null && (
          <div className={styles.placeholder} role="status">
            <span className="sr-only">{t('loading')}</span>
          </div>
        )}
        {activity === 'unavailable' && (
          <p className={styles.unavailable} role="status">{t('unavailable')}</p>
        )}
        <div className={styles.calendar}>
          <div className={styles.weekdays} aria-hidden="true">
            {labeledWeekdays.map((weekday) => (
              <span key={weekday} style={{ gridRow: weekday + 2 }}>
                {format.dateTime(new Date(Date.UTC(2024, 0, weekday)), { weekday: 'short', timeZone: 'UTC' })}
              </span>
            ))}
          </div>
          <div ref={heatmap} className={styles.heatmap} role="img" aria-label={weekCount ? t('heatmap', { weeks: weekCount, total }) : undefined}>
            {weeks.map((week) => {
              const monthStart = week.find(({ date }) => date.endsWith('-01'));
              return (
                <div key={week[0].date} className={styles.week} data-snake-week="" aria-hidden="true">
                  {monthStart && (
                    <span className={styles.month}>
                      {format.dateTime(new Date(monthStart.date), { month: 'short', timeZone: 'UTC' })}
                    </span>
                  )}
                  {week.map((day) => (
                    <span
                      key={day.date}
                      className={styles.cell}
                      data-level={day.level}
                      data-snake-row={day.weekday}
                      style={{ gridRow: day.weekday + 2 }}
                      title={t('day', {
                        date: format.dateTime(new Date(day.date), { dateStyle: 'medium', timeZone: 'UTC' }),
                        count: day.count,
                      })}
                    />
                  ))}
                </div>
              );
            })}
            <div ref={snakeLayer} className={styles.snakeLayer} aria-hidden="true" hidden />
          </div>
        </div>
        <div className={styles.summary}>
          <dl className={styles.stats}>
            {(['total', 'streak', 'publicRepos'] as const).map((key) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd>{format.number(key === 'total' ? total : data?.[key] ?? 0)}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.legend} aria-hidden="true">
            {t('less')}
            <span className={styles.swatches}>
              {levels.map((level) => <span key={level} className={styles.cell} data-level={level} />)}
            </span>
            {t('more')}
          </div>
        </div>
      </div>
    </section>
  );
}
