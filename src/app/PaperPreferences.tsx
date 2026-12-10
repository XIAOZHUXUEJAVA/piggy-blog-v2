'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import {
  applyColorMode,
  colorModeInitScript,
  colorModeStorageKey,
  defaultColorMode,
  getColorMode,
  subscribeToColorMode,
  systemDarkQuery,
} from '@/utils/colorMode';
import {
  applyBackground,
  backgroundInitScript,
  backgroundStorageKey,
  isBackgroundEnabled,
} from '@/utils/paperBackground';
import { paperColors } from '@/utils/paperColors';
import { applyPalette, defaultPalette, isPalette, paletteInitScript, paletteStorageKey } from '@/utils/palettes';

function readPreference(key: string, fallback: string | null) {
  try {
    return localStorage.getItem(key);
  } catch {
    return fallback;
  }
}

export default function PaperPreferences() {
  const inserted = useRef(false);
  const mode = useSyncExternalStore(subscribeToColorMode, getColorMode, () => defaultColorMode);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <script
        id="paper-preferences"
        dangerouslySetInnerHTML={{ __html: colorModeInitScript + '\n' + paletteInitScript + '\n' + backgroundInitScript }}
      />
    );
  });

  useLayoutEffect(() => {
    const syncPalette = (value: string | null) => {
      const palette = isPalette(value) ? value : defaultPalette;
      if (document.documentElement.dataset.palette !== palette) applyPalette(palette, false);
    };
    const syncBackground = (value: string | null) => {
      const enabled = value !== 'off';
      if (isBackgroundEnabled() !== enabled) applyBackground(enabled, false);
    };

    // Restore preferences if a root layout remount resets the document attributes.
    const { palette, paperBackground } = document.documentElement.dataset;
    applyColorMode(readPreference(colorModeStorageKey, getColorMode()), false);
    syncPalette(readPreference(paletteStorageKey, palette ?? null));
    syncBackground(readPreference(backgroundStorageKey, paperBackground ?? null));

    const system = window.matchMedia(systemDarkQuery);
    const syncSystem = () => {
      if (getColorMode() === 'system') applyColorMode('system', false);
    };
    const syncStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage) return;
      if (event.key === colorModeStorageKey || event.key === null) applyColorMode(event.newValue, false);
      if (event.key === paletteStorageKey || event.key === null) syncPalette(event.newValue);
      if (event.key === backgroundStorageKey || event.key === null) syncBackground(event.newValue);
    };

    system.addEventListener('change', syncSystem);
    window.addEventListener('storage', syncStorage);
    return () => {
      system.removeEventListener('change', syncSystem);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  return mode === 'system' ? (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={paperColors.light.base} />
      <meta name="theme-color" media={systemDarkQuery} content={paperColors.dark.base} />
    </>
  ) : <meta name="theme-color" content={paperColors[mode].base} />;
}
