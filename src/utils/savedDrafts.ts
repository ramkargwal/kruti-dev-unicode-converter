import type { DraftSnapshot } from './history';

export interface SavedDraft {
  id: string;
  legacyText: string;
  unicodeText: string;
  savedAt: number;
}

export interface UpsertDraftOptions {
  now?: number;
  id?: string;
  maxItems?: number;
  maxChars?: number;
}

export const SAVED_DRAFTS_STORAGE_KEY = 'kd_converter_saved_history_v1';
export const MAX_SAVED_DRAFTS = 15;
export const MAX_SAVED_DRAFT_CHARS = 50_000;

function generateDraftId(now: number): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `draft_${now}_${rand}`;
}

export function upsertSavedDraft(
  list: SavedDraft[],
  draft: DraftSnapshot,
  options: UpsertDraftOptions = {},
): SavedDraft[] {
  const legacyText = draft.legacyText;
  const unicodeText = draft.unicodeText;
  if (!legacyText.trim() && !unicodeText.trim()) {
    return list;
  }

  const maxChars = options.maxChars ?? MAX_SAVED_DRAFT_CHARS;
  if (legacyText.length + unicodeText.length > maxChars) {
    return list;
  }

  const now = options.now ?? Date.now();
  const maxItems = options.maxItems ?? MAX_SAVED_DRAFTS;

  const existing = list.find(
    (item) => item.legacyText === legacyText && item.unicodeText === unicodeText,
  );
  const filtered = existing ? list.filter((item) => item.id !== existing.id) : list;

  const entry: SavedDraft = {
    id: options.id ?? existing?.id ?? generateDraftId(now),
    legacyText,
    unicodeText,
    savedAt: now,
  };

  return [entry, ...filtered].slice(0, maxItems);
}

export function removeSavedDraft(list: SavedDraft[], id: string): SavedDraft[] {
  return list.filter((item) => item.id !== id);
}

export function parseSavedDrafts(raw: string | null): SavedDraft[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    const valid: SavedDraft[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as SavedDraft).id === 'string' &&
        typeof (item as SavedDraft).legacyText === 'string' &&
        typeof (item as SavedDraft).unicodeText === 'string' &&
        typeof (item as SavedDraft).savedAt === 'number' &&
        Number.isFinite((item as SavedDraft).savedAt)
      ) {
        valid.push({
          id: (item as SavedDraft).id,
          legacyText: (item as SavedDraft).legacyText,
          unicodeText: (item as SavedDraft).unicodeText,
          savedAt: (item as SavedDraft).savedAt,
        });
      }
      if (valid.length >= MAX_SAVED_DRAFTS) {
        break;
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function formatDraftPreview(draft: DraftSnapshot, maxLength = 120): string {
  const source = (draft.unicodeText.trim() || draft.legacyText.trim()).replace(/\s+/g, ' ');
  if (source.length <= maxLength) {
    return source;
  }
  return `${source.slice(0, maxLength - 1).trimEnd()}…`;
}

export function formatDraftTimestamp(savedAt: number, now: number = Date.now()): string {
  const diffMs = Math.max(0, now - savedAt);
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) {
    return 'Just now';
  }
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(savedAt));
  } catch {
    return new Date(savedAt).toISOString().slice(0, 10);
  }
}
