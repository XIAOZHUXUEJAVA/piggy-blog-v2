import { parse } from 'acorn';
import { toString } from 'hast-util-to-string';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeKatex from 'rehype-katex';
import rehypePrism from 'rehype-prism-plus';
import rehypeSlug from 'rehype-slug';
import { visit } from 'unist-util-visit';

const icon = {
  type: 'element',
  tagName: 'span',
  properties: { className: ['content-header-link'] },
  children: [{
    type: 'element',
    tagName: 'svg',
    properties: { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 20 20', fill: 'currentColor', className: ['w-5', 'h-5', 'linkicon'] },
    children: [
      { type: 'element', tagName: 'path', properties: { d: 'M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 0 5.659.75.75 0 0 0 1.06-1.061 2.5 2.5 0 0 1 0-3.536l3-3Z' }, children: [] },
      { type: 'element', tagName: 'path', properties: { d: 'M11.603 7.963a.75.75 0 0 0-1.061 1.061 2.5 2.5 0 0 1 0 3.536l-3 3a2.5 2.5 0 1 1-3.535-3.535l1.224-1.225a.75.75 0 0 0-1.06-1.06l-1.225 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0 0-5.657Z' }, children: [] },
    ],
  }],
};

export default function rehypeArticle() {
  const addSlugs = rehypeSlug();
  const renderMath = rehypeKatex();
  const highlightCode = rehypePrism({ defaultLanguage: 'js', ignoreMissing: true });
  const addLinks = rehypeAutolinkHeadings({
    behavior: 'prepend',
    headingProperties: { className: ['content-header'] },
    content: icon,
  });

  return (tree, file) => {
    addSlugs(tree, file);
    const headings = [];
    visit(tree, 'element', (node) => {
      if (/^h[2-4]$/.test(node.tagName) && typeof node.properties.id === 'string') {
        headings.push({ value: toString(node), url: '#' + encodeURIComponent(node.properties.id), depth: Number(node.tagName[1]) });
      }
    });
    addLinks(tree);

    const value = 'export const headings = ' + JSON.stringify(headings);
    tree.children.push({
      type: 'mdxjsEsm',
      value,
      data: { estree: parse(value, { ecmaVersion: 'latest', sourceType: 'module' }) },
    });
    renderMath(tree, file);
    highlightCode(tree, file);
  };
}
