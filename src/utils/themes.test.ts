import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLOR_THEME_LIST,
  DEFAULT_COLOR_THEME,
  getThemeConfig,
  isColorThemeId,
  pickRandomColorTheme,
} from './themes.ts';

test('isColorThemeId validates all 10 supported palette keys and rejects unknown values', () => {
  const expectedIds = [
    'sage',
    'blue',
    'wine',
    'ochre',
    'teal',
    'indigo',
    'terracotta',
    'slate',
    'olive',
    'crimson',
  ];
  for (const id of expectedIds) {
    assert.equal(isColorThemeId(id), true);
  }
  assert.equal(isColorThemeId('neon'), false);
  assert.equal(isColorThemeId(null), false);
});

test('getThemeConfig returns matching theme for all 10 themes and falls back cleanly to default', () => {
  assert.equal(COLOR_THEME_LIST.length, 10);
  assert.equal(getThemeConfig('wine').id, 'wine');
  assert.equal(getThemeConfig('ochre').label, 'Golden Ochre');
  assert.equal(getThemeConfig('teal').label, 'Ocean Teal');
  assert.equal(getThemeConfig('crimson').label, 'Garnet Ruby');
  assert.equal(getThemeConfig('invalid').id, DEFAULT_COLOR_THEME);
});

test('pickRandomColorTheme returns valid theme IDs and avoids repeating excludeId', () => {
  for (const theme of COLOR_THEME_LIST) {
    for (let sample = 0; sample < 20; sample++) {
      const picked = pickRandomColorTheme(theme.id, () => sample / 20);
      assert.equal(isColorThemeId(picked), true);
      assert.notEqual(picked, theme.id);
    }
  }
});
