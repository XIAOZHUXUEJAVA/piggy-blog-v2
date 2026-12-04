import assert from 'node:assert/strict';
import test from 'node:test';
import { createArticleDraftStorage } from '../src/app/admin/article-draft-storage.ts';

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

const blank = { slug: '', sha: null, title: '', date: '2026-01-01', tags: '', summary: '', body: '', frontmatter: '' };

test('different articles in two tabs survive reloads and can be recovered in a fresh tab', () => {
  const local = memoryStorage();
  const firstSession = memoryStorage();
  const secondSession = memoryStorage();
  const firstTab = createArticleDraftStorage(() => firstSession, () => local);
  const secondTab = createArticleDraftStorage(() => secondSession, () => local);
  const first = { ...blank, slug: 'first', title: 'First article', body: 'First tab edits' };
  const second = { ...blank, slug: 'second', title: 'Second article', body: 'Second tab edits' };
  firstTab.save(first, blank, null);
  assert.deepEqual(secondTab.restore(blank)?.draft, first);
  secondTab.save(second, blank, null);

  assert.deepEqual(createArticleDraftStorage(() => firstSession, () => local).restore(blank)?.draft, first);
  assert.deepEqual(createArticleDraftStorage(() => secondSession, () => local).restore(blank)?.draft, second);
  const freshTab = createArticleDraftStorage(memoryStorage, () => local);
  assert.deepEqual(freshTab.list().map(({ draft }) => draft.slug).sort(), ['first', 'second']);
});

test('a copied editor forks its draft after another editor updates the same backup', () => {
  const local = memoryStorage();
  const firstTab = createArticleDraftStorage(() => memoryStorage(), () => local);
  const secondTab = createArticleDraftStorage(() => memoryStorage(), () => local);
  const shared = firstTab.save({ ...blank, title: 'Shared' }, blank, null);
  const first = firstTab.save({ ...shared.draft, body: 'First edits' }, blank, shared);
  const second = secondTab.save({ ...shared.draft, body: 'Second edits' }, blank, shared);

  assert.notEqual(first.id, second.id);
  firstTab.save(first.draft, first.draft, first);
  assert.deepEqual(secondTab.list(), [second]);
});

test('legacy autosave is migrated before its original key is removed', () => {
  const local = memoryStorage();
  const session = memoryStorage();
  const legacy = { ...blank, slug: 'old', body: 'Existing edits' };
  const legacyKey = 'piggy-blog-v2:article-draft';
  local.setItem(legacyKey, JSON.stringify(legacy));
  const storage = createArticleDraftStorage(() => session, () => local);
  const restored = storage.restore(blank);

  assert.deepEqual(restored.draft, legacy);
  assert.deepEqual(storage.restore(blank), restored);
  assert.deepEqual(storage.list(), [restored]);
  assert.equal(local.getItem(legacyKey), null);
});
