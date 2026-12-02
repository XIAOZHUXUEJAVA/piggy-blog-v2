'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './hyper-text.module.css';

const DEFAULT_CHARACTER_SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// Adapted from Magic UI Hyper Text: https://magicui.design/docs/components/hyper-text
export function HyperText({
  children,
  className,
  duration = 800,
  delay = 0,
  animateOnHover = true,
  startOnView = false,
  characterSet = DEFAULT_CHARACTER_SET,
}: {
  children: string;
  className?: string;
  duration?: number;
  delay?: number;
  animateOnHover?: boolean;
  startOnView?: boolean;
  characterSet?: readonly string[];
}) {
  const [scramble, setScramble] = useState<{ source: string; value: string } | null>(null);
  const animationFrame = useRef<number | null>(null);
  const elementRef = useRef<HTMLSpanElement>(null);

  const startAnimation = useCallback(() => {
    if (animationFrame.current !== null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const letters = Array.from(children);
    const alphabet = characterSet.length ? characterSet : DEFAULT_CHARACTER_SET;
    let startTime: number | null = null;

    const animate = (time: number) => {
      startTime ??= time;
      const progress = duration > 0 ? Math.min((time - startTime) / duration, 1) : 1;

      if (progress === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setScramble(null);
        animationFrame.current = null;
        return;
      }

      setScramble({
        source: children,
        value: letters
          .map((letter, index) =>
            /\s/.test(letter) || index < Math.floor(progress * letters.length)
              ? letter
              : alphabet[Math.floor(Math.random() * alphabet.length)]
          )
          .join(''),
      });
      animationFrame.current = requestAnimationFrame(animate);
    };

    animationFrame.current = requestAnimationFrame(animate);
  }, [children, duration, characterSet]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const start = () => {
      timeout = setTimeout(startAnimation, delay);
    };
    const observer = startOnView
      ? new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            observer?.disconnect();
            start();
          },
          { threshold: 0.3 }
        )
      : null;
    if (observer && elementRef.current) observer.observe(elementRef.current);
    else start();

    return () => {
      window.clearTimeout(timeout);
      observer?.disconnect();
      if (animationFrame.current !== null) {
        cancelAnimationFrame(animationFrame.current);
        animationFrame.current = null;
      }
    };
  }, [children, delay, startAnimation, startOnView]);

  return (
    <span
      ref={elementRef}
      className={`${styles.root}${className ? ` ${className}` : ''}`}
      onMouseEnter={animateOnHover ? startAnimation : undefined}
    >
      <span className="sr-only">{children}</span>
      <span className={styles.visual} aria-hidden="true">
        <span className={styles.placeholder}>{children}</span>
        <span className={styles.scramble}>{scramble?.source === children ? scramble.value : children}</span>
      </span>
    </span>
  );
}
