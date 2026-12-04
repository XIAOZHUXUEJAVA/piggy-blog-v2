'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import GitHubIcon from '@/components/ui/GitHubIcon';
import { githubUsername, type GitHubActivityData } from '@/data/github-activity';
import siteMetadata from '@/data/siteMetadata';
import { animateGitHubActivitySnake } from './github-activity-snake';
import styles from './GitHubActivity.module.css';

const levels = [0, 1, 2, 3, 4];
const labeledWeekdays = [1, 3, 5];

export default function GitHubActivity() {
  const t = useTranslations('Homepage.githubActivity');
  const format = useFormatter();
  const [activity, setActivity] = useState<GitHubActivityData | 'unavailable' | null>(null);
  const [snakePaused, setSnakePaused] = useState(false);
  const section = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const heatmap = useRef<HTMLDivElement>(null);
  const snakeLayer = useRef<HTMLDivElement>(null);
  const snake = useRef<ReturnType<typeof animateGitHubActivitySnake>>(undefined);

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
    if (!activity || activity === 'unavailable' || !scroll.current || !heatmap.current || !snakeLayer.current) return;
    scroll.current.scrollLeft = scroll.current.scrollWidth;
    snake.current = animateGitHubActivitySnake(scroll.current, heatmap.current, snakeLayer.current);
    return () => {
      snake.current?.stop();
      snake.current = undefined;
    };
  }, [activity]);

  const snakeAction = t(snakePaused ? 'playSnake' : 'pauseSnake');
  const weekCount = activity && activity !== 'unavailable' ? activity.weeks.length : undefined;

  return (
    <section
      ref={section}
      className={styles.section}
      style={{ '--weeks': weekCount } as CSSProperties}
      aria-labelledby="github-activity-title"
    >
      <header className={styles.header}>
        <h2 id="github-activity-title" className={styles.heading}>
          <a href={siteMetadata.github}>
            <GitHubIcon size={16} aria-hidden="true" />
            GitHub · @{githubUsername}
          </a>
        </h2>
        {activity && activity !== 'unavailable' && activity.total > 0 && (
          <button
            type="button"
            className={styles.snakeToggle}
            aria-label={snakeAction}
            title={snakeAction}
            onClick={() => {
              snake.current?.setPaused(!snakePaused);
              setSnakePaused(!snakePaused);
            }}
          >
            {snakePaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
          </button>
        )}
      </header>
      {activity === null ? (
        <div className={styles.placeholder} role="status">
          <span className="sr-only">{t('loading')}</span>
        </div>
      ) : activity === 'unavailable' ? (
        <p className={styles.unavailable} role="status">{t('unavailable')}</p>
      ) : (
        <>
          <div className={styles.calendar}>
            <div className={styles.weekdays} aria-hidden="true">
              {labeledWeekdays.map((weekday) => (
                <span key={weekday} style={{ gridRow: weekday + 2 }}>
                  {format.dateTime(new Date(Date.UTC(2024, 0, weekday)), { weekday: 'short', timeZone: 'UTC' })}
                </span>
              ))}
            </div>
            <div ref={scroll} className={styles.scroll} role="region" aria-label={t('calendar')} tabIndex={0}>
              <div ref={heatmap} className={styles.heatmap} role="img" aria-label={t('heatmap', { weeks: activity.weeks.length, total: activity.total })}>
                {activity.weeks.map((week) => {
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
          </div>
          <div className={styles.summary}>
            <dl className={styles.stats}>
              {(['total', 'streak', 'publicRepos'] as const).map((key) => (
                <div key={key}>
                  <dt>{t(key)}</dt>
                  <dd>{format.number(activity[key])}</dd>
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
        </>
      )}
    </section>
  );
}
