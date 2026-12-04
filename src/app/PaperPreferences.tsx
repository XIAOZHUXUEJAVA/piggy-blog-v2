'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import {
  applyBackground,
  backgroundInitScript,
  backgroundStorageKey,
  isBackgroundEnabled,
} from '@/utils/paperBackground';
import { applyPalette, isPalette, paletteInitScript, paletteStorageKey } from '@/utils/palettes';

export default function PaperPreferences() {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <script
        id="paper-preferences"
        dangerouslySetInnerHTML={{ __html: paletteInitScript + '\n' + backgroundInitScript }}
      />
    );
  });

  // Changing the root locale can remount <html> and reset its data attributes.
  useLayoutEffect(() => {
    let palette: string | null;
    let background: string | null;
    try {
      palette = localStorage.getItem(paletteStorageKey);
      background = localStorage.getItem(backgroundStorageKey);
    } catch {
      return;
    }

    if (isPalette(palette) && document.documentElement.dataset.palette !== palette) {
      applyPalette(palette, false);
    }
    if (background === 'off' && isBackgroundEnabled()) {
      applyBackground(false, false);
    }
  }, []);

  return null;
}
