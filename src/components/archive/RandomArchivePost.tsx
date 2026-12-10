'use client';

import { useState, type AnimationEvent } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import { RefreshCw } from 'lucide-react';
import Link from '@/components/ui/Link';
import { TypingAnimation } from '@/components/ui/typing-animation';
import styles from './WritingArchive.module.css';

interface Props {
  posts: { slug: string; title: string; date: string }[];
}

export default function RandomArchivePost({ posts }: Props) {
  const t = useTranslations('WritingArchive');
  const format = useFormatter();
  const [index, setIndex] = useState(0);
  const [outputReady, setOutputReady] = useState(false);
  const [transition, setTransition] = useState<'leaving' | 'entering' | null>(null);
  const [rotation, setRotation] = useState(0);
  const post = posts[index] ?? posts[0];
  if (!post) return null;

  function showInitialPost() {
    setIndex(Math.floor(Math.random() * posts.length));
    setOutputReady(true);
  }

  function pickAnotherPost() {
    const offset = 1 + Math.floor(Math.random() * (posts.length - 1));
    setIndex((current) => (current + offset) % posts.length);
  }

  function draw() {
    if (transition) return;
    setRotation((current) => current + 360);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pickAnotherPost();
    } else {
      setTransition('leaving');
    }
  }

  function finishTransition(event: AnimationEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;

    if (transition === 'leaving') {
      pickAnotherPost();
      setTransition('entering');
    } else {
      setTransition(null);
    }
  }

  return (
    <div className={styles.pick}>
      <div className={styles.pickHeading}>
        <h3>
          <span className="sr-only">{t('random')}</span>
          <code className={styles.command} aria-hidden="true">
            <span>$ </span>
            <TypingAnimation duration={60} delay={250} onComplete={showInitialPost}>
              {'shuf -n 1 ~/blog'}
            </TypingAnimation>
          </code>
        </h3>
        {posts.length > 1 && (
          <button type="button" onClick={draw} disabled={!outputReady} aria-disabled={transition !== null}>
            <RefreshCw className={styles.shuffleIcon} size={13} style={{ transform: `rotate(${rotation}deg)` }} aria-hidden="true" />
            {t('shuffle')}
          </button>
        )}
      </div>
      <div
        className={styles.commandOutput}
        data-ready={outputReady}
        aria-hidden={!outputReady}
        aria-live="polite"
        aria-atomic="true"
      >
        <div className={styles.pickResult} data-transition={transition} onAnimationEnd={finishTransition}>
          <Link href={`/blog/${post.slug}`} className={styles.pickedTitle}>
            {post.title}
          </Link>
          <time dateTime={post.date}>
            {format.dateTime(new Date(post.date), { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}
          </time>
        </div>
      </div>
    </div>
  );
}
