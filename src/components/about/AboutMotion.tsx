'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { attachAboutMotion, scrollToAboutExplore } from '@/utils/aboutMotion';

interface ExploreControls {
  reveal: () => void;
  hide: () => void;
}

export const AboutExploreContext = createContext<ExploreControls | null>(null);

export default function AboutMotion({
  children,
  showcase,
  className,
}: {
  children: ReactNode;
  showcase: ReactNode;
  className: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const explore = useRef<HTMLDivElement>(null);
  const [exploreOpen, setExploreOpen] = useState(true);
  const [scrollRequest, setScrollRequest] = useState(0);
  const revealExplore = useCallback(() => {
    setExploreOpen(true);
    setScrollRequest((request) => request + 1);
  }, []);
  const hideExplore = useCallback(() => setExploreOpen(false), []);

  useEffect(() => {
    if (root.current) return attachAboutMotion(root.current);
  }, []);

  useEffect(() => {
    if (!exploreOpen || !scrollRequest) return;
    const section = explore.current?.querySelector<HTMLElement>('#about-explore');
    if (section) return scrollToAboutExplore(section);
  }, [exploreOpen, scrollRequest]);

  return (
    <AboutExploreContext value={{ reveal: revealExplore, hide: hideExplore }}>
      <div ref={root} className={className} data-about-collapsed={exploreOpen ? undefined : ''}>
        {children}
        <div ref={explore} hidden={!exploreOpen}>
          {showcase}
        </div>
      </div>
    </AboutExploreContext>
  );
}
