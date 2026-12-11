import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  krutiDevToUnicode,
  unicodeToKrutiDev,
  unicodeToKrutiDevDetailed,
} from './converter';

/**
 * Loads the original untouched conversion functions from the attached HTML
 * inside an isolated sandbox to verify 100% behavioral parity on valid inputs.
 */
function loadOriginalConverters() {
  const htmlPath = path.resolve(
    process.cwd(),
    'src/utils/__fixtures__/Kruti_Dev_to_Unicode_Hindi_Font_Converter_ebf17cd5.html',
  );
  const html = fs.readFileSync(htmlPath, 'utf8');
  const lines = html.split('\n');
  const scriptBody = lines.slice(103, 703).join('\n');

  const elements: Record<string, { value: string; style: { display: string } }> = {
    legacy_text: { value: '', style: { display: '' } },
    unicode_text: { value: '', style: { display: '' } },
    loadDiv1: { value: '', style: { display: 'none' } },
    loadDiv2: { value: '', style: { display: 'none' } },
  };

  const sandboxDocument = {
    getElementById(id: string) {
      return elements[id];
    },
  };

  const factory = new Function(
    'document',
    'setTimer',
    `${scriptBody}\nreturn { convert_to_unicode, Convert_to_Krutidev_010 };`,
  );

  const { convert_to_unicode, Convert_to_Krutidev_010 } = factory(
    sandboxDocument,
    () => {},
  );

  return {
    origToUnicode(input: string): string {
      elements.legacy_text.value = input;
      elements.unicode_text.value = '';
      convert_to_unicode();
      return elements.unicode_text.value;
    },
    origToKrutiDev(input: string): string {
      elements.unicode_text.value = input;
      elements.legacy_text.value = '';
      Convert_to_Krutidev_010();
      return elements.legacy_text.value;
    },
  };
}

const { origToUnicode, origToKrutiDev } = loadOriginalConverters();

test('Kruti Dev -> Unicode matches original output across Hindi test corpus', () => {
  const samples = [
    '',
    'Ñfr&nso',
    "Hkkjr ,d egku ns'k gSA",
    'èkkfeZd dk;ZØe esa vk\'khokZn izkIr gqvkA',
    'iw.kkZad vkSj ddaZèkq vkSj \'kfeZank',
    'fgUnh Hkk"kk dk bfrgkl cgqr izkphu gSA',
    'åƒ„…†‡ˆ‰Š‹',
    'lHkh O;fDr;ksa dks leku vfèkdkj izkIr gSaA',
    'laLd`fr] foKku] izkS|ksfxdh vkSj f\'k{kk',
    'Vªsu Mªkboj <ªªk Nª Øe Ýkal æO; çdk\'k xzke #i;k :i',
    'v‚fQl vksj vkSj vke v b± Ã bZ b m Å ,s , _',
    'f=k=kk aaa dZZZ sass',
    "Çdj 'kÉnk xeÊ èkkÆed dd±èkq",
  ];

  for (const sample of samples) {
    assert.equal(
      krutiDevToUnicode(sample),
      origToUnicode(sample),
      `Mismatch for Kruti Dev input: ${JSON.stringify(sample)}`,
    );
  }
});

test('Unicode -> Kruti Dev matches original output across Hindi test corpus', () => {
  const samples = [
    '',
    'कृति-देव',
    'भारत एक महान देश है।',
    'धार्मिक कार्यक्रम में आशीर्वाद प्राप्त हुआ।',
    'हिंदी भाषा का इतिहास बहुत प्राचीन है।',
    '०१२३४५६७८९',
    'संस्कृति, विज्ञान, प्रौद्योगिकी और शिक्षा',
    'ट्रेन ड्राइवर क्रम फ्रांस द्रव्य प्रकाश ग्राम रुपया रूप',
    'ऑफिस ओर और आम अ ई इ उ ऊ ऐ ए ऋ',
    'श्वेत ह्न ह्य हृ ह्म ह्र द्द क्ष त्र ज्ञ द्व द्य',
    'त्र्यम्बक और श्र्य',
    'ग़ज़ल, ज़िंदगी, सड़क, पढ़ाई, फ़ैसला, य़, ऱ, ऩ',
    'व्यक्तियों को समान अधिकार प्राप्त हैं।',
  ];

  for (const sample of samples) {
    assert.equal(
      unicodeToKrutiDev(sample),
      origToKrutiDev(sample),
      `Mismatch for Unicode input: ${JSON.stringify(sample)}`,
    );
  }
});

test('fixes original infinite loop on >6000 char text without spaces', () => {
  const longKruti = 'd'.repeat(7500);
  const unicodeResult = krutiDevToUnicode(longKruti);
  assert.equal(unicodeResult, 'क'.repeat(7500));

  const longUnicode = 'क'.repeat(7500);
  const krutiResult = unicodeToKrutiDev(longUnicode);
  assert.equal(krutiResult, 'd'.repeat(7500));
});

test('fixes original infinite loop and regex SyntaxError around Z and matras', () => {
  // Leading matra or leading space before Z previously caused infinite loop via match("")
  assert.doesNotThrow(() => krutiDevToUnicode('kZ'));
  assert.doesNotThrow(() => krutiDevToUnicode(' Z'));
  // Regex metacharacters before Z previously threw SyntaxError or hung
  assert.doesNotThrow(() => krutiDevToUnicode('¼Z'));
  assert.doesNotThrow(() => krutiDevToUnicode('-Z'));
  assert.doesNotThrow(() => krutiDevToUnicode('[Z'));
  assert.doesNotThrow(() => unicodeToKrutiDev('र्(क'));
  assert.doesNotThrow(() => unicodeToKrutiDev('र्[क'));
  // Leading chhotee ee matra at index 0
  assert.equal(unicodeToKrutiDev('िक'), 'fd');
});

test('fixes missing /g flag on क़ and stray ZWNJ bug on ख़ in Unicode -> Kruti Dev', () => {
  // Multiple क़ in the same text now all convert cleanly
  assert.equal(unicodeToKrutiDev('क़लम और क़िताब'), 'd+ye vkSj fd+rkc');
  // Normal ख़ (without stray U+200C) now converts cleanly to [k+
  assert.equal(unicodeToKrutiDev('ख़बर और ख़ुशी'), '[k+cj vkSj [k+q\'kh');
});

test('preserves multi-chunk conversion parity for long spaced text', () => {
  const sentence = "Hkkjr ,d egku ns'k gSA ";
  const longKruti = sentence.repeat(350); // > 8000 chars
  assert.equal(krutiDevToUnicode(longKruti), origToUnicode(longKruti));

  const unicodeSentence = 'भारत एक महान देश है। ';
  const longUnicode = unicodeSentence.repeat(350);
  assert.equal(unicodeToKrutiDev(longUnicode), origToKrutiDev(longUnicode));
});

test('handles $ characters, stray leading reph, and literal f before half-letter clusters safely', () => {
  // Leading stray Z or र् should not block subsequent valid reph conversions
  assert.equal(krutiDevToUnicode('Z dk;Z'), 'Z कार्य');
  assert.equal(unicodeToKrutiDev('र् धर्म'), 'j~ èkeZ');
  // $ around reph or matra should never trigger String.replace special patterns
  assert.equal(krutiDevToUnicode('$~$Z'), 'र्$्$');
  assert.equal(unicodeToKrutiDev('अर्$्$'), 'v$~$Z');
  // Earlier literal "क्f" must not be corrupted when repositioning a later "क्ति"
  assert.equal(unicodeToKrutiDev('क्f व्यक्ति'), 'Df O;fä');
});

test('preserves pure English text verbatim in Unicode -> Kruti Dev', () => {
  const sample = 'Hello World! Check https://example.com/box-1?x=10+20 (v2.0), ok?';
  const detailed = unicodeToKrutiDevDetailed(sample);
  assert.equal(detailed.text, sample);
  assert.deepEqual(detailed.segments, [{ kind: 'english', text: sample }]);
});

test('converts Devanagari while preserving English segments in mixed Unicode -> Kruti Dev', () => {
  const mixed = 'मेरा नाम Rahul Sharma है और email test-user@example.com है।';
  const detailed = unicodeToKrutiDevDetailed(mixed);
  assert.equal(
    detailed.text,
    'esjk uke Rahul Sharma gS vkSj email test-user@example.com gSA',
  );
  assert.deepEqual(detailed.segments, [
    { kind: 'kruti', text: 'esjk uke ' },
    { kind: 'english', text: 'Rahul Sharma' },
    { kind: 'kruti', text: ' gS vkSj ' },
    { kind: 'english', text: 'email test-user@example.com' },
    { kind: 'kruti', text: ' gSA' },
  ]);

  // Parentheses and quotes around English stay English; Devanagari danda converts cleanly
  const parens = unicodeToKrutiDevDetailed('भारत (India) और "AI" मेरा देश है।');
  assert.equal(parens.text, 'Hkkjr (India) vkSj "AI" esjk ns\'k gSA');
  assert.deepEqual(parens.segments, [
    { kind: 'kruti', text: 'Hkkjr ' },
    { kind: 'english', text: '(India)' },
    { kind: 'kruti', text: ' vkSj ' },
    { kind: 'english', text: '"AI"' },
    { kind: 'kruti', text: ' esjk ns\'k gSA' },
  ]);

  // Comma after Hindi converts to Kruti Dev while English word stays verbatim
  const commaCase = unicodeToKrutiDevDetailed('यह PDF file है, कृपया download करें।');
  assert.equal(commaCase.text, ';g PDF file gS] —i;k download djsaA');
});
