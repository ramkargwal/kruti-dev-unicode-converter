import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getActiveLatinWordAtCaret,
  getPhoneticCandidates,
  mapInScriptKey,
} from './hindiKeyboard.ts';

test('mapInScriptKey maps standard BIS InScript consonants, vowels, matras, halant, and conjuncts', () => {
  // नमस्ते = न(v) + म(c) + स(m) + ्(d) + त(l) + े(s)
  const keys = ['v', 'c', 'm', 'd', 'l', 's'];
  const typed = keys.map((k) => mapInScriptKey(k) ?? k).join('');
  assert.equal(typed, 'नमस्ते');

  assert.equal(mapInScriptKey('E'), 'आ');
  assert.equal(mapInScriptKey('k'), 'क');
  assert.equal(mapInScriptKey('K'), 'ख');
  assert.equal(mapInScriptKey('>'), '।');
  assert.equal(mapInScriptKey('&'), 'क्ष');
  assert.equal(mapInScriptKey('^'), 'त्र');
  assert.equal(mapInScriptKey('%'), 'ज्ञ');
  assert.equal(mapInScriptKey('*'), 'श्र');
  assert.equal(mapInScriptKey('Enter'), null);
});

test('getPhoneticCandidates returns accurate Hindi candidates for everyday, name, and official drafting words', () => {
  assert.equal(getPhoneticCandidates('namaste')[0], 'नमस्ते');
  assert.equal(getPhoneticCandidates('bharat')[0], 'भारत');
  assert.equal(getPhoneticCandidates('sudarshan')[0], 'सुदर्शन');
  assert.equal(getPhoneticCandidates('kumar')[0], 'कुमार');
  assert.equal(getPhoneticCandidates('prashikshan')[0], 'प्रशिक्षण');
  assert.equal(getPhoneticCandidates('hansi')[0], 'हांसी');
  assert.ok(getPhoneticCandidates('hindi').includes('हिंदी'));
  assert.ok(getPhoneticCandidates('hindi').includes('हिन्दी'));

  // Algorithmic transliteration for out-of-dictionary words
  const raja = getPhoneticCandidates('raja');
  assert.ok(raja.includes('राजा') || raja.includes('रज'));

  const kamal = getPhoneticCandidates('kamal');
  assert.equal(kamal[0], 'कमल');

  assert.deepEqual(getPhoneticCandidates('123'), []);
  assert.deepEqual(getPhoneticCandidates(''), []);
});

test('getActiveLatinWordAtCaret extracts the Latin token immediately before caret and ignores mid-word carets', () => {
  assert.deepEqual(getActiveLatinWordAtCaret('सुदर्शन kumar', 13), {
    word: 'kumar',
    start: 8,
    end: 13,
  });

  // Caret in the middle of a Latin word should return null
  assert.equal(getActiveLatinWordAtCaret('kumar', 2), null);

  // Caret after space or Devanagari returns null
  assert.equal(getActiveLatinWordAtCaret('सुदर्शन ', 8), null);
  assert.equal(getActiveLatinWordAtCaret('सुदर्शन', 7), null);
});
