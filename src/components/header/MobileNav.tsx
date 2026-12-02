'use client';

import { Dialog, DialogPanel, Transition, TransitionChild } from '@headlessui/react';
import { Fragment, useState, memo } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import Link from '@/components/ui/Link';
import LanguageSwitcher from './LanguageSwitcher';
import headerNavLinks from '@/data/headerNavLinks';
import clsx from 'clsx';
import { isActivePath } from '@/utils/isActivePath';

const MobileNav = memo(() => {
  const [navShow, setNavShow] = useState(false);
  const pathname = usePathname();
  const t = useTranslations('Navigation');

  return (
    <>
      {/* 现代化汉堡菜单按钮 */}
      <button
        aria-label="Toggle Menu"
        onClick={() => setNavShow(true)}
        className="group relative rounded-lg p-2 transition-colors duration-200 hover:bg-paper-inset lg:hidden"
      >
        <div className="flex h-6 w-6 flex-col items-center justify-center">
          <span
            className={clsx(
              'block h-0.5 w-6 bg-gray-900 transition-all duration-300 ease-out',
              navShow ? 'translate-y-1.5 rotate-45' : '-translate-y-1'
            )}
          />
          <span
            className={clsx(
              'block h-0.5 w-6 bg-gray-900 transition-all duration-300 ease-out',
              navShow ? 'opacity-0' : 'opacity-100'
            )}
          />
          <span
            className={clsx(
              'block h-0.5 w-6 bg-gray-900 transition-all duration-300 ease-out',
              navShow ? '-translate-y-1.5 -rotate-45' : 'translate-y-1'
            )}
          />
        </div>
      </button>
      {/* 现代化侧边栏菜单 */}
      <Transition appear show={navShow} as={Fragment} unmount={false}>
        <Dialog as="div" onClose={setNavShow} unmount={false}>
          {/* 背景遮罩 */}
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            unmount={false}
          >
            <div className="fixed inset-0 z-60 bg-black/40 backdrop-blur-xs" />
          </TransitionChild>

          {/* 侧边栏面板 */}
          <TransitionChild
            as={Fragment}
            enter="transition ease-out duration-300 transform"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transition ease-in duration-200 transform"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
            unmount={false}
          >
            <DialogPanel className="paper-popover fixed right-0 top-0 z-70 h-full w-80 max-w-[85vw] overflow-y-auto border-l">
              {/* 关闭按钮 */}
              <div className="flex justify-end p-4">
                <button
                  className="group relative rounded-full p-3 transition-colors duration-200 hover:bg-paper-inset"
                  aria-label="Close Menu"
                  onClick={() => setNavShow(false)}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    className="h-6 w-6 text-gray-600 transition-colors duration-200 group-hover:text-gray-900"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 导航菜单 */}
              <nav className="flex flex-col space-y-2 px-6 pb-6">
                {headerNavLinks.map((link, index) => (
                  <TransitionChild
                    key={link.key}
                    as={Fragment}
                    enter="transition ease-out duration-300"
                    enterFrom="opacity-0 translate-x-4"
                    enterTo="opacity-100 translate-x-0"
                    leave="transition ease-in duration-200"
                    leaveFrom="opacity-100 translate-x-0"
                    leaveTo="opacity-0 translate-x-4"
                    unmount={false}
                  >
                    <div style={{ transitionDelay: `${index * 50}ms` }}>
                      <Link
                        href={link.href}
                        aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
                        className={clsx(
                          'group relative flex items-center rounded-xl px-4 py-4 text-lg font-medium transition-all duration-200',
                          'hover:bg-paper-inset hover:text-paper-accent',
                          isActivePath(pathname, link.href) ? 'bg-paper-inset text-paper-accent' : 'text-paper-ink'
                        )}
                        onClick={() => setNavShow(false)}
                      >
                        {/* 活跃状态指示器 */}
                        {isActivePath(pathname, link.href) && (
                          <div className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-paper-accent" />
                        )}

                        <span className="relative z-10 ml-2">{t(link.key)}</span>

                        {/* 悬停箭头 */}
                        <svg
                          className="ml-auto h-5 w-5 translate-x-0 transform opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Link>
                    </div>
                  </TransitionChild>
                ))}
              </nav>

              <div className="px-6 py-3">
                <LanguageSwitcher inDrawer />
              </div>
            </DialogPanel>
          </TransitionChild>
        </Dialog>
      </Transition>
    </>
  );
});

MobileNav.displayName = 'MobileNav';

export default MobileNav;
