import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { trackLyrics } from './trackLyrics';

type TimedLyric = readonly [seconds: number, text: string];

export type AboutTrack = {
  title: string;
  artist: string;
  src: string;
  artwork?: string;
  lyrics?: readonly TimedLyric[];
};

const audioDirectory = '/static/audio/about';
const tracks: readonly AboutTrack[] = [
  {
    title: '我不配',
    artist: '周杰伦',
    src: `${audioDirectory}/wo-bu-pei.mp3`,
    artwork: 'turntable-wo-bu-pei.jpg',
    lyrics: trackLyrics.woBuPei,
  },
  {
    title: '半岛铁盒',
    artist: '周杰伦',
    src: `${audioDirectory}/ban-dao-tie-he.mp3`,
    artwork: 'turntable-eight-dimensions.jpg',
  },
  {
    title: '暗号',
    artist: '周杰伦',
    src: `${audioDirectory}/an-hao.mp3`,
    artwork: 'turntable-eight-dimensions.jpg',
  },
];

function parseLrc(source: string): TimedLyric[] {
  const offset = Number(source.match(/^\s*\[offset:([+-]?\d+)\]/im)?.[1] ?? 0) / 1000;
  const lyrics: TimedLyric[] = [];

  for (const line of source.split(/\r?\n/)) {
    const timestamps = Array.from(line.matchAll(/\[(\d+):(\d{2}(?:\.\d{1,3})?)\]/g));
    if (timestamps.length === 0) continue;
    const last = timestamps[timestamps.length - 1];
    const text = line.slice(last.index + last[0].length).trim();

    for (const [, minutes, seconds] of timestamps) {
      lyrics.push([Math.max(0, Number(minutes) * 60 + Number(seconds) + offset), text]);
    }
  }

  return lyrics.sort(([first], [second]) => first - second);
}

export function getAboutTracks(): AboutTrack[] {
  return tracks.map((track) => {
    const lrcPath = join(process.cwd(), 'public', track.src.replace(/\.mp3$/, '.lrc'));
    try {
      const lyrics = parseLrc(readFileSync(lrcPath, 'utf8'));
      return lyrics.length ? { ...track, lyrics } : track;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return track;
      throw error;
    }
  });
}
