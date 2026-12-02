'use client';

import type { ComponentPropsWithoutRef } from 'react';
import { useTranslations } from 'next-intl';
import Zoom from 'react-medium-image-zoom';

export default function MarkdownImage({ alt = '', ...props }: ComponentPropsWithoutRef<'img'>) {
  const t = useTranslations('AboutStudio');

  return (
    <Zoom
      wrapElement="span"
      zoomMargin={24}
      a11yNameButtonZoom={t('zoomImage', { name: alt })}
      a11yNameButtonUnzoom={t('closeImage')}
    >
      {/* Markdown can link to remote images without dimensions. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt={alt} loading="lazy" {...props} />
    </Zoom>
  );
}
