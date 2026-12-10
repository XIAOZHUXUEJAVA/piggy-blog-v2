export const paperColors = {
  light: { base: '#fdfdf9', paper: '#fffffc', ink: '#272d28', muted: '#667066' },
  dark: { base: '#101113', paper: '#191a1d', ink: '#e9e6e2', muted: '#b2afb7' },
} as const;

export function darkPaperAccent(accent: string) {
  return `color-mix(in srgb, ${accent} 55%, #f3f2f6)`;
}
