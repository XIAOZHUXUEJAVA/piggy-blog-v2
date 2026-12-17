'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import PixelSwap from './PixelSwap';
import RefineFrame from './RefineFrame';
import styles from './SceneryScene.module.css';

type Photo = { src: string; alt: string };
type Version = 'original' | 'painted';
type ZoomFrame = { aspect: number; thumbnails: Record<Version, string> };
export type SceneryImageProps = Photo & {
  painted?: Photo;
  aspectRatio?: string;
  sizes?: string;
  hint: string;
  zoomLabel: string;
  closeLabel: string;
  versionLabels: Record<Version, string> & { group: string };
};
const gridSizes = '(max-width: 540px) 50vw, (max-width: 880px) min(33vw, 184px), 227px';
const zoomDuration = 620;
const zoomEasing = 'cubic-bezier(0.25, 0.55, 0.3, 1)';
const expandedFrame = { transform: 'none', clipPath: 'inset(0 round 8px)' };
type Rect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

function rectOf(element: Element): Rect {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
}

function thumbnailFrame(tile: Rect, frame: Rect) {
  // Keep the image undistorted and mask the surplus to match the thumbnail crop.
  const scale = Math.max(tile.width / frame.width, tile.height / frame.height);
  const x = tile.left - frame.left + (tile.width - frame.width * scale) / 2;
  const y = tile.top - frame.top + (tile.height - frame.height * scale) / 2;
  const vertical = Math.max(0, (frame.height - tile.height / scale) / 2);
  const horizontal = Math.max(0, (frame.width - tile.width / scale) / 2);
  return {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    clipPath: `inset(${vertical}px ${horizontal}px round ${6 / scale}px)`,
  };
}

export default function SceneryImage({
  src,
  alt,
  painted,
  aspectRatio = '1',
  sizes = gridSizes,
  hint,
  zoomLabel,
  closeLabel,
  versionLabels,
}: SceneryImageProps) {
  const media = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const activeAnimation = useRef<Animation | null>(null);
  const closePending = useRef(false);
  const zoomOrigin = useRef<Rect | null>(null);
  const [entered, setEntered] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [zoomed, setZoomed] = useState<ZoomFrame | null>(null);
  const [version, setVersion] = useState<Version>('original');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!media.current) return;
    // Lazy-loaded photos may decode before they reach the viewport. Keep the
    // sharpening animation for when the visitor can actually see it.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.08) return;
      setEntered(true);
      observer.disconnect();
    }, { threshold: 0.08 });
    observer.observe(media.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!zoomed || !zoomOrigin.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = dialog.current?.querySelector<HTMLElement>('[data-scenery-zoom-frame]');
    if (!frame) return;
    const destination = rectOf(frame);
    if (!destination.width || !destination.height) return;
    const animation = frame.animate([thumbnailFrame(zoomOrigin.current, destination), expandedFrame], {
      duration: zoomDuration,
      easing: zoomEasing,
    });
    activeAnimation.current = animation;
    return () => {
      activeAnimation.current?.cancel();
      activeAnimation.current = null;
    };
  }, [zoomed]);

  function openPhoto() {
    const modal = dialog.current;
    const tile = media.current;
    if (!modal || !tile || modal.open) return;
    const showingPainted = hovered && !!painted;
    const originalThumbnail = tile.querySelector<HTMLImageElement>('.refine-frame img');
    const paintedThumbnail = tile.querySelector<HTMLImageElement>('.pixel-swap__layer:last-child img');
    const thumbnail = showingPainted ? paintedThumbnail : originalThumbnail;
    const aspect = thumbnail?.naturalHeight ? thumbnail.naturalWidth / thumbnail.naturalHeight : 1;
    zoomOrigin.current = rectOf(tile);
    closePending.current = false;
    // Capture the frame once so switching versions doesn't replay the zoom.
    setZoomed({
      aspect,
      thumbnails: {
        original: originalThumbnail?.currentSrc || src,
        painted: paintedThumbnail?.currentSrc || painted?.src || '',
      },
    });
    // Freeze the previewed version before pointer-leave switches the thumbnail back.
    setVersion(showingPainted ? 'painted' : 'original');
    setHovered(false);
    modal.showModal();
  }

  function finishClose() {
    activeAnimation.current?.cancel();
    activeAnimation.current = null;
    setClosing(false);
    setZoomed(null);
    zoomOrigin.current = null;
    closePending.current = false;
    if (dialog.current?.open) dialog.current.close();
  }

  function closePhoto() {
    const modal = dialog.current;
    if (!modal?.open || closePending.current) return;
    closePending.current = true;
    const frame = modal.querySelector<HTMLElement>('[data-scenery-zoom-frame]');
    const tile = media.current && rectOf(media.current);
    if (!frame || !tile?.width || !tile.height || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose();
      return;
    }

    // Read both animated values before canceling, so closing mid-zoom stays continuous.
    const { transform, clipPath } = getComputedStyle(frame);
    activeAnimation.current?.cancel();
    const destination = rectOf(frame);
    if (!destination.width || !destination.height) {
      finishClose();
      return;
    }
    setClosing(true);
    const animation = frame.animate([{ transform, clipPath }, thumbnailFrame(tile, destination)], {
      duration: zoomDuration,
      easing: zoomEasing,
      fill: 'forwards',
    });
    activeAnimation.current = animation;
    animation.onfinish = finishClose;
  }

  const zoomPhoto = version === 'painted' && painted ? painted : { src, alt };
  const zoomThumbnail = zoomed?.thumbnails[version];

  const original = (
    <RefineFrame
      status={entered ? 'complete' : 'queued'}
      paused={!entered}
      showStatus={false}
      label={alt}
      aspectRatio={aspectRatio}
      radius={0}
      background="var(--paper-solid)"
      stageDuration={95}
    >
      <Image src={src} alt={alt} fill sizes={sizes} />
    </RefineFrame>
  );

  return (
    <>
      <figure
        className={styles.sceneryPhoto}
        data-scenery-photo
        data-photo-swap={painted ? '' : undefined}
        onPointerEnter={painted ? (event) => {
          if (!dialog.current?.open && event.pointerType !== 'touch') setHovered(true);
        } : undefined}
        onPointerLeave={painted ? () => setHovered(false) : undefined}
      >
        <div ref={media} className={styles.sceneryImage} style={{ aspectRatio }}>
          {painted ? (
            <PixelSwap
              intro={false}
              trigger="none"
              active={hovered}
              aspectRatio={aspectRatio}
              pixelSize={20}
              duration={450}
              pixelDuration={300}
              bounce={0.18}
              randomness={0.15}
              firstContent={original}
              secondContent={<Image src={painted.src} alt={painted.alt} fill sizes={sizes} loading="eager" />}
            />
          ) : original}
        </div>
        <button type="button" className={styles.sceneryTrigger} aria-label={zoomLabel} aria-haspopup="dialog" onClick={openPhoto} />
        <span className={styles.sceneryHint} aria-hidden="true">{hint}</span>
      </figure>
      <dialog
        ref={dialog}
        className={styles.sceneryDialog}
        data-scenery-dialog
        data-visible={zoomed ? '' : undefined}
        data-closing={closing ? '' : undefined}
        data-photo-variants={painted ? '' : undefined}
        aria-label={zoomLabel}
        onCancel={(event) => {
          event.preventDefault();
          closePhoto();
        }}
      >
        <div className={styles.sceneryBackdrop} aria-hidden="true" onClick={closePhoto} />
        {zoomed && (
          <div
            className={styles.sceneryZoomFrame}
            data-scenery-zoom-frame
            style={{
              '--photo-aspect': zoomed.aspect,
              backgroundImage: zoomThumbnail ? `url(${JSON.stringify(zoomThumbnail)})` : undefined,
            } as CSSProperties}
          >
            <Image
              key={zoomPhoto.src}
              src={zoomPhoto.src}
              alt={zoomPhoto.alt}
              fill
              sizes="(max-width: 1136px) 88vw, 1000px"
              loading="eager"
              className={styles.sceneryZoomedImage}
            />
          </div>
        )}
        {zoomed && painted && (
          <div className={styles.sceneryVersionControl} role="group" aria-label={versionLabels.group}>
            {(['original', 'painted'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={version === option}
                onClick={() => setVersion(option)}
                disabled={closing}
              >
                {versionLabels[option]}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className={styles.sceneryClose}
          aria-label={closeLabel}
          onClick={closePhoto}
          autoFocus
        >
          <span aria-hidden="true">×</span>
        </button>
      </dialog>
    </>
  );
}
