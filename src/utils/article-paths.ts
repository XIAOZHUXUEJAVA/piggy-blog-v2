import { slug as slugify } from 'github-slugger';

export function articlePath(slug: string) {
  return '/blog/' + slug.split('/').map(encodeURIComponent).join('/');
}

export function tagPath(tag: string) {
  return '/tags/' + encodeURIComponent(tag);
}

export function tagFeedPath(tag: string) {
  return tagPath(tag) + '/feed.xml';
}

export function tagSlugs(tags: string[]) {
  return [...new Set(tags.map((tag) => slugify(tag)).filter(Boolean))];
}
