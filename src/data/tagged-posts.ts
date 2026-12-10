import { posts, type PostSummary } from './published-content';
import { tagSlugs } from '@/utils/article-paths';

export const taggedPosts = new Map<string, PostSummary[]>();

for (const post of posts) {
  for (const tag of tagSlugs(post.tags)) {
    const entries = taggedPosts.get(tag) ?? [];
    entries.push(post);
    taggedPosts.set(tag, entries);
  }
}

export function getTagStaticParams() {
  // Cache Components requires a sample even when no published articles have tags.
  const tags = taggedPosts.size ? [...taggedPosts.keys()] : ['_untagged'];
  return tags.map((tag) => ({ tag }));
}
