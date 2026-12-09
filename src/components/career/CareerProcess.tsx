import type { CSSProperties } from 'react';
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Code2,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GraduationCap,
  Search,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { CareerEntry, CareerLocale } from '@/data/careerData';
import { careerGraph, careerHash, formatMonth } from '@/utils/career';
import styles from './CareerProcess.module.css';

const icons = { work: BriefcaseBusiness, education: GraduationCap, project: Code2, merge: GitMerge };
const activity = [22, 38, 16, 52, 30, 65, 42, 26, 58, 35, 72, 48, 32, 60, 44, 80, 56, 40, 68, 48, 86, 62, 42, 72];

export default async function CareerProcess({ entries, locale }: { entries: CareerEntry[]; locale: CareerLocale }) {
  const t = await getTranslations({ locale, namespace: 'CareerProcess' });
  const history = await getTranslations({ locale, namespace: 'Career' });
  const rows = careerGraph(entries).reverse();
  const latest = rows.at(-1);

  return (
    <nav className={styles.traceWindow} aria-label={t('scene.trace')} data-career-player>
      <div className={styles.toolbar}>
        <span>
          <GitBranch size={13} aria-hidden="true" /> main
        </span>
        <label className={styles.search} data-career-search-control hidden>
          <Search size={13} aria-hidden="true" />
          <input className="form-input" type="search" data-career-search aria-label={t('search')} placeholder={t('search')} />
        </label>
        <button
          type="button"
          className={styles.playback}
          data-career-playback
          hidden
          aria-label={t('pause')}
          aria-pressed="false"
          data-pause-label={t('pause')}
          data-resume-label={t('resume')}
        >
          <span className={styles.pauseAction} data-playback-icon="pause" aria-hidden="true" />
          <span className={styles.resumeAction} data-playback-icon="play" aria-hidden="true" />
          <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
            <span className={styles.pauseAction}>{t('pause')}</span>
            <span className={styles.resumeAction}>{t('resume')}</span>
          </span>
        </button>
      </div>
      <div className={styles.activityGraph} aria-hidden="true">
        {activity.map((height, index) => (
          <i key={index} style={{ '--bar': `${height}%`, '--i': index } as CSSProperties} />
        ))}
      </div>
      <div className={styles.viewport} data-career-viewport>
        <div className={styles.steps} data-career-steps>
          {rows.map(({ id, entry, type }, index) => {
            const merge = type === 'merge';
            const Icon = icons[merge ? 'merge' : entry.kind];
            const label = merge ? t('mergeEntry', { name: entry.organization[locale] }) : entry.organization[locale];
            const message = merge
              ? history('mergeMessage', { branch: entry.branch || 'learning' })
              : entry.message[locale];
            const date = formatMonth(merge ? entry.end! : entry.start, locale);
            return (
              <a
                key={id}
                id={`trace-${id}`}
                href={`#${id}`}
                data-career-trace
                className={styles.step}
                style={{ '--i': index } as CSSProperties}
                title={`${label} · ${date} · ${message}`}
              >
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={styles.icon}>
                  <Icon size={14} aria-hidden="true" />
                </span>
                <span className={styles.summary}>
                  <strong>{label}</strong>
                  <small>
                    {date} · {message}
                  </small>
                </span>
                <Check size={14} className={styles.check} aria-hidden="true" />
              </a>
            );
          })}
        </div>
        <p className={styles.empty} data-career-empty role="status" hidden>
          {t('empty')}
        </p>
      </div>
      {latest && (
        <div className={styles.traceDetail} aria-hidden="true">
          <div className={styles.traceDetailHeading}>
            <span>
              <GitCommitHorizontal size={14} />
              {t('commitDetails')}
            </span>
            <code>{careerHash(`${latest.entry.id}-${latest.type}`)}</code>
          </div>
          <p className={styles.traceDetailCommand}>{latest.entry.organization[locale]}</p>
          <div className={styles.traceDetailMeta}>
            <span title={t('date')}>
              <CalendarDays size={12} />
              {formatMonth(latest.entry.start, locale)}
            </span>
            <span title={t('branch')}>
              <GitBranch size={12} />
              {latest.entry.branch || 'main'}
            </span>
          </div>
          <div className={styles.traceDetailStack}>
            {latest.entry.stack.slice(0, 3).map((tool) => (
              <span key={tool}>{tool}</span>
            ))}
          </div>
        </div>
      )}
      <div className={styles.shipToast} data-career-toast aria-hidden="true">
        <span>
          <Check size={15} />
        </span>
        <strong>{t('shipped')}</strong>
        <GitCommitHorizontal size={16} />
      </div>
      <div className={styles.footer}>
        <span>
          <i aria-hidden="true" />
          {t('scene.iterating')}
        </span>
        <span>{t('entryCount', { count: rows.length })}</span>
      </div>
    </nav>
  );
}
