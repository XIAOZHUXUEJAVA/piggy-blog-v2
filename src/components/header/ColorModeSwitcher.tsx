'use client';

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { colorModes, defaultColorMode, getColorMode, selectColorMode, subscribeToColorMode } from '@/utils/colorMode';

const icons = { light: Sun, dark: Moon, system: Monitor };

export default function ColorModeSwitcher() {
  const t = useTranslations('ColorMode');
  const mode = useSyncExternalStore(subscribeToColorMode, getColorMode, () => defaultColorMode);
  const ModeIcon = icons[mode];

  return (
    <Listbox as="div" className="relative" value={mode} onChange={selectColorMode}>
      <ListboxButton
        className="relative flex h-9 w-9 items-center justify-center rounded-md bg-paper-inset text-paper-accent-hover transition-colors hover:ring-1 hover:ring-paper-accent"
        aria-label={t('choose', { mode: t(mode) })}
      >
        <ModeIcon className="size-[18px]" aria-hidden="true" />
        <span className="paper-icon-tooltip" aria-hidden="true">{t('title')}</span>
      </ListboxButton>
      <ListboxOptions
        modal={false}
        className="paper-popover absolute right-0 z-50 mt-3 w-max min-w-40 rounded-xl p-2 focus:outline-hidden"
      >
        {colorModes.map((option) => {
          const Icon = icons[option];
          return (
            <ListboxOption key={option} value={option}>
              {({ focus, selected }) => (
                <span className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ${focus ? 'bg-paper-inset text-paper-accent' : 'text-paper-ink'}`}>
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t(option)}</span>
                  <span className="ml-auto size-4 shrink-0" aria-hidden="true">
                    {selected && <Check className="size-4" />}
                  </span>
                </span>
              )}
            </ListboxOption>
          );
        })}
      </ListboxOptions>
    </Listbox>
  );
}
