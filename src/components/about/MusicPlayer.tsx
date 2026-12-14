'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Headphones, Pause, Play, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import Turntable from './Turntable';
import { trackLyrics } from './trackLyrics';
import showcase from './AboutShowcase.module.css';
import styles from './MusicPlayer.module.css';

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

function TrackPlayback({ track, playing }: { track: Track; playing: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [sceneRunning, setSceneRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const accumulated = useRef(0);
  const { duration } = track;
  const running = sceneRunning && playing;

  useEffect(() => {
    const scene = root.current?.closest('[data-about-scene]');
    if (!scene) return;

    const sync = () => setSceneRunning(scene.hasAttribute('data-scene-running'));
    const observer = new MutationObserver(sync);
    observer.observe(scene, { attributes: true, attributeFilter: ['data-scene-running'] });
    sync();
    return () => observer.disconnect();
  }, []);

  // Music pauses on its own so the rest of the card keeps animating.
  useEffect(() => {
    if (!running) return;

    const startedAt = performance.now();
    const update = () =>
      setElapsed(Math.floor((accumulated.current + performance.now() - startedAt) / 1000) % duration);
    const interval = window.setInterval(update, 250);
    return () => {
      window.clearInterval(interval);
      accumulated.current += performance.now() - startedAt;
    };
  }, [running, duration]);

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
        <span>{formatTime(elapsed)}</span>
        <span className={styles.progressRail}>
          <i style={{ width: `${(elapsed / duration) * 100}%` }} />
        </span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}

export default function MusicPlayer({
  shuffleLabel,
  pauseLabel,
  resumeLabel,
}: {
  shuffleLabel: string;
  pauseLabel: string;
  resumeLabel: string;
}) {
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const track = tracks[trackIndex];

  function shuffleTrack() {
    const offset = 1 + Math.floor(Math.random() * (tracks.length - 1));
    setTrackIndex((index) => (index + offset) % tracks.length);
  }

  return (
    <div className={`${showcase.scenePanel} ${styles.musicPlayer}`} data-music-paused={playing ? undefined : ''}>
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
      <TrackPlayback key={track.title} track={track} playing={playing} />
      <div className={styles.playerBottom}>
        <div className={styles.playerControls}>
          <SkipBack size={16} aria-hidden="true" />
          <button
            type="button"
            className={styles.playbackToggle}
            aria-label={playing ? pauseLabel : resumeLabel}
            aria-pressed={!playing}
            onClick={() => setPlaying((value) => !value)}
          >
            <Pause size={13} fill="currentColor" className={showcase.pauseIcon} />
            <Play size={13} fill="currentColor" className={showcase.playIcon} />
            <span className="paper-icon-tooltip" aria-hidden="true">
              <span className={showcase.pauseAction}>{pauseLabel}</span>
              <span className={showcase.resumeAction}>{resumeLabel}</span>
            </span>
          </button>
          <SkipForward size={16} aria-hidden="true" />
        </div>
        <button
          type="button"
          className={styles.shuffleTrack}
          aria-label={shuffleLabel}
          onClick={shuffleTrack}
        >
          <Shuffle size={15} aria-hidden="true" />
          <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
            {shuffleLabel}
          </span>
        </button>
      </div>
    </div>
  );
}
