'use client';

import { NextIntlClientProvider } from 'next-intl';
import BackgroundToggle from '@/components/header/BackgroundToggle';
import ThemeSwitcher from '@/components/header/ThemeSwitcher';
import { Background, Theme } from '@/messages/zh.json';

export default function AdminAppearance() {
  return (
    <NextIntlClientProvider locale="zh" messages={{ Background, Theme }} timeZone="Asia/Shanghai">
      <ThemeSwitcher />
      <BackgroundToggle />
    </NextIntlClientProvider>
  );
}
