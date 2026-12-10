import { rssResponse } from '@/data/rss';
import siteMetadata from '@/data/siteMetadata';
import { getTagStaticParams, taggedPosts } from '@/data/tagged-posts';
import { tagFeedPath, tagPath } from '@/utils/article-paths';

export function generateStaticParams() {
  return getTagStaticParams();
}

export async function GET(_request: Request, { params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const posts = taggedPosts.get(tag);
  if (!posts) return new Response(null, { status: 404 });
  return rssResponse(posts, tagFeedPath(tag), tagPath(tag), `${tag} | ${siteMetadata.title}`);
}
