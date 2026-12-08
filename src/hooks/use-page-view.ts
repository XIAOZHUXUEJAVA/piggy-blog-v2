'use client';

import { useEffect, useState } from 'react';

const browserIdKey = 'piggy-blog-view-id';
let browserId: string | undefined;

function getBrowserId() {
  if (browserId) return browserId;

  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

  try {
    const saved = localStorage.getItem(browserIdKey);
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return (browserId = saved);
    browserId = newId();
    localStorage.setItem(browserIdKey, browserId);
  } catch {
    browserId ??= newId();
  }
  return browserId;
}

type ViewCounts = {
  views?: number;
  total?: number;
  today?: number;
  month?: number;
  mostViewed?: { slug: string; views: number };
};

export function usePageView(endpoint: string | null, showCounts = true) {
  const [counts, setCounts] = useState<ViewCounts | null>(null);

  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();

    async function countWhenVisible() {
      if (!endpoint || document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', countWhenVisible);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'X-Article-View-Id': getBrowserId() },
          signal: controller.signal,
        });
        if (!response.ok || !showCounts) return;
        const data: ViewCounts = await response.json();
        if (!controller.signal.aborted) setCounts(data);
      } catch {
        // Public pages remain usable when the counter is unavailable.
      }
    }

    document.addEventListener('visibilitychange', countWhenVisible);
    void countWhenVisible();
    return () => {
      document.removeEventListener('visibilitychange', countWhenVisible);
      controller.abort();
    };
  }, [endpoint, showCounts]);

  return counts;
}
