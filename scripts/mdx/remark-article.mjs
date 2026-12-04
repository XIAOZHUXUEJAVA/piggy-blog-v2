import { remarkAlert } from 'remark-github-blockquote-alert';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { visit, SKIP } from 'unist-util-visit';

export class UnsupportedArticleMdx extends Error {
  name = 'UnsupportedArticleMdx';
}

export default function remarkArticle({ restrictMdx = false } = {}) {
  remarkFrontmatter.call(this);
  remarkGfm.call(this);
  remarkMath.call(this);
  const addAlerts = remarkAlert.call(this);

  return (tree, file) => {
    if (restrictMdx) {
      visit(tree, (node) => {
        if (!node.type.startsWith('mdx')) return;
        if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
            node.name === 'br' && node.attributes.length === 0 && node.children.length === 0) return;
        throw new UnsupportedArticleMdx();
      });
    }
    addAlerts(tree, file);
    visit(tree, 'code', (node, index, parent) => {
      const separator = node.lang?.indexOf(':') ?? -1;
      if (separator < 0 || index === undefined || !parent) return;

      const title = node.lang.slice(separator + 1);
      if (!title) return;
      node.lang = node.lang.slice(0, separator);
      parent.children.splice(index, 0, {
        type: 'paragraph',
        data: { hName: 'div', hProperties: { className: ['remark-code-title'] } },
        children: [{ type: 'text', value: title }],
      });
      return [SKIP, index + 2];
    });
  };
}
