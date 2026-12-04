import { compile } from '@mdx-js/mdx';
import rehypeArticle from './rehype-article.mjs';
import remarkArticle from './remark-article.mjs';

/**
 * @param {string} source
 * @param {NonNullable<import('@mdx-js/mdx').CompileOptions['rehypePlugins']>[number]} [capturePreview]
 */
export function compileEditorArticle(source, capturePreview) {
  return compile(source, {
    format: 'mdx',
    remarkPlugins: [[remarkArticle, { restrictMdx: true }]],
    rehypePlugins: capturePreview ? [rehypeArticle, capturePreview] : [rehypeArticle],
  });
}
