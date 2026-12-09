'use client';

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import clsx from 'clsx';
import { ChevronDown, Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getPathname, usePathname } from '@/i18n/navigation';
import { routing, type SiteLocale } from '@/i18n/routing';

export default function LanguageSwitcher({ inDrawer = false, canonicalPath }: { inDrawer?: boolean; canonicalPath?: string }) {
  const locale = useLocale() as SiteLocale;
  const pathname = usePathname();
  const t = useTranslations('Navigation');
  const tLanguages = useTranslations('Languages');

  const handleChange = (nextLocale: SiteLocale) => {
    if (nextLocale === locale) return;
    const { search, hash } = window.location;
    const href = getPathname({ href: canonicalPath ?? pathname, locale: nextLocale, forcePrefix: true });
    // Document navigation carries the fragment through the default locale redirect.
    window.location.replace(href + search + hash);
  };

  return (
    <Listbox as="div" className="relative" value={locale} onChange={handleChange}>
      <ListboxButton
        className={clsx(
          'flex h-9 items-center rounded-md text-paper-accent transition-colors hover:bg-paper-inset',
          inDrawer ? 'w-full gap-2 px-3 text-sm' : 'relative gap-1 px-1 sm:px-2'
        )}
        aria-label={t('switchLanguage')}
      >
        {({ open }) => (
          <>
            <Languages className="h-[18px] w-[18px]" aria-hidden="true" />
            {inDrawer ? (
              <span>{t('switchLanguage')}</span>
            ) : (
              <span className="paper-icon-tooltip paper-icon-tooltip--end" aria-hidden="true">
                {t('switchLanguage')}
              </span>
            )}
            <ChevronDown
              className={clsx(
                'h-3.5 w-3.5 transition-transform duration-200',
                inDrawer && 'ml-auto',
                open && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </>
        )}
      </ListboxButton>
      <ListboxOptions
        modal={false}
        className={clsx(
          'paper-popover rounded-xl p-2 focus:outline-hidden',
          inDrawer ? 'mt-2' : 'absolute right-0 z-50 mt-3 w-32'
        )}
      >
        {routing.locales.map((value) => (
          <ListboxOption key={value} value={value}>
            {({ focus, selected }) => (
              <span
                className={clsx(
                  'flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-sm transition-colors',
                  focus && 'bg-paper-inset',
                  selected ? 'text-paper-accent' : 'text-paper-ink'
                )}
              >
                {tLanguages(value)}
              </span>
            )}
          </ListboxOption>
        ))}
      </ListboxOptions>
    </Listbox>
  );
}
