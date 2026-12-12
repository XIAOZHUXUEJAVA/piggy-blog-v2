'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronRight, Headphones, Music2, Pause, Play, Shuffle } from 'lucide-react';
import Turntable from './Turntable';
import { trackLyrics } from './trackLyrics';
import styles from './AboutPage.module.css';

const tracks = [
  { title: 'City of Stars', artist: 'Ryan Gosling & Emma Stone', artwork: 'turntable-artwork.png', duration: 150, lyrics: trackLyrics.cityOfStars },
  { title: '失真', artist: '邓紫棋', artwork: 'turntable-shi-zhen.jpg', duration: 237, lyrics: trackLyrics.shiZhen },
  { title: '我不配', artist: '周杰伦', artwork: 'turntable-wo-bu-pei.jpg', duration: 289, lyrics: trackLyrics.woBuPei },
  { title: '野百合也有春天', artist: '罗大佑', artwork: 'turntable-ye-bai-he.jpg', duration: 280, lyrics: trackLyrics.yeBaiHe },
  { title: '天空', artist: '蔡依林', artwork: 'turntable-tian-kong.jpg', duration: 278, lyrics: trackLyrics.tianKong },
];

type Track = (typeof tracks)[number];

function formatTime(seconds: number) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
  const remainder = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function Lyrics({ lines, elapsed }: { lines: Track['lyrics']; elapsed: number }) {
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
    <div ref={viewport} className={styles.lyricsViewport} lang={lines === trackLyrics.cityOfStars ? 'en' : 'zh'}>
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

function TrackPlayback({ track }: { track: Track }) {
  const root = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);
  const { duration } = track;

  useEffect(() => {
    const scene = root.current?.closest('[data-about-scene]');
    if (!scene) return;

    let accumulated = 0;
    let startedAt: number | undefined;
    let interval: number | undefined;

    const update = () => {
      const runningTime = startedAt === undefined ? 0 : performance.now() - startedAt;
      setElapsed(Math.floor((accumulated + runningTime) / 1000) % duration);
    };
    const sync = () => {
      if (scene.hasAttribute('data-scene-running')) {
        if (startedAt !== undefined) return;
        startedAt = performance.now();
        interval = window.setInterval(update, 250);
      } else if (startedAt !== undefined) {
        accumulated += performance.now() - startedAt;
        startedAt = undefined;
        window.clearInterval(interval);
        update();
      }
    };

    const observer = new MutationObserver(sync);
    observer.observe(scene, { attributes: true, attributeFilter: ['data-scene-running'] });
    sync();
    return () => {
      observer.disconnect();
      window.clearInterval(interval);
    };
  }, [duration]);

  return (
    <div ref={root}>
      <div className={styles.playerTrack}>
        <Turntable artworkSrc={`/static/images/about/${track.artwork}`} />
        <div className={styles.trackDetails}>
          <strong>{track.title}</strong>
          <span className={styles.trackArtist}>{track.artist}</span>
          <Lyrics lines={track.lyrics} elapsed={elapsed} />
        </div>
      </div>
      <div className={styles.trackProgress} aria-hidden="true">
        <i style={{ width: `${(elapsed / duration) * 100}%` }} />
      </div>
      <div className={styles.trackTimes} aria-hidden="true">
        <span>{formatTime(elapsed)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}

export default function MusicPlayer({ shuffleLabel }: { shuffleLabel: string }) {
  const [trackIndex, setTrackIndex] = useState(0);
  const track = tracks[trackIndex];

  function shuffleTrack() {
    const offset = 1 + Math.floor(Math.random() * (tracks.length - 1));
    setTrackIndex((index) => (index + offset) % tracks.length);
  }

  return (
    <div className={styles.musicPlayer}>
      <div className={styles.playerTop} aria-hidden="true">
        <span>
          <Headphones size={12} /> ON REPEAT
        </span>
        <span className={styles.equalizer}>
          {Array.from({ length: 5 }, (_, i) => (
            <i key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </span>
      </div>
      <span className="sr-only" aria-live="polite" aria-atomic="true">{track.title} · {track.artist}</span>
      <TrackPlayback key={track.artwork} track={track} />
      <div className={styles.playerBottom}>
        <Music2 size={13} aria-hidden="true" />
        <div aria-hidden="true">
          <ChevronRight size={14} className={styles.previousTrack} />
          <span>
            <Pause size={13} fill="currentColor" className={styles.pauseIcon} />
            <Play size={13} fill="currentColor" className={styles.playIcon} />
          </span>
          <ChevronRight size={14} />
        </div>
        <button
          type="button"
          className={styles.shuffleTrack}
          aria-label={shuffleLabel}
          title={shuffleLabel}
          onClick={shuffleTrack}
        >
          <Shuffle size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
