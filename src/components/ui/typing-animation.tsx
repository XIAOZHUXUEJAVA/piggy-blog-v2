'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './typing-animation.module.css';

// Single-play adaptation of Magic UI Typing Animation, preserving the text's layout.
export function TypingAnimation({
  children,
  duration = 100,
  delay = 0,
  onComplete,
}: {
  children: string;
  duration?: number;
  delay?: number;
  onComplete?: () => void;
}) {
  const elementRef = useRef<HTMLSpanElement>(null);
  const [displayedText, setDisplayedText] = useState('');
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const letters = Array.from(children);
    let timeout: ReturnType<typeof setTimeout>;
    let index = 0;
    let completed = false;

    const finish = () => {
      clearTimeout(timeout);
      setDisplayedText(children);
      if (!completed) {
        completed = true;
        onCompleteRef.current?.();
      }
    };
    const typeNext = () => {
      if (preference.matches) return finish();
      index += 1;
      setDisplayedText(letters.slice(0, index).join(''));
      if (index < letters.length) timeout = setTimeout(typeNext, Math.max(0, duration));
      else finish();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setDisplayedText('');
        timeout = setTimeout(typeNext, Math.max(0, delay));
      },
      { threshold: 0.3 }
    );
    const onPreferenceChange = () => {
      if (preference.matches) {
        observer.disconnect();
        finish();
      }
    };

    if (preference.matches) finish();
    else if (elementRef.current) observer.observe(elementRef.current);
    preference.addEventListener('change', onPreferenceChange);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      preference.removeEventListener('change', onPreferenceChange);
    };
  }, [children, duration, delay]);

  return (
    <span ref={elementRef}>
      <span className="sr-only">{children}</span>
      <span className={styles.visual} aria-hidden="true">
        <span className={styles.placeholder}>{children}</span>
        <span className={styles.typed}>
          {displayedText}
          {displayedText !== children && <span className={styles.cursor}>|</span>}
        </span>
      </span>
    </span>
  );
}
