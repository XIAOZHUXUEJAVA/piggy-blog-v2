export type PendingArticleImage = {
  id: string;
  url: string;
  file: File;
  blobSha?: string;
  extension?: 'avif' | 'gif' | 'jpg' | 'png' | 'webp';
};
