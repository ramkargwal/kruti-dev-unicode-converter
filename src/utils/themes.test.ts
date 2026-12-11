import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_THEME_LIST,
  DEFAULT_COLOR_THEME,
  getThemeConfig,
  isColorThemeId,
} from './themes';

test('isColorThemeId validates supported palette keys and rejects unknown values', () => {
  assert.equal(isColorThemeId('sage'), true);
  assert.equal(isColorThemeId('blue'), true);
  assert.equal(isColorThemeId('wine'), true);
  assert.equal(isColorThemeId('ochre'), true);
  assert.equal(isColorThemeId('neon'), false);
  assert.equal(isColorThemeId(null), false);
});

test('getThemeConfig returns matching theme and falls back cleanly to default', () => {
  assert.equal(getThemeConfig('wine').id, 'wine');
  assert.equal(getThemeConfig('ochre').label, 'Golden Ochre');
  assert.equal(getThemeConfig('invalid').id, DEFAULT_COLOR_THEME);
  assert.equal(COLOR_THEME_LIST.length, 4);
});
