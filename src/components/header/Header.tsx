'use client';

import clsx from 'clsx';
import { useKBar } from 'kbar';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import Link from '@/components/ui/Link';

import siteMetadata from '@/data/siteMetadata';
import headerNavLinks from '@/data/headerNavLinks';

import { memo, useEffect, useState, useSyncExternalStore } from 'react';

import Logo from './PiggyLogo';

import MobileNav from './MobileNav';
import LanguageSwitcher from './LanguageSwitcher';
import PaletteSwitcher from './PaletteSwitcher';
import ColorModeSwitcher from './ColorModeSwitcher';
import BackgroundToggle from './BackgroundToggle';
import { isActivePath } from '@/utils/isActivePath';

const subscribeToPlatform = () => () => {};
const usesMetaShortcut = () => /Mac|iPod|iPhone|iPad/.test(navigator.platform);
const serverUsesMetaShortcut = () => false;

const Header = memo(() => {
  const pathname = usePathname();
  const t = useTranslations('Navigation');
  const { query } = useKBar();
  const isMetaShortcut = useSyncExternalStore(subscribeToPlatform, usesMetaShortcut, serverUsesMetaShortcut);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    let compact = false;

    const updateHeader = () => {
      // Separate thresholds keep small scroll reversals from toggling the header.
      const nextCompact = compact ? window.scrollY > 24 : window.scrollY > 80;

      if (nextCompact !== compact) {
        compact = nextCompact;
        setIsCompact(compact);
      }
    };

    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    window.addEventListener('pageshow', updateHeader);

    return () => {
      window.removeEventListener('scroll', updateHeader);
      window.removeEventListener('pageshow', updateHeader);
    };
  }, []);

  return (
    <header className="paper-header fixed left-0 right-0 top-0 z-40" data-compact={isCompact}>
      <div className="paper-header-shell site-container flex items-center justify-between">
        <span className="paper-header-sheet" aria-hidden="true" />
        <Link href="/" aria-label={siteMetadata.headerTitle} className="flex shrink-0 items-center">
          <div className="animate-wave motion-reduce:animate-none">
            <Logo className="paper-header-logo fill-paper-ink" />
          </div>
          <div className="paper-header-brand group ml-2 text-xl font-bold transition duration-300 max-[431px]:hidden">
            PiggyBlog
            <span className="block h-0.5 max-w-0 bg-paper-accent transition-all duration-500 group-hover:max-w-[85%]"></span>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-2 text-base leading-5 xl:gap-3">
          <div className="hidden text-sm leading-5 whitespace-nowrap lg:block xl:text-base">
            {headerNavLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
                className="paper-nav-link group relative rounded-lg px-2 py-2 font-medium transition-colors duration-200 xl:mx-2 xl:px-3"
              >
                <span className="relative z-10">{t(link.key)}</span>
                {/* 背景动画效果 */}
                <span className="paper-nav-hover absolute inset-0 -z-10 rounded-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                {/* 底部下划线动画 */}
                <span
                  className={clsx(
                    'paper-nav-underline absolute bottom-0 left-0 h-0.5 w-full scale-x-0 transform',
                    'transition-transform duration-300 ease-out',
                    'group-hover:scale-x-100',
                    isActivePath(pathname, link.href) ? 'scale-x-100' : ''
                  )}
                />
              </Link>
            ))}
          </div>
          <button
            type="button"
            aria-label={t('search')}
            aria-haspopup="dialog"
            aria-keyshortcuts={isMetaShortcut ? 'Meta+K' : 'Control+K'}
            onClick={() => query.toggle()}
            className="flex h-9 w-9 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-paper-inset text-sm font-medium whitespace-nowrap text-paper-accent-hover transition-colors hover:ring-1 hover:ring-paper-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper-accent sm:w-auto sm:px-2"
          >
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t('search')}</span>
            <kbd
              aria-hidden="true"
              className="hidden items-center rounded border border-paper-accent/30 bg-paper-solid px-1.5 py-0.5 font-mono text-xs leading-none font-normal sm:pointer-fine:inline-flex"
            >
              {isMetaShortcut ? '⌘ K' : 'Ctrl K'}
            </kbd>
          </button>
          <div
            role="separator"
            data-orientation="vertical"
            className="hidden h-4 w-px shrink-0 bg-paper-line md:block"
          />
          <div className="flex items-center gap-1 sm:gap-2">
            <PaletteSwitcher />
            <ColorModeSwitcher />
            <BackgroundToggle />
            <LanguageSwitcher />
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
});

Header.displayName = 'Header';

export default Header;
