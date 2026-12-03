import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { preload } from 'react-dom';
import '@/css/tailwind.css';
import '@/css/chinese-fonts.css';
import '@/css/paper-theme.css';
import '@/css/paper-palettes.css';
import PaperBackground from '@/components/ui/PaperBackground';
import { backgroundInitScript } from '@/utils/paperBackground';
import { defaultPalette, paletteInitScript } from '@/utils/palettes';

const mapleMono = localFont({
  src: [
    { path: './fonts/maple-mono/maple-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/maple-mono/maple-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/maple-mono/maple-mono-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/maple-mono/maple-mono-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  fallback: [],
  adjustFontFallback: false,
  variable: '--font-maple-mono',
});

const chineseUiFont = new URL('./fonts/piggy-zh/piggy-zh-ui.woff2', import.meta.url).href;

export default function PaperDocument({ lang, children }: { lang: 'zh-CN' | 'en'; children: ReactNode }) {
  if (lang === 'zh-CN') {
    preload(chineseUiFont, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  }

  return (
    <html
      lang={lang}
      className={mapleMono.variable + ' scroll-smooth'}
      data-scroll-behavior="smooth"
      data-palette={defaultPalette}
      data-paper-background="on"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: paletteInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: backgroundInitScript }} />
      </head>
      <body className="isolate pl-[calc(100vw-100%)] antialiased">
        <PaperBackground />
        {children}
      </body>
    </html>
  );
}
