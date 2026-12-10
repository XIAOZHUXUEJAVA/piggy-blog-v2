import type { PostSummary } from '@/data/published-content';

export function groupPostsByYear(posts: PostSummary[]) {
  const groups = new Map<number, PostSummary[]>();

  for (const post of posts) {
    const year = new Date(post.date).getUTCFullYear();
    const entries = groups.get(year) ?? [];
    entries.push(post);
    groups.set(year, entries);
  }

  return [...groups.entries()]
    .sort(([first], [second]) => second - first)
    .map(([year, entries]) => ({ year, posts: entries }));
}
