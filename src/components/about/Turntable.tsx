'use client';

import Image from 'next/image';
import { useState, type CSSProperties, type SyntheticEvent } from 'react';
import styles from './Turntable.module.css';

function artworkColor(image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;

  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let red = 0;
  let green = 0;
  let blue = 0;
  let weightTotal = 0;

  for (let index = 0; index < pixels.length; index += 4) {
    const r = pixels[index];
    const g = pixels[index + 1];
    const b = pixels[index + 2];
    const maximum = Math.max(r, g, b);
    const minimum = Math.min(r, g, b);
    const saturation = maximum === 0 ? 0 : (maximum - minimum) / maximum;
    const weight = pixels[index + 3] / 255 * saturation;

    red += r * weight;
    green += g * weight;
    blue += b * weight;
    weightTotal += weight;
  }

  if (!weightTotal) return null;

  return `rgb(${Math.round(red / weightTotal)} ${Math.round(green / weightTotal)} ${Math.round(blue / weightTotal)})`;
}

export default function Turntable({ artworkSrc }: { artworkSrc: string }) {
  const [artwork, setArtwork] = useState<{ src: string; color: string }>();
  const glow = artwork?.src === artworkSrc ? artwork.color : 'rgb(32 137 166)';
  const style = { '--artwork-glow': glow } as CSSProperties;

  const updateArtworkColor = (event: SyntheticEvent<HTMLImageElement>) => {
    const color = artworkColor(event.currentTarget);
    if (color) setArtwork({ src: artworkSrc, color });
  };

  return (
    <span className={styles.turntable} style={style} aria-hidden="true">
      <Image
        className={styles.turntableBase}
        src="/static/images/about/turntable-deck-v2.webp"
        alt=""
        width={700}
        height={686}
        unoptimized
        draggable={false}
      />
      <span className={styles.platter}>
        <span className={styles.platterGrooves} />
        <span className={styles.platterInner}>
          <span className={styles.platterGrooves} />
        </span>
        <span className={styles.platterSheen} />
      </span>
      <span className={styles.tonearmLift}>
        <Image
          className={styles.tonearm}
          src="/static/images/about/turntable-tonearm-hd.png"
          alt=""
          width={1047}
          height={1026}
          unoptimized
          draggable={false}
        />
      </span>
      <span className={styles.centerLabel}>
        <span className={styles.centerArtworkFrame}>
          <Image
            key={artworkSrc}
            className={styles.centerArtwork}
            src={artworkSrc}
            alt=""
            width={108}
            height={108}
            unoptimized
            draggable={false}
            onLoad={updateArtworkColor}
          />
        </span>
      </span>
      <span className={styles.turntableBadge}>
        <Image
          src="/static/images/about/turntable-badge.png"
          alt=""
          width={13}
          height={13}
          unoptimized
          draggable={false}
        />
      </span>
    </span>
  );
}
