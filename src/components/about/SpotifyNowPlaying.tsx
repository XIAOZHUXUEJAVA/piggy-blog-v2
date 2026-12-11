'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { Headphones, Music2 } from 'lucide-react';
import styles from './AboutPage.module.css';

type Track = {
  isPlaying: boolean;
  progressMs: number;
  title: string;
  artist: string;
  album: string;
  image: string | null;
  url: string;
  durationMs: number;
};

type Snapshot = { configured: boolean; track: Track | null; receivedAt: number };

export default function SpotifyNowPlaying({
  checking,
  notConfigured,
  notPlaying,
  nowPlaying,
  paused,
  unavailable,
}: {
  checking: string;
  notConfigured: string;
  notPlaying: string;
  nowPlaying: string;
  paused: string;
  unavailable: string;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [requestFailed, setRequestFailed] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const response = await fetch('/api/spotify/now-playing', { cache: 'no-store' });
        if (!response.ok) throw new Error('Spotify request failed');
        const result: { configured: boolean; track: Track | null } = await response.json();
        if (!active) return;
        setSnapshot({ configured: result.configured, track: result.track, receivedAt: Date.now() });
        setRequestFailed(false);
      } catch {
        if (!active) return;
        setRequestFailed(true);
      }
    }

    void refresh();
    const refreshTimer = window.setInterval(refresh, 30_000);
    const progressTimer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.clearInterval(progressTimer);
    };
  }, []);

  const track = requestFailed ? null : snapshot?.track ?? null;
  const progress = track
    ? Math.min(track.durationMs, track.progressMs + (track.isPlaying ? Math.max(0, now - (snapshot?.receivedAt ?? now)) : 0))
    : 0;
  const elapsedSeconds = Math.floor(progress / 1000);
  const durationSeconds = Math.floor((track?.durationMs ?? 0) / 1000);
  const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  const status = requestFailed
    ? unavailable
    : snapshot
      ? !snapshot.configured
        ? notConfigured
        : track
          ? track.isPlaying ? nowPlaying : paused
          : notPlaying
      : checking;

  return (
    <>
      <div className={styles.playerTop}>
        <span>
          <Headphones size={12} /> {status}
        </span>
        <span className={styles.equalizer} data-playing={Boolean(track?.isPlaying)} aria-hidden="true">
          {Array.from({ length: 5 }, (_, index) => (
            <i key={index} style={{ '--i': index } as CSSProperties} />
          ))}
        </span>
      </div>
      <div className={styles.playerTrack}>
        <div
          className={styles.record}
          data-has-art={Boolean(track?.image)}
          data-playing={Boolean(track?.isPlaying)}
          style={track?.image ? { backgroundImage: `url(${JSON.stringify(track.image)})` } : undefined}
          aria-hidden="true"
        >
          <span>{!track?.image && <Music2 size={15} />}</span>
        </div>
        <div>
          <span className={styles.trackAlbum}>{track?.album ?? 'SPOTIFY'}</span>
          <strong>{track?.title ?? (snapshot ? snapshot.configured ? notPlaying : notConfigured : checking)}</strong>
          {track && <span className={styles.trackArtist}>{track.artist}</span>}
        </div>
      </div>
      <div className={styles.trackProgress} aria-hidden="true">
        <i style={{ width: track ? `${(progress / track.durationMs) * 100}%` : '0%' }} />
      </div>
      <div className={styles.trackTimes}>
        <span>{formatTime(elapsedSeconds)}</span>
        <span>{track ? formatTime(durationSeconds) : '--:--'}</span>
      </div>
      <div className={styles.playerBottom}>
        <Music2 size={13} aria-hidden="true" />
        <span className={styles.spotifyLabel}>SPOTIFY</span>
        <span className={styles.trackLiveMark} data-playing={Boolean(track?.isPlaying)} aria-hidden="true" />
      </div>
    </>
  );
}
