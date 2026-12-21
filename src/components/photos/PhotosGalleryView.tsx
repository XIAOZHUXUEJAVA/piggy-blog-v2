'use client';

import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import SceneryImage, { type SceneryImageProps } from './SceneryImage';
import styles from './PhotosGallery.module.css';

const Masonry = lazy(() => import('./masonry/Masonry'));
const masonrySizes = '(max-width: 563px) min(190px, calc((100vw - 3.125rem) / 2)), 190px';
const modes = ['grouped', 'masonry'] as const;

type Mode = (typeof modes)[number];
type Photo = {
  image: Pick<SceneryImageProps, 'src' | 'alt' | 'painted' | 'zoomLabel' | 'hint'>;
  width: number;
  height: number;
};
type Group = { id: string; title: string; count: string; photos: Photo[] };
type Props = {
  groups: Group[];
  labels: Record<'layout' | 'grouped' | 'masonry' | 'instructions' | 'credits' | 'closePhoto', string>;
  versionLabels: SceneryImageProps['versionLabels'];
  creditsHref: string;
};

function LayoutSwitch({ labels, onChange }: { labels: Props['labels']; onChange: (mode: Mode) => void }) {
  const [selected, setSelected] = useState<Mode>('grouped');
  const thumb = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Keep thumbnail remounts out of the slide. A reversal supersedes the previous selection.
    let current = true;
    const slide = thumb.current?.getAnimations()[0];
    const apply = () => {
      if (current) startTransition(() => onChange(selected));
    };
    if (slide) void slide.finished.then(apply, apply);
    else apply();
    return () => { current = false; };
  }, [selected, onChange]);

  return (
    <div className={styles.layoutControl} role="group" aria-label={labels.layout}>
      <span ref={thumb} className={styles.thumb} aria-hidden="true" />
      {modes.map((option) => (
        <button key={option} type="button" aria-pressed={selected === option} onClick={() => setSelected(option)}>
          {labels[option]}
        </button>
      ))}
    </div>
  );
}

export default function PhotosGalleryView({ groups, labels, versionLabels, creditsHref }: Props) {
  const [mode, setMode] = useState<Mode>('grouped');
  const [galleryWidth, setGalleryWidth] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);
  const imageLabels = { closeLabel: labels.closePhoto, versionLabels };

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const observer = new ResizeObserver(([entry]) => setGalleryWidth(entry.contentRect.width));
    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={galleryRef} className={styles.gallery}>
      <p className="sr-only">{labels.instructions}</p>
      <LayoutSwitch labels={labels} onChange={setMode} />
      <Suspense fallback={null}>
        {mode === 'grouped' ? groups.map(({ id, title, count, photos }) => (
          <section key={id} aria-labelledby={`photos-${id}`}>
            <div className={styles.groupHeading}>
              <h2 id={`photos-${id}`}>{title}</h2>
              <span className={styles.count}>{count}</span>
            </div>
            <div className={styles.grid}>
              {photos.map(({ image }) => (
                <SceneryImage key={image.src} {...image} {...imageLabels} />
              ))}
            </div>
          </section>
        )) : (
          <Masonry
            items={groups.flatMap(({ photos }) => photos.map(({ width, height, image }) => ({
              id: image.src,
              img: image.src,
              width,
              height,
              content: (
                <SceneryImage {...image} {...imageLabels} aspectRatio={`${width} / ${height}`} sizes={masonrySizes} />
              ),
            })))}
            gap={8}
            columns={galleryWidth > 0 && galleryWidth <= 563 ? 2 : 'auto'}
            columnWidth={168}
            animateFrom="none"
            revealOnScroll={false}
            hoverEffect="none"
            lightbox={false}
            draggable={false}
          />
        )}
      </Suspense>
      <a className={styles.credits} href={creditsHref}>{labels.credits}</a>
    </div>
  );
}
