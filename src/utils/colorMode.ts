export const colorModes = ['light', 'dark', 'system'] as const;
export type ColorMode = (typeof colorModes)[number];

export const defaultColorMode: ColorMode = 'system';
export const colorModeStorageKey = 'piggy-color-mode';
export const colorModeChangeEvent = 'piggy:color-mode-change';
export const systemDarkQuery = '(prefers-color-scheme: dark)';

function isColorMode(value: unknown): value is ColorMode {
  return colorModes.some((mode) => mode === value);
}

export function getColorMode(): ColorMode {
  const mode = document.documentElement.dataset.colorMode;
  return isColorMode(mode) ? mode : defaultColorMode;
}

export function subscribeToColorMode(sync: () => void) {
  window.addEventListener(colorModeChangeEvent, sync);
  return () => window.removeEventListener(colorModeChangeEvent, sync);
}

function resolveColorScheme(mode: ColorMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return window.matchMedia(systemDarkQuery).matches ? 'dark' : 'light';
}

export function applyColorMode(preference: unknown, persist = true) {
  const mode = isColorMode(preference) ? preference : defaultColorMode;
  const scheme = resolveColorScheme(mode);
  const { dataset } = document.documentElement;
  const changed = dataset.colorMode !== mode || dataset.colorScheme !== scheme;

  dataset.colorMode = mode;
  dataset.colorScheme = scheme;

  if (persist) {
    try {
      localStorage.setItem(colorModeStorageKey, mode);
    } catch {
      // The current document still honors the selection without storage.
    }
  }
  if (changed) window.dispatchEvent(new Event(colorModeChangeEvent));
}

export function selectColorMode(mode: ColorMode) {
  if (
    document.documentElement.dataset.colorScheme === resolveColorScheme(mode) ||
    typeof document.startViewTransition !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    applyColorMode(mode);
    return;
  }

  document.startViewTransition(() => applyColorMode(mode));
}

// Resolve the saved preference before drawing the page, even if storage is unavailable.
export const colorModeInitScript = `(() => {
  let mode = ${JSON.stringify(defaultColorMode)};
  try {
    const saved = localStorage.getItem(${JSON.stringify(colorModeStorageKey)});
    if (${JSON.stringify(colorModes)}.includes(saved)) mode = saved;
  } catch {}
  const scheme = mode === 'system' ? (matchMedia(${JSON.stringify(systemDarkQuery)}).matches ? 'dark' : 'light') : mode;
  document.documentElement.dataset.colorMode = mode;
  document.documentElement.dataset.colorScheme = scheme;
})();`;
