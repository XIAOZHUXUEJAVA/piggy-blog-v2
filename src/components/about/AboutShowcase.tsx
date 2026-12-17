import { getTranslations } from 'next-intl/server';
import { LifeClock } from './AboutTerminalLive';
import MusicPlayer from './MusicPlayer';
import { getAboutTracks } from './musicTracks';
import styles from './AboutShowcase.module.css';

export default async function AboutShowcase() {
  const t = await getTranslations('AboutStudio');
  const title = t('lifeTitle');

  return (
    <section id="about-explore" className={styles.explore}>
      <article className={`${styles.chapter} ${styles.toneClay}`} data-about-scene data-about-reveal aria-labelledby="about-life">
        <header className={styles.chapterHeading}>
          <h3 id="about-life" tabIndex={-1}>{title}</h3>
          <LifeClock />
          <button
            className={styles.sceneControl}
            type="button"
            data-scene-toggle
            aria-label={t('pauseDemo', { name: title })}
            aria-pressed="false"
          >
            <span className={styles.pauseAction} data-playback-icon="pause" aria-hidden="true" />
            <span className={styles.resumeAction} data-playback-icon="play" aria-hidden="true" />
            <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
              <span className={styles.pauseAction}>{t('pauseAnimation')}</span>
              <span className={styles.resumeAction}>{t('resumeAnimation')}</span>
            </span>
          </button>
        </header>
        <p className="sr-only">{t('lifeSummary')}</p>
        <div className={`${styles.scene} ${styles.lifeScene}`}>
          <div className={styles.lifeGrid}>
            <MusicPlayer tracks={getAboutTracks()} />
          </div>
        </div>
      </article>
    </section>
  );
}
