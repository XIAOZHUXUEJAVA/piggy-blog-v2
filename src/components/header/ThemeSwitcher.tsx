'use client';

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { Check, Palette as PaletteIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import {
  applyPalette,
  defaultPalette,
  isPalette,
  paletteChangeEvent,
  palettes,
  paletteStorageKey,
  type Palette,
} from '@/utils/palettes';

export default function ThemeSwitcher() {
  const t = useTranslations('Theme');
  const [selected, setSelected] = useState<Palette>(defaultPalette);

  useEffect(() => {
    const sync = () => {
      const palette = document.documentElement.dataset.palette;
      setSelected(isPalette(palette) ? palette : defaultPalette);
    };
    const syncStorage = (event: StorageEvent) => {
      if (event.key === paletteStorageKey || event.key === null) {
        applyPalette(isPalette(event.newValue) ? event.newValue : defaultPalette, false);
      }
    };

    sync();
    window.addEventListener(paletteChangeEvent, sync);
    window.addEventListener('storage', syncStorage);
    return () => {
      window.removeEventListener(paletteChangeEvent, sync);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  return (
    <Listbox as="div" className="relative" value={selected} onChange={(palette) => applyPalette(palette)}>
      <ListboxButton
        className="relative flex h-9 w-9 items-center justify-center rounded-md bg-paper-inset text-paper-accent-hover transition-colors hover:ring-1 hover:ring-paper-accent"
        aria-label={t('choose', { palette: t(selected) })}
      >
        <PaletteIcon className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="paper-icon-tooltip" aria-hidden="true">{t('title')}</span>
      </ListboxButton>
      <ListboxOptions
        modal={false}
        className="paper-popover absolute right-0 z-50 mt-3 max-h-[calc(100dvh-6rem)] w-max min-w-40 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl p-2 focus:outline-hidden"
      >
        {palettes.map((palette) => (
          <ListboxOption key={palette.id} value={palette.id}>
            {({ focus, selected: isSelected }) => (
              <span
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                  focus ? 'bg-paper-inset text-paper-accent' : 'text-paper-ink'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full"
                  style={{ backgroundColor: palette.color }}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">{t(palette.id)}</span>
                <span className="ml-auto h-4 w-4 shrink-0" aria-hidden="true">
                  {isSelected && <Check className="h-4 w-4" />}
                </span>
              </span>
            )}
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  );
}
