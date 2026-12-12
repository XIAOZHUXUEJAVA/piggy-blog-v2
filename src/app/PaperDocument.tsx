import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { preload } from 'react-dom';
import '@/css/tailwind.css';
import '@/css/chinese-fonts.css';
import '@/css/paper-theme.css';
import '@/css/paper-header.css';
import '@/css/paper-reading.css';
import '@/css/paper-palettes.css';
import '@/css/paper-dark.css';
import PaperBackground from '@/components/ui/PaperBackground';
import { darkPaperAccent, paperColors } from '@/utils/paperColors';
import { defaultPalette, palettes } from '@/utils/palettes';
import PaperPreferences from './PaperPreferences';

function rgbChannels(color: string) {
  return [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16)).join(' ');
}

function paperColorVariables(scheme: keyof typeof paperColors) {
  const { base, paper, ink, muted } = paperColors[scheme];
  return `
    --paper-base-rgb: ${rgbChannels(base)};
    --paper-solid: ${paper};
    --paper-solid-rgb: ${rgbChannels(paper)};
    --paper-ink: ${ink};
    --paper-ink-rgb: ${rgbChannels(ink)};
    --paper-muted: ${muted};
  `;
}

const paperColorStyles = `
  :root {
    ${paperColorVariables('light')}
    --paper-palette-accent: ${palettes[0].color};
  }
  ${palettes.map(({ id, color }) => `:root[data-palette='${id}'] { --paper-palette-accent: ${color}; }`).join('\n  ')}
  @media screen {
    :root[data-color-scheme='dark'] { ${paperColorVariables('dark')} }
    :root[data-color-scheme='dark'][data-palette] {
      --paper-accent: ${darkPaperAccent('var(--paper-palette-accent)')};
    }
  }
`;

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
      suppressHydrationWarning
    >
      <style href="paper-theme-colors" precedence="default">{paperColorStyles}</style>
      <body className="isolate antialiased">
        <PaperPreferences />
        <PaperBackground />
        {children}
      </body>
    </html>
  );
}
