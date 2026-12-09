import { palettes } from '@/utils/palettes';

export function generateStaticParams() {
  return palettes.map(({ id }) => ({ palette: id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ palette: string }> }) {
  const { palette } = await params;
  const accent = palettes.find(({ id }) => id === palette)?.color;
  if (!accent) return new Response(null, { status: 404 });

  // Giscus runs in a separate document and reads Primer variables from its theme stylesheet.
  const css = `@import url('https://giscus.app/themes/light.css');

main {
  --paper-accent: ${accent};
  --paper-accent-hover: color-mix(in srgb, var(--paper-accent) 70%, #272d28);
  --paper-tint: color-mix(in srgb, var(--paper-accent) 10%, #fffffc);
  --color-fg-default: #272d28;
  --color-fg-muted: #667066;
  --color-fg-subtle: #667066;
  --color-canvas-default: #fffffc;
  --color-canvas-overlay: #fffffc;
  --color-canvas-inset: var(--paper-tint);
  --color-canvas-subtle: var(--paper-tint);
  --color-border-default: #d8d9d5;
  --color-border-muted: #e6e7e2;
  --color-btn-text: var(--paper-accent-hover);
  --color-btn-bg: var(--paper-tint);
  --color-btn-border: var(--color-border-default);
  --color-btn-hover-bg: var(--color-canvas-default);
  --color-btn-primary-bg: var(--paper-accent-hover);
  --color-btn-primary-hover-bg: color-mix(in srgb, var(--paper-accent-hover) 90%, #272d28);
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
