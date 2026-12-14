'use client';

import {
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type RefObject,
} from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import Zoom, { type UncontrolledProps } from 'react-medium-image-zoom';
import 'react-medium-image-zoom/dist/styles.css';
import styles from './SceneryScene.module.css';

type ZoomImage = { src: string; srcSet?: string };

type SceneryImageProps = {
  src: string;
  alt: string;
  zoomImage: ZoomImage;
};

type ZoomContentProps = Parameters<NonNullable<UncontrolledProps['ZoomContent']>>[0];

const SceneryZoomContext = createContext<{
  imageRef: RefObject<HTMLImageElement | null>;
  zoomImage: ZoomImage;
} | null>(null);

function SceneryZoomContent({ img, buttonUnzoom, isZoomImgLoaded, modalState }: ZoomContentProps) {
  const context = useContext(SceneryZoomContext);
  const imageRef = context?.imageRef;
  const isOpen = modalState !== 'UNLOADED';

  useEffect(() => {
    if (!isOpen) return;
    const root = imageRef?.current?.closest('[data-about-ready]');
    if (!root) return;

    root.setAttribute('data-about-zoomed', '');
    return () => root.removeAttribute('data-about-zoomed');
  }, [imageRef, isOpen]);

  // The library uses zoomImg in LOADED only. Keep the decoded image during transitions too.
  const isTransitioning = modalState === 'LOADING' || modalState === 'UNLOADING';
  const zoomImage = context?.zoomImage;
  const isImage = isValidElement<ComponentProps<'img'>>(img) && img.type === 'img';
  const modalImage =
    isImage && isTransitioning && isZoomImgLoaded && zoomImage
      ? cloneElement(img, { src: zoomImage.src, srcSet: zoomImage.srcSet })
      : img;

  return (
    <>
      {modalImage}
      {buttonUnzoom}
    </>
  );
}

export default function SceneryImage({ src, alt, zoomImage }: SceneryImageProps) {
  const t = useTranslations('AboutStudio');
  const imageRef = useRef<HTMLImageElement>(null);
  const warmedSource = useRef<ZoomImage | null>(null);

  function warmZoomImage() {
    const previous = warmedSource.current;
    if (previous?.src === zoomImage.src && previous.srcSet === zoomImage.srcSet) return;

    warmedSource.current = zoomImage;
    const image = new window.Image();
    if (zoomImage.srcSet) image.srcset = zoomImage.srcSet;
    image.src = zoomImage.src;
    image.decode().catch(() => {
      if (warmedSource.current === zoomImage) warmedSource.current = null;
    });
  }

  return (
    <SceneryZoomContext.Provider value={{ imageRef, zoomImage }}>
      <div
        onPointerEnter={warmZoomImage}
        onFocus={(event) => {
          if (event.currentTarget.contains(event.target)) warmZoomImage();
        }}
      >
        <Zoom
          a11yNameButtonZoom={t('zoomImage', { name: alt })}
          a11yNameButtonUnzoom={t('closeImage')}
          classDialog={styles.photoZoom}
          zoomImg={zoomImage}
          zoomMargin={24}
          ZoomContent={SceneryZoomContent}
        >
          <Image
            ref={imageRef}
            src={src}
            alt={alt}
            width={1086}
            height={1448}
            sizes="(max-width: 430px) 35vw, 168px"
          />
        </Zoom>
      </div>
    </SceneryZoomContext.Provider>
  );
}
