import { remarkAlert } from 'remark-github-blockquote-alert';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { visit, SKIP } from 'unist-util-visit';

export class UnsupportedArticleMdx extends Error {
  name = 'UnsupportedArticleMdx';
}

function applyImageWidths(tree) {
  visit(tree, (node) => {
    if (!Array.isArray(node.children)) return;
    for (let index = 0; index < node.children.length; index += 1) {
      const image = node.children[index];
      if (image.type !== 'image') continue;
      const next = node.children[index + 1];
      if (!next) continue;
      let suffixIndex = index + 1;
      if (next.type === 'text' && next.value.trim() === '') suffixIndex += 1;
      const suffix = node.children[suffixIndex];
      if (!suffix) continue;
      const match = suffix.type === 'mdxTextExpression'
        ? /^\s*width=(\d+)\s*$/.exec(suffix.value ?? '')
        : suffix.type === 'text' ? /^\s*\{width=(\d+)\}/.exec(suffix.value ?? '') : null;
      if (!match) continue;
      const width = Number(match[1]);
      if (!Number.isSafeInteger(width) || width <= 0) continue;
      image.data = { ...(image.data ?? {}), hProperties: { ...(image.data?.hProperties ?? {}), width } };
      if (suffix.type === 'text') {
        const rest = suffix.value.slice(match[0].length);
        if (rest) suffix.value = rest;
        else node.children.splice(suffixIndex, 1);
        if (suffixIndex > index + 1) node.children.splice(index + 1, 1);
      } else {
        node.children.splice(index + 1, suffixIndex - index);
      }
    }
  });
}

export default function remarkArticle({ restrictMdx = false } = {}) {
  remarkFrontmatter.call(this);
  remarkGfm.call(this);
  remarkMath.call(this);
  const addAlerts = remarkAlert.call(this);

  return (tree, file) => {
    applyImageWidths(tree);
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
