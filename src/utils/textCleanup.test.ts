import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanupKrutiText,
  cleanupLegacySegments,
  cleanupUnicodeText,
} from './textCleanup.ts';

test('cleanupUnicodeText removes extra spaces, NBSP, invisible junk, and punctuation gaps while preserving ZWJ/ZWNJ', () => {
  const input =
    '\uFEFF  नमस्ते   \u00A0 भारत ,   ( Govt.  ITI  )  में\u200B  काम  ।\r\n\r\n\r\n\r\n  र\u200D्य  और  क\u200C्ष   ';
  const cleaned = cleanupUnicodeText(input, 'spaces');
  assert.equal(cleaned, 'नमस्ते भारत, (Govt. ITI) में काम।\n\nर\u200D्य और क\u200C्ष');
});

test('cleanupUnicodeText broken-lines merges mid-sentence PDF wraps while keeping paragraphs and list/heading lines', () => {
  const input = [
    'विषय: छात्रवृत्ति आवेदन के संबंध में',
    'यह सूचित किया जाता है कि',
    'सभी विद्यार्थियों को समय पर',
    'आवेदन जमा करना होगा।',
    '1. प्रथम प्रमाणपत्र संलग्न करें।',
    '2. द्वितीय प्रतिलिपि साथ लाएं।',
    '',
    '',
    'भवदीय',
    'प्राचार्य महोदय',
  ].join('\n');

  const cleaned = cleanupUnicodeText(input, 'broken-lines');
  assert.equal(
    cleaned,
    [
      'विषय: छात्रवृत्ति आवेदन के संबंध में यह सूचित किया जाता है कि सभी विद्यार्थियों को समय पर आवेदन जमा करना होगा।',
      '1. प्रथम प्रमाणपत्र संलग्न करें।',
      '2. द्वितीय प्रतिलिपि साथ लाएं।',
      '',
      'भवदीय प्राचार्य महोदय',
    ].join('\n'),
  );
});

test('cleanupKrutiText never removes spaces before ASCII characters that encode Devanagari glyphs', () => {
  // In Kruti Dev 010: `,` = ए, `.` = ण, `(` = ;, `)` = ÷
  const input = '  ueLrs   ,d   .k   ( dke )  \r\n\r\n\r\n  Hkkjr   ';
  const cleaned = cleanupKrutiText(input, 'spaces');
  assert.equal(cleaned, 'ueLrs ,d .k ( dke )\n\nHkkjr');
});

test('cleanupKrutiText broken-lines joins wrapped paragraph lines while preserving paragraph gaps', () => {
  const input = 'ueLrs\nHkkjr\n\n\ndke   iwjk';
  const cleaned = cleanupKrutiText(input, 'broken-lines');
  assert.equal(cleaned, 'ueLrs Hkkjr\n\ndke iwjk');
});

test('cleanupLegacySegments cleans mixed Kruti Dev + English segments while preserving segment kinds', () => {
  const cleaned = cleanupLegacySegments(
    [
      { kind: 'kruti', text: '  ueLrs   ' },
      { kind: 'english', text: 'Govt.   ITI\nHansi' },
      { kind: 'kruti', text: '   esa\n\n\n  dke  ' },
    ],
    'broken-lines',
  );

  assert.deepEqual(cleaned, [
    { kind: 'kruti', text: 'ueLrs ' },
    { kind: 'english', text: 'Govt. ITI Hansi' },
    { kind: 'kruti', text: ' esa\n\n dke' },
  ]);
});
