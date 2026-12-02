import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef } from 'react';
import Link from '@/components/ui/Link';
import MarkdownImage from '@/components/ui/MarkdownImage';
import Pre from '@/components/ui/Pre';

function Table({ children, ...props }: ComponentPropsWithoutRef<'table'>) {
  return (
    <div className="w-full overflow-x-auto">
      <table {...props}>{children}</table>
    </div>
  );
}

export const articleMdxComponents = {
  a: Link,
  img: MarkdownImage,
  Image: MarkdownImage,
  pre: Pre,
  table: Table,
} satisfies MDXComponents;
