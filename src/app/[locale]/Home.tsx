import type { AuthorSummary, PostSummary } from '@/data/published-content';
import { FeaturedPosts, RecentPosts } from '@/components/homepage';
import GitHubActivity from '@/components/homepage/GitHubActivity';
import HomeIntro from '@/components/homepage/HomeIntro';
import featuredPostSlugs from '@/data/featuredPosts';
import siteMetadata from '@/data/siteMetadata';
import { tagSlugs } from '@/utils/article-paths';
import styles from '@/components/homepage/PaperSurface.module.css';

export default function Home({ posts, author }: { posts: PostSummary[]; author?: AuthorSummary }) {
  const featuredPosts = featuredPostSlugs.flatMap((slug) => posts.filter((post) => post.slug === slug));
  const topics = tagSlugs(posts.flatMap((post) => post.tags)).sort();

  return (
    <div className={styles.paper}>
      <HomeIntro author={author} postCount={posts.length} topicCount={topics.length} />
      <RecentPosts posts={posts} topics={topics} />
      <FeaturedPosts posts={featuredPosts} />
      <GitHubActivity />
      <footer className={styles.homeFooter}>
        <p>© {siteMetadata.author} · PiggyBlog</p>
      </footer>
    </div>
  );
}
