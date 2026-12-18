import assert from 'node:assert/strict';
import test from 'node:test';
import { Editor } from '@tiptap/core';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';
import StarterKit from '@tiptap/starter-kit';
import { hasUnsupportedVisualSyntax } from '../scripts/mdx/editor-compatibility.mjs';
import { renderArticlePreview } from '../scripts/mdx/render-article-preview.mjs';

test('visual editor Markdown round-trips headings, task lists, tables, images and titled code fences', () => {
  const source = [
    '# Draft',
    '',
    '- [ ] todo',
    '- [x] done',
    '',
    '| Name | Value |',
    '| --- | --- |',
    '| piggy | blog |',
    '',
    '![Cover](https://example.com/cover.webp)',
    '',
    '```ts:example.ts',
    'const ready = true',
    '```',
  ].join('\n');
  const editor = new Editor({
    extensions: [StarterKit, TaskList, TaskItem.configure({ nested: true }), TableKit, Image, Markdown],
    content: source,
    contentType: 'markdown',
  });

  try {
    const result = editor.getMarkdown();
    for (const fragment of [
      '# Draft', '- [ ] todo', '- [x] done', '| Name  | Value |', '| piggy | blog  |',
      '![Cover](https://example.com/cover.webp)', '```ts:example.ts', 'const ready = true',
    ]) assert.ok(result.includes(fragment), `Expected Markdown to preserve: ${fragment}`);
  } finally {
    editor.destroy();
  }
});

test('math, GitHub alert blocks, and HTML keep articles in source mode', () => {
  assert.equal(hasUnsupportedVisualSyntax('inline $x^2$ and display $$y$$'), true);
  assert.equal(hasUnsupportedVisualSyntax('> [!TIP]\n> Keep this format'), true);
  assert.equal(hasUnsupportedVisualSyntax('<br>'), true);
  assert.equal(hasUnsupportedVisualSyntax('```md\n$x$\n```'), false);
  assert.equal(hasUnsupportedVisualSyntax('# Heading\n\n- [ ] Task\n'), false);
});
test('admin preview preserves local object URLs for unsaved images', async () => {
  const result = await renderArticlePreview('![local image](blob:http://localhost/unsaved-image)');
  const image = result.props.children.props.children;
  assert.equal(image.type, 'img');
  assert.equal(image.props.src, 'blob:http://localhost/unsaved-image');
  assert.equal(image.props.alt, 'local image');
});

