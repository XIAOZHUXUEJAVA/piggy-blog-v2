import { posts } from '@/data/published-content';
import { rssResponse } from '@/data/rss';

export function GET() {
  return rssResponse(posts, '/feed.xml', '/archive');
}
