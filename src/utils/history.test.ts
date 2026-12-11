import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRedo,
  canUndo,
  clampFontStep,
  createUndoState,
  MAX_FONT_STEP,
  MIN_FONT_STEP,
  pushSnapshot,
  redoSnapshot,
  undoSnapshot,
} from './history';

test('undo and redo history coalesces rapid typing, checkpoints on pause/force, and clears redo on new edit', () => {
  let state = createUndoState({ legacyText: '', unicodeText: '' });
  assert.equal(canUndo(state), false);
  assert.equal(canRedo(state), false);

  // First edit always records checkpoint
  state = pushSnapshot(state, { legacyText: 'H', unicodeText: 'भ' }, { now: 1000 });
  assert.equal(canUndo(state), true);
  assert.equal(state.past.length, 1);

  // Rapid typing within coalesce window updates present without growing stack
  state = pushSnapshot(state, { legacyText: 'Hk', unicodeText: 'भा' }, { now: 1150 });
  state = pushSnapshot(state, { legacyText: 'Hkk', unicodeText: 'भा' }, { now: 1300 });
  assert.equal(state.past.length, 1);

  // Pause longer than 700ms creates a new checkpoint
  state = pushSnapshot(state, { legacyText: 'Hkkjr', unicodeText: 'भारत' }, { now: 2500 });
  assert.equal(state.past.length, 2);

  // Forced checkpoint (e.g. Clear) always records previous state even immediately
  state = pushSnapshot(state, { legacyText: '', unicodeText: '' }, { force: true, now: 2550 });
  assert.equal(state.past.length, 3);
  assert.deepEqual(state.present, { legacyText: '', unicodeText: '' });

  // Undo restores pre-clear state and populates redo stack
  state = undoSnapshot(state);
  assert.deepEqual(state.present, { legacyText: 'Hkkjr', unicodeText: 'भारत' });
  assert.equal(canRedo(state), true);

  state = undoSnapshot(state);
  assert.deepEqual(state.present, { legacyText: 'Hkk', unicodeText: 'भा' });

  // Redo steps forward cleanly
  state = redoSnapshot(state);
  assert.deepEqual(state.present, { legacyText: 'Hkkjr', unicodeText: 'भारत' });
  assert.equal(canRedo(state), true);

  state = redoSnapshot(state);
  assert.deepEqual(state.present, { legacyText: '', unicodeText: '' });
  assert.equal(canRedo(state), false);

  // Undo once then make a new edit -> redo stack clears
  state = undoSnapshot(state);
  assert.equal(canRedo(state), true);
  state = pushSnapshot(state, { legacyText: 'fgUnh', unicodeText: 'हिन्दी' }, { now: 2600 });
  assert.equal(canRedo(state), false);
  assert.deepEqual(state.present, { legacyText: 'fgUnh', unicodeText: 'हिन्दी' });
});

test('undo history respects maxHistory cap and ignores no-op updates', () => {
  let state = createUndoState({ legacyText: '0', unicodeText: '०' });
  const unchanged = pushSnapshot(state, { legacyText: '0', unicodeText: '०' }, { force: true });
  assert.equal(unchanged, state);

  for (let i = 1; i <= 5; i += 1) {
    state = pushSnapshot(
      state,
      { legacyText: String(i), unicodeText: String(i) },
      { force: true, maxHistory: 3 },
    );
  }

  assert.equal(state.past.length, 3);
  assert.equal(state.past[0].legacyText, '2');
  assert.equal(state.present.legacyText, '5');
});

test('font size step clamping stays within bounds', () => {
  assert.equal(clampFontStep(-99), MIN_FONT_STEP);
  assert.equal(clampFontStep(99), MAX_FONT_STEP);
  assert.equal(clampFontStep(Number.NaN), 0);
  assert.equal(clampFontStep(1.6), 2);
});
