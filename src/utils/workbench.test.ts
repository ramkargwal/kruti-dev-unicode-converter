import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSplitPercent,
  computeSplitPercentFromPointer,
  computeSyncedScrollTop,
  DEFAULT_SPLIT_PERCENT,
  MAX_SPLIT_PERCENT,
  MIN_SPLIT_PERCENT,
} from './workbench';

test('split pane percentage clamps cleanly between min and max bounds', () => {
  assert.equal(clampSplitPercent(10), MIN_SPLIT_PERCENT);
  assert.equal(clampSplitPercent(92), MAX_SPLIT_PERCENT);
  assert.equal(clampSplitPercent(Number.NaN), DEFAULT_SPLIT_PERCENT);
  assert.equal(clampSplitPercent(42.36), 42.4);

  assert.equal(computeSplitPercentFromPointer(600, 100, 1000), 50);
  assert.equal(computeSplitPercentFromPointer(200, 100, 1000), MIN_SPLIT_PERCENT);
  assert.equal(computeSplitPercentFromPointer(950, 100, 1000), MAX_SPLIT_PERCENT);
  assert.equal(computeSplitPercentFromPointer(300, 100, 0), DEFAULT_SPLIT_PERCENT);
});

test('synced scroll maps proportional position accurately across differing heights', () => {
  // Halfway down source -> halfway down target
  assert.equal(computeSyncedScrollTop(500, 1500, 500, 2500, 500), 1000);

  // At top and bottom extremes
  assert.equal(computeSyncedScrollTop(0, 1500, 500, 2500, 500), 0);
  assert.equal(computeSyncedScrollTop(1000, 1500, 500, 2500, 500), 2000);

  // Non-scrollable source or target safely returns 0
  assert.equal(computeSyncedScrollTop(0, 400, 500, 2000, 500), 0);
  assert.equal(computeSyncedScrollTop(200, 1500, 500, 400, 500), 0);
});
