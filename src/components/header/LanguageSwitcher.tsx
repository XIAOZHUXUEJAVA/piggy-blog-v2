'use client';

import { Listbox, ListboxButton, ListboxOption, ListboxOptions } from '@headlessui/react';
import clsx from 'clsx';
import { ChevronDown, Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getPathname, usePathname, useRouter } from '@/i18n/navigation';
import { routing, type SiteLocale } from '@/i18n/routing';

export default function LanguageSwitcher({ inDrawer = false, canonicalPath }: { inDrawer?: boolean; canonicalPath?: string }) {
  const locale = useLocale() as SiteLocale;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('Navigation');
  const tLanguages = useTranslations('Languages');

  const handleChange = (nextLocale: SiteLocale) => {
    if (nextLocale === locale) return;
    if (canonicalPath) {
      // A document navigation keeps the language switch on the public URL of a rewritten page.
      const href = getPathname({ href: canonicalPath, locale: nextLocale, forcePrefix: true });
      window.location.replace(href + window.location.search + window.location.hash);
      return;
    }
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <Listbox as="div" className="relative" value={locale} onChange={handleChange}>
      <ListboxButton
        className={clsx(
          'flex h-9 items-center rounded-md text-paper-accent transition-colors hover:bg-paper-inset',
          inDrawer ? 'w-full gap-2 px-3 text-sm' : 'gap-1 px-1 sm:px-2'
        )}
        aria-label={t('switchLanguage')}
        title={t('switchLanguage')}
      >
        {({ open }) => (
          <>
            <Languages className="h-[18px] w-[18px]" aria-hidden="true" />
            {inDrawer && <span>{t('switchLanguage')}</span>}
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
        modal={!inDrawer}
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
