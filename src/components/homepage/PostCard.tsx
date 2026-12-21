import Image from 'next/image';
import { FileText } from 'lucide-react';
import type { PostSummary } from '@/data/published-content';
import Link from '@/components/ui/Link';
import { formatPostDate } from '@/utils/formatDate';
import styles from './PostCard.module.css';

const covers: Record<string, string> = {
  gemini: 'nebula',
  think_AI: 'notebook',
  fastdfs: 'server',
  hospital: 'hospital',
  idea_git: 'workspace',
  ssh_server_upgrade: 'server',
  ssh_server_upgrade_2: 'network',
};

export default function PostCard({ post }: { post: PostSummary }) {
  const cover = Array.isArray(post.images) ? post.images[0] : post.images;
  const src =
    typeof cover === 'string' && cover ? cover : `/static/images/home/${covers[post.slug] ?? 'notebook'}.webp`;
  const local = src.startsWith('/') && !src.startsWith('//');

  return (
    <Link href={`/blog/${post.slug}`} className={`${styles.card} ${styles.compact}`}>
      <div className={styles.cover}>
        <Image
          src={local ? `${process.env.BASE_PATH || ''}${src}` : src}
          alt=""
          fill
          sizes="76px"
          unoptimized={!local}
        />
      </div>
      <div className={styles.caption}>
        <h3 className={styles.postTitle}>
          <FileText size={15} aria-hidden="true" />
          <span>{post.title}</span>
        </h3>
        <div className={styles.meta}>
          <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        </div>
        {post.tags.length > 0 && (
          <span className={styles.topic}>
            {post.tags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </span>
        )}
      </div>
    </Link>
  );
}
