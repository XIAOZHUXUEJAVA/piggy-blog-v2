'use client';

import { cloneElement, useEffect, useRef, type ReactElement } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import Zoom from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import styles from './SceneryScene.module.css';

type ModalState = 'LOADED' | 'LOADING' | 'UNLOADED' | 'UNLOADING';

export default function SceneryImage({
  src,
  alt,
  zoomImage,
}: {
  src: string;
  alt: string;
  zoomImage: { src: string; srcSet?: string };
}) {
  const t = useTranslations('AboutStudio');
  const resumeTimer = useRef(0);
  const warmed = useRef(false);

  // rmiz starts fetching the zoom image on click; warming it on hover/focus makes the sharp swap nearly instant.
  const warmZoomImage = () => {
    if (warmed.current) return;
    warmed.current = true;
    const image = new window.Image();
    image.sizes = '100vw';
    if (zoomImage.srcSet) image.srcset = zoomImage.srcSet;
    image.src = zoomImage.src;
    image.decode?.().catch(() => {});
  };

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  return (
    <Zoom
      a11yNameButtonZoom={t('zoomImage', { name: alt })}
      a11yNameButtonUnzoom={t('closeImage')}
      classDialog={styles.photoZoom}
      zoomImg={{ src: zoomImage.src, srcSet: zoomImage.srcSet, alt }}
      zoomMargin={24}
      onZoomChange={(zoomed) => {
        const root = document.querySelector('[data-about-ready]');
        if (!root) return;
        window.clearTimeout(resumeTimer.current);
        if (zoomed) {
          root.setAttribute('data-about-zoomed', '');
        } else {
          // rmiz drops zoomImg while unzooming; keep the scene pause until the 300ms return transition ends.
          resumeTimer.current = window.setTimeout(() => root.removeAttribute('data-about-zoomed'), 340);
        }
      }}
      ZoomContent={({
        img,
        buttonUnzoom,
        isZoomImgLoaded,
        modalState,
      }: {
        img: ReactElement | null;
        buttonUnzoom: ReactElement<HTMLButtonElement>;
        isZoomImgLoaded: boolean;
        modalState: ModalState;
      }) => (
        <>
          {img && (modalState === 'UNLOADING' || (modalState === 'LOADING' && isZoomImgLoaded))
            ? cloneElement(img, { src: zoomImage.src, srcSet: zoomImage.srcSet })
            : img}
          {buttonUnzoom}
        </>
      )}
    >
      <Image
        src={src}
        alt={alt}
        width={1086}
        height={1448}
        sizes="(max-width: 430px) 35vw, 168px"
        onPointerEnter={warmZoomImage}
        onFocus={warmZoomImage}
      />
    </Zoom>
  );
}
