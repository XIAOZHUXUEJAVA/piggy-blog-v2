import { toJsxRuntime } from 'hast-util-to-jsx-runtime';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { defaultUrlTransform } from 'react-markdown';
import { visit } from 'unist-util-visit';
import { compileEditorArticle } from './compile-editor-article.mjs';

/**
 * @param {string} source
 * @param {Parameters<typeof toJsxRuntime>[1]['components']} [components]
 */
export async function renderArticlePreview(source, components) {
  /** @type {ReturnType<typeof toJsxRuntime> | undefined} */
  let preview;
  await compileEditorArticle(source, function capturePreview() {
    return (tree) => {
      const document = { ...tree, children: tree.children.filter((node) => node.type !== 'mdxjsEsm') };
      // The editor's remark plugin only allows empty, attribute-free <br> MDX elements.
      visit(document, (node, index, parent) => {
        if ((node.type === 'mdxJsxTextElement' || node.type === 'mdxJsxFlowElement') && node.name === 'br') {
          parent.children[index] = { type: 'element', tagName: 'br', properties: {}, children: [] };
        }
      });
      visit(document, 'element', ({ tagName, properties }) => {
        if (tagName === 'a' && typeof properties.href === 'string') {
          properties.href = defaultUrlTransform(properties.href);
        }
        if (tagName === 'img' && typeof properties.src === 'string') {
          // Preserve browser object URLs for images staged in unsaved admin drafts.
          properties.src = properties.src.startsWith('blob:')
            ? properties.src
            : defaultUrlTransform(properties.src);
        }
      });
      preview = toJsxRuntime(document, { Fragment, jsx, jsxs, components });
    };
  });
  return preview;
}

