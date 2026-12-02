declare module '*.mdx' {
  const Content: import('mdx/types').MDXContent;
  export default Content;

  export const headings: import('@/components/blog/ArticleReadingProvider').ArticleHeading[];
}
