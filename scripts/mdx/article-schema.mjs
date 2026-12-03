import { z } from 'zod';

const text = z.string().trim().min(1);
const date = z.preprocess((value) =>
  typeof value === 'string'
    ? value.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/, (_, year, month, day) =>
        [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-'))
    : value,
  z.union([z.iso.date(), z.iso.datetime({ offset: true }), z.date()]),
).transform((value) => new Date(value).toISOString());

export const articleSchema = z.object({
  title: text,
  date,
  tags: z.array(text).default([]),
  draft: z.boolean().default(false),
  summary: z.string().nullish().transform((value) => value || undefined),
  lastmod: date.optional(),
  authors: z.array(text).default(['default']),
  images: z.union([text, z.array(text)]).optional(),
  layout: z.enum(['PostLayout', 'PostSimple', 'PostBanner']).default('PostLayout'),
  canonicalUrl: z.url().optional(),
});
