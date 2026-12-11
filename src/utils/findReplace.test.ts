import test from 'node:test';
import assert from 'node:assert/strict';
import type { LegacySegment } from './converter.ts';
import {
  findAllMatches,
  replaceAllLegacySegments,
  replaceAllMatches,
  replaceLegacySegmentsAt,
  replaceMatchAt,
} from './findReplace.ts';

test('findAllMatches supports Devanagari Unicode text and whole-word boundaries', () => {
  const text = 'कमल ने कमलदल में कमल देखा।';
  const all = findAllMatches(text, 'कमल', { caseSensitive: false, wholeWord: false });
  assert.equal(all.length, 3);

  const wholeOnly = findAllMatches(text, 'कमल', { caseSensitive: false, wholeWord: true });
  assert.equal(wholeOnly.length, 2);
  assert.equal(text.slice(wholeOnly[0].start, wholeOnly[0].end), 'कमल');
  assert.equal(text.slice(wholeOnly[1].start, wholeOnly[1].end), 'कमल');
});

test('findAllMatches respects case sensitivity and whole word for English text', () => {
  const text = 'ITI Hansi and iti hansi inside itihas';
  const insensitive = findAllMatches(text, 'ITI', { caseSensitive: false, wholeWord: false });
  assert.equal(insensitive.length, 3);

  const insensitiveWhole = findAllMatches(text, 'ITI', { caseSensitive: false, wholeWord: true });
  assert.equal(insensitiveWhole.length, 2);

  const sensitiveWhole = findAllMatches(text, 'ITI', { caseSensitive: true, wholeWord: true });
  assert.equal(sensitiveWhole.length, 1);
  assert.equal(sensitiveWhole[0].start, 0);
});

test('replaceMatchAt and replaceAllMatches perform literal replacement without $ pattern expansion', () => {
  const text = 'fee is 100 and bonus is 100';
  const matches = findAllMatches(text, '100', { caseSensitive: true, wholeWord: true });
  assert.equal(matches.length, 2);

  const single = replaceMatchAt(text, matches[0], '$&200');
  assert.equal(single.nextText, 'fee is $&200 and bonus is 100');

  const all = replaceAllMatches(text, matches, '$150');
  assert.equal(all.count, 2);
  assert.equal(all.nextText, 'fee is $150 and bonus is $150');
});

test('replaceLegacySegmentsAt and replaceAllLegacySegments preserve Kruti Dev vs English segment kinds', () => {
  const segments: LegacySegment[] = [
    { kind: 'kruti', text: 'gkalh ' },
    { kind: 'english', text: '(Govt. ITI Hansi)' },
    { kind: 'kruti', text: ' esa ' },
    { kind: 'english', text: 'Hansi' },
  ];
  const fullText = segments.map((s) => s.text).join('');
  const matches = findAllMatches(fullText, 'Hansi', { caseSensitive: true, wholeWord: true });
  assert.equal(matches.length, 2);

  const singleReplaced = replaceLegacySegmentsAt(segments, matches[0], 'Hisar');
  assert.deepEqual(singleReplaced, [
    { kind: 'kruti', text: 'gkalh ' },
    { kind: 'english', text: '(Govt. ITI Hisar)' },
    { kind: 'kruti', text: ' esa ' },
    { kind: 'english', text: 'Hansi' },
  ]);

  const allReplaced = replaceAllLegacySegments(segments, matches, 'Hisar');
  assert.deepEqual(allReplaced, [
    { kind: 'kruti', text: 'gkalh ' },
    { kind: 'english', text: '(Govt. ITI Hisar)' },
    { kind: 'kruti', text: ' esa ' },
    { kind: 'english', text: 'Hisar' },
  ]);
});
