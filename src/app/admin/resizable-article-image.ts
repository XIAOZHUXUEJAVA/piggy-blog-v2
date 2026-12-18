import Image from '@tiptap/extension-image';

const ResizableArticleImage = Image.extend({
  markdownTokenizer: {
    name: 'sizedImage',
    level: 'inline',
    start: '![',
    tokenize(src) {
      const match = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*\{width=(\d+)\}/.exec(src);
      if (!match) return;
      return {
        type: 'image',
        raw: match[0],
        href: match[2],
        text: match[1],
        title: match[3] ?? null,
        width: Number(match[4]),
      };
    },
  },
  parseMarkdown(token, helpers) {
    const width = Math.round(Number(token.width));
    return helpers.createNode('image', {
      src: token.href,
      title: token.title,
      alt: token.text,
      width: Number.isFinite(width) && width > 0 ? width : null,
    });
  },
  renderMarkdown(node) {
    const src = node.attrs?.src ?? '';
    const alt = node.attrs?.alt ?? '';
    const title = node.attrs?.title ?? '';
    const markdown = title ? `![${alt}](${src} "${title}")` : `![${alt}](${src})`;
    const width = Math.round(Number(node.attrs?.width));
    return Number.isFinite(width) && width > 0 ? `${markdown}{width=${width}}` : markdown;
  },
});

export default ResizableArticleImage;
