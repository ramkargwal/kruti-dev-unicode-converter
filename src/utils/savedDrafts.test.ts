import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDraftPreview,
  formatDraftTimestamp,
  parseSavedDrafts,
  removeSavedDraft,
  upsertSavedDraft,
} from './savedDrafts';

test('upsertSavedDraft adds new draft, ignores empty input, deduplicates, and caps list', () => {
  let list = upsertSavedDraft([], { legacyText: '   ', unicodeText: '' }, { now: 1000 });
  assert.equal(list.length, 0);

  list = upsertSavedDraft(
    list,
    { legacyText: 'Hkkjr', unicodeText: 'भारत' },
    { now: 2000, id: 'd1', maxItems: 3 },
  );
  list = upsertSavedDraft(
    list,
    { legacyText: 'ueLrs', unicodeText: 'नमस्ते' },
    { now: 3000, id: 'd2', maxItems: 3 },
  );
  assert.deepEqual(
    list.map((d) => d.id),
    ['d2', 'd1'],
  );

  // Deduplicating an identical draft promotes it to the top with a refreshed timestamp
  list = upsertSavedDraft(
    list,
    { legacyText: 'Hkkjr', unicodeText: 'भारत' },
    { now: 4000, maxItems: 3 },
  );
  assert.equal(list.length, 2);
  assert.equal(list[0].id, 'd1');
  assert.equal(list[0].savedAt, 4000);

  // Respects maxItems cap
  list = upsertSavedDraft(
    list,
    { legacyText: 'a', unicodeText: 'अ' },
    { now: 5000, id: 'd3', maxItems: 3 },
  );
  list = upsertSavedDraft(
    list,
    { legacyText: 'b', unicodeText: 'ब' },
    { now: 6000, id: 'd4', maxItems: 3 },
  );
  assert.deepEqual(
    list.map((d) => d.id),
    ['d4', 'd3', 'd1'],
  );
});

test('removeSavedDraft and parseSavedDrafts handle removal and malformed JSON safely', () => {
  const list = [
    { id: 'a', legacyText: 'Hkkjr', unicodeText: 'भारत', savedAt: 1000 },
    { id: 'b', legacyText: 'ueLrs', unicodeText: 'नमस्ते', savedAt: 2000 },
  ];
  assert.deepEqual(
    removeSavedDraft(list, 'a').map((d) => d.id),
    ['b'],
  );

  assert.deepEqual(parseSavedDrafts('not-json'), []);
  assert.deepEqual(parseSavedDrafts(JSON.stringify([{ bad: true }, list[1]])), [list[1]]);
});

test('formatDraftPreview and formatDraftTimestamp produce concise readable labels', () => {
  assert.equal(
    formatDraftPreview({ legacyText: 'Hkkjr', unicodeText: 'भारत   एक\nमहान   देश है' }),
    'भारत एक महान देश है',
  );
  assert.equal(formatDraftPreview({ legacyText: 'Hkkjr', unicodeText: '' }), 'Hkkjr');

  const now = 1_700_000_000_000;
  assert.equal(formatDraftTimestamp(now - 10_000, now), 'Just now');
  assert.equal(formatDraftTimestamp(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatDraftTimestamp(now - 3 * 3_600_000, now), '3h ago');
});
