import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTextStats } from './textStats.ts';

test('computeTextStats returns zeros for empty text', () => {
  assert.deepEqual(computeTextStats(''), {
    words: 0,
    chars: 0,
    charsNoSpaces: 0,
    lines: 0,
  });
});

test('computeTextStats counts Devanagari Unicode words, characters, and lines accurately', () => {
  const text = 'नमस्ते भारत\nराजकीय औद्योगिक प्रशिक्षण संस्थान, हांसी';
  const stats = computeTextStats(text);
  assert.equal(stats.words, 7);
  assert.equal(stats.lines, 2);
  assert.equal(stats.chars, text.length);
  assert.equal(stats.charsNoSpaces, text.replace(/\s+/g, '').length);
});

test('computeTextStats handles CRLF, tabs, multiple spaces, NBSP, and trailing newlines', () => {
  const text = '  Hello\tWorld\r\nSecond\u00A0line\r\n';
  const stats = computeTextStats(text);
  assert.equal(stats.words, 4);
  assert.equal(stats.lines, 3);
  assert.equal(stats.chars, text.replace(/\r\n/g, '\n').length);
  assert.equal(stats.charsNoSpaces, 'HelloWorldSecondline'.length);
});

test('computeTextStats handles whitespace-only input without counting words', () => {
  const stats = computeTextStats('   \n  \t ');
  assert.equal(stats.words, 0);
  assert.equal(stats.chars, 8);
  assert.equal(stats.charsNoSpaces, 0);
  assert.equal(stats.lines, 2);
});
