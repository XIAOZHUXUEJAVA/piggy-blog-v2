import { getTranslations } from 'next-intl/server';
import type messages from '@/messages/en.json';
import PhotosGalleryView from './PhotosGalleryView';

const previewPhotoDir = '/static/images/about/snapshot-previews';
type PhotoAlt = keyof typeof messages.Photos.alt;
type Photo = {
  src: string;
  alt: PhotoAlt;
  width: number;
  height: number;
  painted?: { src: string; alt: PhotoAlt };
};

// The sample groups are editorial labels, not capture dates.
const photoGroups = [
  {
    id: 'today',
    label: 'today',
    photos: [
      { src: '/about-clouds-original.webp', alt: 'cloudsAlt', width: 1032, height: 688, painted: { src: '/about-clouds-painted.webp', alt: 'cloudsPaintedAlt' } },
      { src: `${previewPhotoDir}/coast.webp`, alt: 'coastAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/mountains.webp`, alt: 'mountainsAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/lighthouse.webp`, alt: 'lighthouseAlt', width: 4644, height: 3318 },
      { src: `${previewPhotoDir}/poppies.webp`, alt: 'poppiesAlt', width: 6289, height: 4205 },
      { src: `${previewPhotoDir}/waterfall.webp`, alt: 'waterfallAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/sunrise.webp`, alt: 'sunriseAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/night-mountain.webp`, alt: 'nightMountainAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/autumn-forest.webp`, alt: 'autumnForestAlt', width: 3000, height: 2000 },
      { src: `${previewPhotoDir}/city-night.webp`, alt: 'cityNightAlt', width: 5882, height: 3860 },
      { src: `${previewPhotoDir}/turquoise-lake.webp`, alt: 'turquoiseLakeAlt', width: 2400, height: 1600 },
      { src: `${previewPhotoDir}/coastal-cliffs.webp`, alt: 'coastalCliffsAlt', width: 2400, height: 3151 },
      { src: `${previewPhotoDir}/foggy-road.webp`, alt: 'foggyRoadAlt', width: 2400, height: 3600 },
      { src: `${previewPhotoDir}/palm-beach.webp`, alt: 'palmBeachAlt', width: 2400, height: 1800 },
      { src: `${previewPhotoDir}/dusk-lake.webp`, alt: 'duskLakeAlt', width: 2400, height: 1800 },
    ],
  },
  {
    id: 'last-week',
    label: 'lastWeek',
    photos: [
      { src: `${previewPhotoDir}/forest.webp`, alt: 'forestAlt', width: 900, height: 900 },
      { src: '/about-street-original.webp', alt: 'streetAlt', width: 1032, height: 688, painted: { src: '/about-street-painted.webp', alt: 'streetPaintedAlt' } },
      { src: `${previewPhotoDir}/dunes.webp`, alt: 'dunesAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/baikal-cliffs.webp`, alt: 'baikalCliffsAlt', width: 4912, height: 3264 },
      { src: `${previewPhotoDir}/snowy-annapurna.webp`, alt: 'snowyAnnapurnaAlt', width: 9437, height: 3601 },
      { src: `${previewPhotoDir}/meadow.webp`, alt: 'meadowAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/lake.webp`, alt: 'lakeAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/mountain-valley.webp`, alt: 'mountainValleyAlt', width: 900, height: 900 },
      { src: `${previewPhotoDir}/rapanui-sunset.webp`, alt: 'rapanuiSunsetAlt', width: 5148, height: 3033 },
      { src: `${previewPhotoDir}/quebec-street.webp`, alt: 'quebecStreetAlt', width: 1996, height: 2817 },
      { src: `${previewPhotoDir}/mountain-river.webp`, alt: 'mountainRiverAlt', width: 2400, height: 3600 },
      { src: `${previewPhotoDir}/winter-trail.webp`, alt: 'winterTrailAlt', width: 2400, height: 3200 },
      { src: `${previewPhotoDir}/red-dunes.webp`, alt: 'redDunesAlt', width: 2400, height: 3840 },
      { src: `${previewPhotoDir}/fjord-house.webp`, alt: 'fjordHouseAlt', width: 2400, height: 1595 },
      { src: `${previewPhotoDir}/lavender-field.webp`, alt: 'lavenderFieldAlt', width: 2400, height: 1600 },
    ],
  },
] satisfies { id: string; label: 'today' | 'lastWeek'; photos: Photo[] }[];

export default async function PhotosGallery() {
  const t = await getTranslations('Photos');

  const groups = photoGroups.map(({ id, label, photos }) => ({
    id,
    title: t(label),
    count: t('count', { count: photos.length }),
    photos: photos.map(({ src, alt, width, height, painted }) => {
      const name = t(`alt.${alt}`);
      return {
        width,
        height,
        image: {
          src,
          alt: name,
          painted: painted && { src: painted.src, alt: t(`alt.${painted.alt}`) },
          zoomLabel: t('zoomImage', { name }),
          hint: t(painted ? 'zoomSwapHint' : 'zoomHint'),
        },
      };
    }),
  }));

  return (
    <PhotosGalleryView
      groups={groups}
      labels={{
        layout: t('layout'),
        grouped: t('grouped'),
        masonry: t('masonry'),
        instructions: t('instructions'),
        credits: t('credits'),
        closePhoto: t('closePhoto'),
      }}
      versionLabels={{
        group: t('photoVersion'),
        original: t('original'),
        painted: t('painted'),
      }}
      creditsHref={`${previewPhotoDir}/credits.html`}
    />
  );
}
