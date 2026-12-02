import type { MDXComponents } from 'mdx/types';

export function useMDXComponents(): MDXComponents {
  // The article route supplies its components so client references belong to the route bundle.
  return {};
}
