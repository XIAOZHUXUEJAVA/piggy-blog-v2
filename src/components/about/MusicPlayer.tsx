'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Headphones, Pause, Play, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import Turntable from './Turntable';
import type { AboutTrack } from './musicTracks';
import showcase from './AboutShowcase.module.css';
import styles from './MusicPlayer.module.css';

function formatTime(seconds: number) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = String(Math.floor(wholeSeconds / 60)).padStart(2, '0');
  const remainder = String(wholeSeconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function Lyrics({ lines, elapsed }: {
  lines: NonNullable<AboutTrack['lyrics']>;
  elapsed: number;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const currentLine = useRef<HTMLParagraphElement>(null);
  const active = lines.findLastIndex(([at]) => at <= elapsed);

  useLayoutEffect(() => {
    const frame = viewport.current;
    const content = list.current;
    const line = currentLine.current;
    if (!frame || !content || !line) return;

    const centerLine = () => {
      const offset = Math.round((frame.clientHeight - line.offsetHeight) / 2 - line.offsetTop);
      content.style.setProperty('--lyric-offset', `${offset}px`);
    };
    centerLine();
    const observer = new ResizeObserver(centerLine);
    observer.observe(frame);
    observer.observe(content);
    return () => observer.disconnect();
  }, [active]);

  return (
    <div ref={viewport} className={styles.lyricsViewport} lang="zh">
      <div ref={list} className={styles.lyricsList}>
        <p
          ref={active === -1 ? currentLine : undefined}
          className={active === -1 ? styles.lyricCurrent : undefined}
          aria-hidden="true"
        >
          ♪
        </p>
        {lines.map(([at, text], index) => (
          <p
            key={`${at}-${index}`}
            ref={active === index ? currentLine : undefined}
            className={active === index ? styles.lyricCurrent : undefined}
            aria-current={active === index ? 'true' : undefined}
            aria-hidden={active !== index || !text}
          >
            {text || '♪'}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function MusicPlayer({ tracks }: { tracks: readonly AboutTrack[] }) {
  const t = useTranslations('AboutStudio');
  const audioRef = useRef<HTMLAudioElement>(null);
  const playRequest = useRef(0);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const track = tracks[trackIndex];
  const progress = duration > 0 ? Math.min(elapsed / duration, 1) * 100 : 0;

  function play(audio: HTMLAudioElement) {
    const request = ++playRequest.current;
    setFailed(false);
    void audio.play().catch((error: unknown) => {
      if (request !== playRequest.current || (error instanceof DOMException && error.name === 'AbortError')) return;
      setPlaying(false);
      setFailed(true);
    });
  }

  function selectTrack(index: number, resume = false) {
    const audio = audioRef.current;
    if (!audio) return;
    const nextIndex = (index + tracks.length) % tracks.length;
    const shouldPlay = resume || !audio.paused;

    playRequest.current++;
    setTrackIndex(nextIndex);
    setElapsed(0);
    setDuration(0);
    setFailed(false);
    setPlaying(false);
    audio.src = tracks[nextIndex].src;
    if (shouldPlay) play(audio);
  }

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      playRequest.current++;
      audio.pause();
      return;
    }
    if (!audio.getAttribute('src') || audio.error) audio.src = track.src;
    play(audio);
  }

  function shuffleTrack() {
    const offset = 1 + Math.floor(Math.random() * (tracks.length - 1));
    selectTrack(trackIndex + offset);
  }

  return (
    <div className={`${showcase.scenePanel} ${styles.musicPlayer}`} data-music-paused={playing ? undefined : ''}>
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setElapsed(event.currentTarget.currentTime)}
        onDurationChange={(event) => {
          const seconds = event.currentTarget.duration;
          setDuration(Number.isFinite(seconds) ? seconds : 0);
        }}
        onEnded={() => selectTrack(trackIndex + 1, true)}
        onError={() => {
          setPlaying(false);
          setFailed(true);
        }}
      />
      <div className={styles.playerTop} aria-hidden="true">
        <span>
        <Headphones size={12} /> SONG SONG SONG
        </span>
        <span className={styles.equalizer}>
          {Array.from({ length: 5 }, (_, index) => (
            <i key={index} style={{ '--i': index } as CSSProperties} />
          ))}
        </span>
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{track.title} · {track.artist}</span>
      <div className={styles.playerTrack}>
        <Turntable artworkSrc={track.artwork && `/static/images/about/${track.artwork}`} />
        <div className={styles.trackDetails}>
          <strong>{track.title}</strong>
          <span className={styles.trackArtist}>{track.artist}</span>
          {track.lyrics ? (
            <Lyrics key={track.src} lines={track.lyrics} elapsed={elapsed} />
          ) : (
            <p className={styles.lyricsUnavailable}>{t('lyricsUnavailable')}</p>
          )}
        </div>
      </div>
      <div className={styles.trackProgress}>
        <span aria-hidden="true">{formatTime(elapsed)}</span>
        <input
          type="range"
          className={styles.progressRail}
          style={{ '--progress': `${progress}%` } as CSSProperties}
          aria-label={t('musicProgress')}
          aria-valuetext={`${formatTime(elapsed)} / ${formatTime(duration)}`}
          disabled={duration === 0}
          min={0}
          max={duration || 1}
          step="any"
          value={Math.min(elapsed, duration)}
          onChange={(event) => {
            const audio = audioRef.current;
            if (!audio) return;
            audio.currentTime = event.currentTarget.valueAsNumber;
            setElapsed(audio.currentTime);
          }}
        />
        <span aria-hidden="true">{formatTime(duration)}</span>
      </div>
      <div className={styles.playerBottom}>
        <div className={styles.playerControls}>
          <button type="button" className={styles.skipTrack} aria-label={t('previousTrack')} onClick={() => selectTrack(trackIndex - 1)}>
            <SkipBack size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.playbackToggle}
            aria-label={t(playing ? 'pauseMusic' : 'resumeMusic')}
            onClick={togglePlayback}
          >
            <Pause size={13} fill="currentColor" className={showcase.pauseIcon} aria-hidden="true" />
            <Play size={13} fill="currentColor" className={showcase.playIcon} aria-hidden="true" />
            <span className="paper-icon-tooltip" aria-hidden="true">
              <span className={showcase.pauseAction}>{t('pauseMusic')}</span>
              <span className={showcase.resumeAction}>{t('resumeMusic')}</span>
            </span>
          </button>
          <button type="button" className={styles.skipTrack} aria-label={t('nextTrack')} onClick={() => selectTrack(trackIndex + 1)}>
            <SkipForward size={16} aria-hidden="true" />
          </button>
        </div>
        <button type="button" className={styles.shuffleTrack} aria-label={t('shuffleTrack')} onClick={shuffleTrack}>
          <Shuffle size={15} aria-hidden="true" />
          <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">{t('shuffleTrack')}</span>
        </button>
      </div>
      {failed && <p className={styles.playbackError} role="status">{t('musicUnavailable')}</p>}
    </div>
  );
}
