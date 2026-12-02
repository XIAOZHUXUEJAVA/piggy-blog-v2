import { remarkAlert } from 'remark-github-blockquote-alert';
import { visit, SKIP } from 'unist-util-visit';

export default function remarkArticle() {
  const addAlerts = remarkAlert.call(this);

  return (tree, file) => {
    addAlerts(tree, file);
    visit(tree, 'code', (node, index, parent) => {
      const separator = node.lang?.indexOf(':') ?? -1;
      if (separator < 0 || index === undefined || !parent) return;

      const title = node.lang.slice(separator + 1);
      if (!title) return;
      node.lang = node.lang.slice(0, separator);
      parent.children.splice(index, 0, {
        type: 'mdxJsxFlowElement',
        name: 'div',
        attributes: [{ type: 'mdxJsxAttribute', name: 'className', value: 'remark-code-title' }],
        children: [{ type: 'text', value: title }],
      });
      return [SKIP, index + 2];
    });
  };
}
