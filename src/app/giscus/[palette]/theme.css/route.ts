import { palettes } from '@/utils/palettes';
import { darkPaperAccent, paperColors } from '@/utils/paperColors';

export function generateStaticParams() {
  return palettes.flatMap(({ id }) => [{ palette: id }, { palette: `${id}-dark` }]);
}

export async function GET(_request: Request, { params }: { params: Promise<{ palette: string }> }) {
  const { palette } = await params;
  const paletteId = palette.replace(/-dark$/, '');
  const dark = paletteId !== palette;
  const accent = palettes.find(({ id }) => id === paletteId)?.color;
  if (!accent) return new Response(null, { status: 404 });

  const scheme = dark ? 'dark' : 'light';
  const { paper, ink, muted } = paperColors[scheme];
  const border = dark ? '#424148' : '#d8d9d5';
  const subtleBorder = dark ? '#33343a' : '#e6e7e2';
  const themeAccent = dark ? darkPaperAccent(accent) : accent;

  // Giscus runs in a separate document and reads Primer variables from its theme stylesheet.
  const css = `@import url('https://giscus.app/themes/${scheme}.css');

main {
  --paper-accent: ${themeAccent};
  --paper-accent-hover: color-mix(in srgb, var(--paper-accent) 70%, ${ink});
  --paper-tint: color-mix(in srgb, var(--paper-accent) 10%, ${paper});
  --color-fg-default: ${ink};
  --color-fg-muted: ${muted};
  --color-fg-subtle: ${muted};
  --color-canvas-default: ${paper};
  --color-canvas-overlay: ${paper};
  --color-canvas-inset: var(--paper-tint);
  --color-canvas-subtle: var(--paper-tint);
  --color-border-default: ${border};
  --color-border-muted: ${subtleBorder};
  --color-btn-text: var(--paper-accent-hover);
  --color-btn-bg: var(--paper-tint);
  --color-btn-border: var(--color-border-default);
  --color-btn-hover-bg: var(--color-canvas-default);
  ${dark ? `--color-btn-primary-text: ${paper};\n  ` : ''}--color-btn-primary-bg: var(--paper-accent-hover);
  --color-btn-primary-hover-bg: color-mix(in srgb, var(--paper-accent-hover) 90%, ${ink});
  --color-btn-primary-selected-bg: var(--paper-accent-hover);
  --color-accent-fg: var(--paper-accent-hover);
  --color-accent-emphasis: var(--paper-accent-hover);
  --color-accent-muted: color-mix(in srgb, var(--paper-accent) 45%, transparent);
  --color-accent-subtle: var(--paper-tint);
  --color-social-reaction-bg-reacted-hover: var(--paper-tint);
}
`;

  return new Response(css, {
    headers: {
      'Content-Type': 'text/css; charset=utf-8',
      'Access-Control-Allow-Origin': 'https://giscus.app',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
