import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from '@mdx-js/mdx';
import { jsx } from 'react/jsx-runtime';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileEditorArticle } from '../scripts/mdx/compile-editor-article.mjs';
import rehypeArticle from '../scripts/mdx/rehype-article.mjs';
import { renderArticlePreview } from '../scripts/mdx/render-article-preview.mjs';
import remarkArticle, { UnsupportedArticleMdx } from '../scripts/mdx/remark-article.mjs';

test('admin preview matches published markup for supported article syntax', async () => {
  const source = [
    '## Reading', '', 'First<br />second', '', '> [!NOTE]', '> A note', '',
    '```js:example.js', 'const number = 1;', '```', '', '$x^2$', '',
    '| A | B |', '| - | - |', '| 1 | 2 |',
  ].join('\n');
  const published = await evaluate(source, { ...runtime, remarkPlugins: [remarkArticle], rehypePlugins: [rehypeArticle] });
  const actual = renderToStaticMarkup(await renderArticlePreview(source));
  assert.equal(actual, renderToStaticMarkup(jsx(published.default, {})));
  assert.match(actual, /First<br\/>second/);
  assert.match(actual, /markdown-alert-note/);
  assert.match(actual, /remark-code-title/);
  assert.match(actual, /class="katex"/);
  assert.match(actual, /<table>/);
});

test('editor preview and save validation enforce the same MDX syntax', async () => {
  for (const source of ['An {2 + 2} expression', '<Greeting />']) {
    await assert.rejects(renderArticlePreview(source), UnsupportedArticleMdx);
    await assert.rejects(compileEditorArticle(source), UnsupportedArticleMdx);
  }
});
