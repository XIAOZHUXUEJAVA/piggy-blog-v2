import type { ComponentPropsWithoutRef } from 'react';
import type { MDXComponents } from 'mdx/types';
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

const components: MDXComponents = {
  a: Link,
  img: MarkdownImage,
  Image: MarkdownImage,
  pre: Pre,
  table: Table,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
