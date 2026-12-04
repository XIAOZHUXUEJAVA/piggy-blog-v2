import type { ArticleDraft } from '../../data/admin-article';

const legacyKey = 'piggy-blog-v2:article-draft';
const sessionKey = `${legacyKey}:session`;
const draftPrefix = `${legacyKey}:copy:`;
const draftFields = ['slug', 'title', 'date', 'tags', 'summary', 'body', 'frontmatter', 'sha'] as const;

export type StoredArticleDraft = {
  id: string;
  updatedAt: number;
  draft: ArticleDraft;
  baseline: ArticleDraft;
};

export function hasDraftChanges(draft: ArticleDraft, baseline: ArticleDraft) {
  return draftFields.some((field) => draft[field] !== baseline[field]);
}

function isDraft(value: unknown): value is ArticleDraft {
  if (typeof value !== 'object' || value === null) return false;
  const fields = value as Record<string, unknown>;
  return draftFields.every((field) => typeof fields[field] === 'string' || (field === 'sha' && fields.sha === null));
}

function parseSnapshot(raw: string | null): StoredArticleDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value.id === 'string' && Number.isFinite(value.updatedAt) &&
        isDraft(value.draft) && isDraft(value.baseline)) return value;
  } catch {
    // Ignore malformed browser storage entries.
  }
  return null;
}

function newId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function createArticleDraftStorage(session: () => Storage, durable: () => Storage) {
  function remember(snapshot: StoredArticleDraft) {
    try {
      session().setItem(sessionKey, JSON.stringify(snapshot));
    } catch {
      // The editor is usable when storage is unavailable.
    }
  }

  function list() {
    const snapshots: StoredArticleDraft[] = [];
    try {
      const storage = durable();
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (!key?.startsWith(draftPrefix)) continue;
        const snapshot = parseSnapshot(storage.getItem(key));
        if (snapshot && key === draftPrefix + snapshot.id) snapshots.push(snapshot);
      }
    } catch {
      // The editor is usable when storage is unavailable.
    }
    return snapshots.sort((first, second) => second.updatedAt - first.updatedAt);
  }

  function discard(snapshot: StoredArticleDraft | null) {
    if (!snapshot) return;
    try {
      const storage = durable();
      const key = draftPrefix + snapshot.id;
      if (storage.getItem(key) === JSON.stringify(snapshot)) storage.removeItem(key);
    } catch {
      // Leave the browser backup alone if it cannot be checked.
    }
  }

  function save(draft: ArticleDraft, baseline: ArticleDraft, previous: StoredArticleDraft | null) {
    const snapshot = { id: previous?.id ?? newId(), updatedAt: Date.now(), draft, baseline };
    if (hasDraftChanges(draft, baseline)) {
      try {
        const storage = durable();
        const saved = storage.getItem(draftPrefix + snapshot.id);
        // Opening a backup or duplicating a tab can start two editors from the same copy.
        if (saved && saved !== JSON.stringify(previous)) snapshot.id = newId();
        storage.setItem(draftPrefix + snapshot.id, JSON.stringify(snapshot));
      } catch {
        // The tab can still retain the current edit when durable storage is unavailable.
      }
    } else {
      discard(previous);
    }
    remember(snapshot);
    return snapshot;
  }

  function restore(baseline: ArticleDraft) {
    try {
      const snapshot = parseSnapshot(session().getItem(sessionKey));
      if (snapshot) return snapshot;
    } catch {
      // Try the durable backup if tab storage is unavailable.
    }
    const [backup] = list();
    if (backup) {
      remember(backup);
      return backup;
    }
    try {
      const storage = durable();
      const raw = storage.getItem(legacyKey);
      if (!raw) return null;
      const draft: unknown = JSON.parse(raw);
      if (!isDraft(draft)) return null;
      const migrated = save(draft, baseline, null);
      if (storage.getItem(draftPrefix + migrated.id) === JSON.stringify(migrated) && storage.getItem(legacyKey) === raw) {
        storage.removeItem(legacyKey);
      }
      return migrated;
    } catch {
      return null;
    }
  }

  return { discard, list, remember, restore, save };
}

export const articleDraftStorage = createArticleDraftStorage(() => window.sessionStorage, () => window.localStorage);
