'use client';

import Image from 'next/image';
import { useLayoutEffect, useRef } from 'react';
import { paletteChangeEvent } from '@/utils/palettes';
import styles from './Turntable.module.css';

function colorHue(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const maximum = Math.max(r, g, b);
  const minimum = Math.min(r, g, b);
  const delta = maximum - minimum;
  const saturation = maximum === 0 ? 0 : delta / maximum;
  if (delta === 0) return { hue: 0, saturation };

  let hue = maximum === r
    ? 60 * (((g - b) / delta) % 6)
    : maximum === g
      ? 60 * ((b - r) / delta + 2)
      : 60 * ((r - g) / delta + 4);
  if (hue < 0) hue += 360;
  return { hue, saturation };
}

export default function Turntable() {
  const turntable = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const syncLemonHue = () => {
      if (document.documentElement.dataset.palette === 'lemon-green') {
        // The lemon palette is defined by this original artwork; keep its source colors untouched.
        turntable.current?.style.setProperty('--lemon-hue-shift', '0deg');
        turntable.current?.style.setProperty('--lemon-saturation', '1');
        return;
      }

      const accent = getComputedStyle(document.documentElement).getPropertyValue('--paper-accent').trim();
      const accentColor = colorHue(accent);
      if (!accentColor) return;
      // The lemon flesh is approximately yellow (58°); match both palette hue and mutedness.
      // Near-neutral palettes have unreliable hue values, so render those as a soft monochrome instead.
      const isNeutralPalette = accentColor.saturation < 0.2;
      turntable.current?.style.setProperty('--lemon-hue-shift', `${isNeutralPalette ? 0 : accentColor.hue - 58}deg`);
      turntable.current?.style.setProperty('--lemon-saturation', String(
        isNeutralPalette ? 0.08 : Math.min(0.95, accentColor.saturation / 0.48),
      ));
    };

    syncLemonHue();
    window.addEventListener(paletteChangeEvent, syncLemonHue);
    return () => window.removeEventListener(paletteChangeEvent, syncLemonHue);
  }, []);

  return (
    <span ref={turntable} className={styles.turntable} aria-hidden="true">
      <span className={styles.turntableBase} />
      <span className={styles.platter}>
        <Image
          className={styles.lemonRecord}
          src="/static/music/lemon_large.png"
          alt=""
          width={462}
          height={462}
          unoptimized
          draggable={false}
        />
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
