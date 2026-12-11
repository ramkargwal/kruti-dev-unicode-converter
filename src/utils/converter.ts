const MAX_CHUNK_SIZE = 6000;

type ReplacementPair = readonly [source: string, target: string];

/**
 * Kruti Dev 010 -> Unicode replacement table.
 * Unreachable duplicate keys from the original script ("M+", "<+", "Ø", "Ù", "·", "&")
 * have been removed while preserving exact replacement order and semantics.
 */
const KRUTI_TO_UNICODE_RULES: readonly ReplacementPair[] = [
  ['ñ', '॰'], ['Q+Z', 'QZ+'], ['sas', 'sa'], ['aa', 'a'], [')Z', 'र्द्ध'], ['ZZ', 'Z'],
  ['‘', '"'], ['’', '"'], ['“', "'"], ['”', "'"],

  ['å', '०'], ['ƒ', '१'], ['„', '२'], ['…', '३'], ['†', '४'],
  ['‡', '५'], ['ˆ', '६'], ['‰', '७'], ['Š', '८'], ['‹', '९'],

  ['¶+', 'फ़्'], ['d+', 'क़'], ['[+k', 'ख़'], ['[+', 'ख़्'], ['x+', 'ग़'],
  ['T+', 'ज़्'], ['t+', 'ज़'], ['M+', 'ड़'], ['<+', 'ढ़'], ['Q+', 'फ़'],
  [';+', 'य़'], ['j+', 'ऱ'], ['u+', 'ऩ'],

  ['Ùk', 'त्त'], ['Ù', 'त्त्'], ['ä', 'क्त'], ['–', 'दृ'], ['—', 'कृ'],
  ['é', 'न्न'], ['™', 'न्न्'], ['=kk', '=k'], ['f=k', 'f='],

  ['à', 'ह्न'], ['á', 'ह्य'], ['â', 'हृ'], ['ã', 'ह्म'], ['ºz', 'ह्र'],
  ['º', 'ह्'], ['í', 'द्द'], ['{k', 'क्ष'], ['{', 'क्ष्'], ['=', 'त्र'], ['«', 'त्र्'],

  ['Nî', 'छ्य'], ['Vî', 'ट्य'], ['Bî', 'ठ्य'], ['Mî', 'ड्य'], ['<î', 'ढ्य'],
  ['|', 'द्य'], ['K', 'ज्ञ'], ['}', 'द्व'],

  ['J', 'श्र'], ['Vª', 'ट्र'], ['Mª', 'ड्र'], ['<ªª', 'ढ्र'], ['Nª', 'छ्र'],
  ['Ø', 'क्र'], ['Ý', 'फ्र'], ['nzZ', 'र्द्र'], ['æ', 'द्र'], ['ç', 'प्र'],
  ['Á', 'प्र'], ['xz', 'ग्र'], ['#', 'रु'], [':', 'रू'],

  ['v‚', 'ऑ'], ['vks', 'ओ'], ['vkS', 'औ'], ['vk', 'आ'], ['v', 'अ'],
  ['b±', 'ईं'], ['Ã', 'ई'], ['bZ', 'ई'], ['b', 'इ'], ['m', 'उ'],
  ['Å', 'ऊ'], [',s', 'ऐ'], [',', 'ए'], ['_', 'ऋ'],

  ['ô', 'क्क'], ['d', 'क'], ['Dk', 'क'], ['D', 'क्'], ['£', 'ख'],
  ['[k', 'ख'], ['[', 'ख्'], ['x', 'ग'], ['Xk', 'ग'], ['X', 'ग्'],
  ['Ä', 'घ'], ['?k', 'घ'], ['?', 'घ्'], ['³', 'ङ'],

  ['p', 'च'], ['Pk', 'च'], ['P', 'च्'], ['N', 'छ'], ['t', 'ज'],
  ['Tk', 'ज'], ['T', 'ज्'], ['>', 'झ'], ['÷', 'झ्'], ['¥', 'ञ'],

  ['ê', 'ट्ट'], ['ë', 'ट्ठ'], ['V', 'ट'], ['B', 'ठ'], ['ì', 'ड्ड'],
  ['ï', 'ड्ढ'], ['M', 'ड'], ['<', 'ढ'], ['.k', 'ण'], ['.', 'ण्'],

  ['r', 'त'], ['Rk', 'त'], ['R', 'त्'], ['Fk', 'थ'], ['F', 'थ्'],
  [')', 'द्ध'], ['n', 'द'], ['/k', 'ध'], ['èk', 'ध'], ['/', 'ध्'],
  ['Ë', 'ध्'], ['è', 'ध्'], ['u', 'न'], ['Uk', 'न'], ['U', 'न्'],

  ['i', 'प'], ['Ik', 'प'], ['I', 'प्'], ['Q', 'फ'], ['¶', 'फ्'],
  ['c', 'ब'], ['Ck', 'ब'], ['C', 'ब्'], ['Hk', 'भ'], ['H', 'भ्'],
  ['e', 'म'], ['Ek', 'म'], ['E', 'म्'],

  [';', 'य'], ['¸', 'य्'], ['j', 'र'], ['y', 'ल'], ['Yk', 'ल'],
  ['Y', 'ल्'], ['G', 'ळ'], ['o', 'व'], ['Ok', 'व'], ['O', 'व्'],

  ["'k", 'श'], ["'", 'श्'], ['"k', 'ष'], ['"', 'ष्'], ['l', 'स'],
  ['Lk', 'स'], ['L', 'स्'], ['g', 'ह'],

  ['È', 'ीं'], ['z', '्र'],
  ['Ì', 'द्द'], ['Í', 'ट्ट'], ['Î', 'ट्ठ'], ['Ï', 'ड्ड'], ['Ñ', 'कृ'],
  ['Ò', 'भ'], ['Ó', '्य'], ['Ô', 'ड्ढ'], ['Ö', 'झ्'], ['Ük', 'श'], ['Ü', 'श्'],

  ['‚', 'ॉ'], ['¨', 'ो'], ['ks', 'ो'], ['©', 'ौ'], ['kS', 'ौ'],
  ['k', 'ा'], ['h', 'ी'], ['q', 'ु'], ['w', 'ू'], ['`', 'ृ'],
  ['s', 'े'], ['¢', 'े'], ['S', 'ै'],

  ['a', 'ं'], ['¡', 'ँ'], ['%', 'ः'], ['W', 'ॅ'], ['•', 'ऽ'],
  ['·', 'ऽ'], ['∙', 'ऽ'], ['~j', '्र'], ['~', '्'], ['\\', '?'],
  ['+', '़'], [' ः', ':'],

  ['^', '‘'], ['*', '’'], ['Þ', '“'], ['ß', '”'], ['(', ';'],
  ['¼', '('], ['½', ')'], ['¿', '{'], ['À', '}'], ['¾', '='],
  ['A', '।'], ['-', '.'], ['&', '-'], ['Œ', '॰'], [']', ','],
  ['~ ', '् '], ['@', '/'],

  ['ाे', 'ो'], ['ाॅ', 'ॉ'], ['ंै', 'ैं'], ['े्र', '्रे'],
  ['अौ', 'औ'], ['अो', 'ओ'], ['आॅ', 'ऑ'],
];

/**
 * Unicode -> Kruti Dev 010 replacement table.
 * Unreachable duplicate key ("् ") removed while preserving exact replacement order.
 */
const UNICODE_TO_KRUTI_RULES: readonly ReplacementPair[] = [
  ['‘', '^'], ['’', '*'], ['“', 'Þ'], ['”', 'ß'], ['(', '¼'],
  [')', '½'], ['{', '¿'], ['}', 'À'], ['=', '¾'], ['।', 'A'],
  ['?', '\\'], ['-', '&'], ['µ', '&'], ['॰', 'Œ'], [',', ']'],
  ['.', '-'], ['् ', '~ '],

  ['०', 'å'], ['१', 'ƒ'], ['२', '„'], ['३', '…'], ['४', '†'],
  ['५', '‡'], ['६', 'ˆ'], ['७', '‰'], ['८', 'Š'], ['९', '‹'],
  ['x', 'Û'], ['+', '$'], [';', '('], ['_', '&'],

  ['फ़्', '¶+'], ['क़', 'd+'], ['ख़', '[k+'], ['ग़', 'x+'], ['ज़्', 'T+'],
  ['ज़', 't+'], ['ड़', 'M+'], ['ढ़', '<+'], ['फ़', 'Q+'], ['य़', ';+'],
  ['ऱ', 'j+'], ['ऩ', 'u+'],

  ['त्त्', 'Ù'], ['त्त', 'Ùk'], ['क्त', 'ä'], ['दृ', '–'], ['कृ', '—'],

  ['श्व', 'Üo'], ['ह्न', 'à'], ['ह्य', 'á'], ['हृ', 'â'], ['ह्म', 'ã'],
  ['ह्र', 'ºz'], ['ह्', 'º'], ['द्द', 'í'], ['क्ष्', '{'], ['क्ष', '{k'],
  ['त्र्', '«'], ['त्र', '='], ['ज्ञ', 'K'],

  ['छ्य', 'Nî'], ['ट्य', 'Vî'], ['ठ्य', 'Bî'], ['ड्य', 'Mî'], ['ढ्य', '<î'],
  ['द्य', '|'], ['द्व', '}'],

  ['श्र', 'J'], ['ट्र', 'Vª'], ['ड्र', 'Mª'], ['ढ्र', '<ªª'], ['छ्र', 'Nª'],
  ['क्र', 'Ø'], ['फ्र', 'Ý'], ['द्र', 'æ'], ['प्र', 'ç'], ['ग्र', 'xz'],
  ['रु', '#'], ['रू', ':'], ['्र', 'z'],

  ['ओ', 'vks'], ['औ', 'vkS'], ['आ', 'vk'], ['अ', 'v'], ['ई', 'bZ'],
  ['इ', 'b'], ['उ', 'm'], ['ऊ', 'Å'], ['ऐ', ',s'], ['ए', ','], ['ऋ', '_'],

  ['क्', 'D'], ['क', 'd'], ['क्क', 'ô'], ['ख्', '['], ['ख', '[k'],
  ['ग्', 'X'], ['ग', 'x'], ['घ्', '?'], ['घ', '?k'], ['ङ', '³'],

  ['चै', 'pkS'], ['च्', 'P'], ['च', 'p'], ['छ', 'N'], ['ज्', 'T'],
  ['ज', 't'], ['झ्', '÷'], ['झ', '>'], ['ञ', '¥'],

  ['ट्ट', 'ê'], ['ट्ठ', 'ë'], ['ट', 'V'], ['ठ', 'B'], ['ड्ड', 'ì'],
  ['ड्ढ', 'ï'], ['ड', 'M'], ['ढ', '<'], ['ण्', '.'], ['ण', '.k'],

  ['त्', 'R'], ['त', 'r'], ['थ्', 'F'], ['थ', 'Fk'], ['द्ध', ')'],
  ['द', 'n'], ['ध्', 'è'], ['ध', 'èk'], ['न्', 'U'], ['न', 'u'],

  ['प्', 'I'], ['प', 'i'], ['फ्', '¶'], ['फ', 'Q'], ['ब्', 'C'],
  ['ब', 'c'], ['भ्', 'H'], ['भ', 'Hk'], ['म्', 'E'], ['म', 'e'],

  ['य्', '¸'], ['य', ';'], ['र', 'j'], ['ल्', 'Y'], ['ल', 'y'],
  ['ळ', 'G'], ['व्', 'O'], ['व', 'o'],

  ['श्', "'"], ['श', "'k"], ['ष्', '"'], ['ष', '"k'], ['स्', 'L'],
  ['स', 'l'], ['ह', 'g'],

  ['ऑ', 'v‚'], ['ॉ', '‚'], ['ो', 'ks'], ['ौ', 'kS'], ['ा', 'k'],
  ['ी', 'h'], ['ु', 'q'], ['ू', 'w'], ['ृ', '`'], ['े', 's'], ['ै', 'S'],

  ['ं', 'a'], ['ँ', '¡'], ['ः', '%'], ['ॅ', 'W'], ['ऽ', '·'],
  ['्', '~'], ['़', '+'], ['/', '@'],
];

interface CompiledRule {
  readonly source: string;
  readonly target: string;
  readonly needsRepeat: boolean;
}

function ruleCanRecur(source: string, target: string): boolean {
  if (source.length <= 1) {
    return target.includes(source);
  }
  if (target === '' || target.includes(source) || source.includes(target)) {
    return true;
  }
  const maxOverlap = Math.min(source.length, target.length);
  for (let len = 1; len <= maxOverlap; len++) {
    if (
      target.endsWith(source.slice(0, len)) ||
      target.startsWith(source.slice(source.length - len))
    ) {
      return true;
    }
  }
  return false;
}

function compileRules(rules: readonly ReplacementPair[]): readonly CompiledRule[] {
  return rules.map(([source, target]) => ({
    source,
    target,
    needsRepeat: ruleCanRecur(source, target),
  }));
}

const COMPILED_KRUTI_TO_UNICODE_RULES = compileRules(KRUTI_TO_UNICODE_RULES);
const COMPILED_UNICODE_TO_KRUTI_RULES = compileRules(UNICODE_TO_KRUTI_RULES);

const MATRAS_FOR_KRUTI_TO_UNICODE = new Set<string>([
  'अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ',
  'ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै', 'ो', 'ौ',
  'ं', ':', 'ँ', 'ॅ',
]);

const MATRAS_FOR_UNICODE_TO_KRUTI = new Set<string>([
  'ा', 'ि', 'ी', 'ु', 'ू', 'ृ', 'े', 'ै', 'ो', 'ौ',
  'ं', ':', 'ँ', 'ॅ',
]);

function applyReplacementRules(text: string, rules: readonly CompiledRule[]): string {
  let result = text;
  for (let i = 0; i < rules.length; i++) {
    const { source, target, needsRepeat } = rules[i];
    if (!result.includes(source)) {
      continue;
    }
    if (needsRepeat) {
      do {
        result = result.replaceAll(source, target);
      } while (result.includes(source));
    } else {
      result = result.replaceAll(source, target);
    }
  }
  return result;
}

/**
 * Splits long text into chunks up to MAX_CHUNK_SIZE, breaking on whitespace when possible
 * and guaranteeing forward progress even if no spaces exist.
 */
function processInChunks(input: string, transformChunk: (chunk: string) => string): string {
  if (input === '') {
    return '';
  }

  const textSize = input.length;
  if (textSize <= MAX_CHUNK_SIZE) {
    return transformChunk(input);
  }

  const parts: string[] = [];
  let start = 0;

  while (start < textSize) {
    let end = textSize;
    if (start + MAX_CHUNK_SIZE < textSize) {
      end = start + MAX_CHUNK_SIZE;
      while (end > start && input.charAt(end) !== ' ' && input.charAt(end) !== '\n') {
        end--;
      }
      if (end <= start) {
        end = start + MAX_CHUNK_SIZE;
      }
    }

    parts.push(transformChunk(input.substring(start, end)));
    start = end;
  }

  return parts.join('');
}

function convertKrutiChunkToUnicode(chunk: string): string {
  if (chunk === '') {
    return '';
  }

  let text = applyReplacementRules(chunk, COMPILED_KRUTI_TO_UNICODE_RULES);

  // Special glyph 1: ± (reph + anusvar)
  if (text.includes('±')) {
    text = text.replaceAll('±', 'Zं');
  }

  // Special glyph 2: Æ and chhotee ee matra ("f" -> "ि") moved one position forward
  if (text.includes('Æ')) {
    text = text.replaceAll('Æ', 'र्f');
  }

  let positionOfI = text.indexOf('f');
  while (positionOfI !== -1) {
    const nextChar = text.charAt(positionOfI + 1);
    text =
      text.slice(0, positionOfI) +
      nextChar +
      'ि' +
      text.slice(positionOfI + 1 + nextChar.length);
    positionOfI = text.indexOf('f', positionOfI);
  }

  // Special glyphs 3 & 4: Ç, É ("fa" -> "िं") moved two positions forward
  if (text.includes('Ç')) {
    text = text.replaceAll('Ç', 'fa');
  }
  if (text.includes('É')) {
    text = text.replaceAll('É', 'र्fa');
  }

  let positionOfFa = text.indexOf('fa');
  while (positionOfFa !== -1) {
    const nextChar = text.charAt(positionOfFa + 2);
    text =
      text.slice(0, positionOfFa) +
      nextChar +
      'िं' +
      text.slice(positionOfFa + 2 + nextChar.length);
    positionOfFa = text.indexOf('fa', positionOfFa);
  }

  // Special glyph 5: Ê ("ीZ")
  if (text.includes('Ê')) {
    text = text.replaceAll('Ê', 'ीZ');
  }

  // Fix chhotee ee matra on half-letters ("ि्" + consonant -> "्" + consonant + "ि")
  let positionOfWrongEe = text.indexOf('ि्');
  while (positionOfWrongEe !== -1) {
    const nextConsonant = text.charAt(positionOfWrongEe + 2);
    text =
      text.slice(0, positionOfWrongEe) +
      '्' +
      nextConsonant +
      'ि' +
      text.slice(positionOfWrongEe + 2 + nextConsonant.length);
    positionOfWrongEe = text.indexOf('ि्', positionOfWrongEe + 1);
  }

  // Reposition reph "Z" to preceding consonant cluster as "र्"
  let positionOfR = text.indexOf('Z', 1);
  while (positionOfR !== -1) {
    let probablePos = positionOfR - 1;

    while (probablePos >= 0 && MATRAS_FOR_KRUTI_TO_UNICODE.has(text.charAt(probablePos))) {
      probablePos--;
    }

    let prevPos = probablePos - 1;
    if (prevPos > 0) {
      while (prevPos >= 0 && text.charAt(prevPos) === '्') {
        probablePos = prevPos - 1;
        prevPos = probablePos - 1;
      }
    }

    if (probablePos < 0) {
      probablePos = 0;
    }

    text =
      text.slice(0, probablePos) +
      'र्' +
      text.slice(probablePos, positionOfR) +
      text.slice(positionOfR + 1);
    positionOfR = text.indexOf('Z', positionOfR + 1);
  }

  return text;
}

function convertUnicodeChunkToKruti(chunk: string): string {
  if (chunk === '') {
    return '';
  }

  let text = chunk;

  // Replace conjuncts and two-codepoint nukta characters with precomposed single-codepoint forms
  if (text.includes('त्र्य')) {
    text = text.replaceAll('त्र्य', '«य');
  }
  if (text.includes('श्र्य')) {
    text = text.replaceAll('श्र्य', 'Ü\u200d\u200dzय');
  }

  if (text.includes('\u093c')) {
    text = text.replaceAll('क़', 'क़');
    text = text.replace(/ख़\u200c?/g, 'ख़');
    text = text.replaceAll('ग़', 'ग़');
    text = text.replaceAll('ज़', 'ज़');
    text = text.replaceAll('ड़', 'ड़');
    text = text.replaceAll('ढ़', 'ढ़');
    text = text.replaceAll('ऩ', 'ऩ');
    text = text.replaceAll('फ़', 'फ़');
    text = text.replaceAll('य़', 'य़');
    text = text.replaceAll('ऱ', 'ऱ');
  }

  // Replace "ि" with "f" and move it before its consonant cluster (including half-letters)
  let positionOfF = text.indexOf('ि');
  while (positionOfF !== -1) {
    let clusterStart = positionOfF > 0 ? positionOfF - 1 : 0;
    while (clusterStart >= 2 && text.charAt(clusterStart - 1) === '्') {
      clusterStart -= 2;
    }
    text =
      text.slice(0, clusterStart) +
      'f' +
      text.slice(clusterStart, positionOfF) +
      text.slice(positionOfF + 1);
    positionOfF = text.indexOf('ि', positionOfF + 1);
  }

  // Reposition reph "र्" to "Z" after its target consonant cluster
  if (text.includes('र्')) {
    text += '  ';
    let positionOfHalfR = text.indexOf('र्', 1);

    while (positionOfHalfR !== -1) {
      let probablePos = positionOfHalfR + 2;

      while (
        probablePos < text.length &&
        MATRAS_FOR_UNICODE_TO_KRUTI.has(text.charAt(probablePos))
      ) {
        probablePos++;
      }

      let rightPos = probablePos + 1;
      while (rightPos < text.length && text.charAt(rightPos) === '्') {
        probablePos = rightPos + 1;
        rightPos = probablePos + 1;
      }

      const segmentEnd = probablePos + 1;
      text =
        text.slice(0, positionOfHalfR) +
        text.slice(positionOfHalfR + 2, segmentEnd) +
        'Z' +
        text.slice(segmentEnd);
      positionOfHalfR = text.indexOf('र्', positionOfHalfR);
    }

    text = text.slice(0, -2);
  }

  // Substitute Unicode characters with Kruti Dev 010 mappings
  text = applyReplacementRules(text, COMPILED_UNICODE_TO_KRUTI_RULES);

  // Post-substitution reph & matra cleanups
  if (text.includes('Z')) {
    text = text.replaceAll('Zksa', 'ksZa');
    text = text.replaceAll('~ Z', 'Z~');
    text = text.replaceAll('Zk', 'kZ');
    text = text.replaceAll('Zh', 'Ê');
  }

  return text;
}

export interface LegacySegment {
  readonly kind: 'kruti' | 'english';
  readonly text: string;
}

export interface UnicodeToKrutiResult {
  readonly text: string;
  readonly segments: readonly LegacySegment[];
}

const HAS_LATIN_LETTER = /[A-Za-z]/;
const HAS_DEVANAGARI = /[\u0900-\u097F]/;
const MIXED_TOKEN_REGEX = /([\u0900-\u097F\u200c\u200d]+|[A-Za-z]+)/g;
const SPLIT_BEFORE_ENGLISH_REGEX = /^([\s\S]*\s)(\S*)$/;
const SPLIT_AFTER_ENGLISH_REGEX = /^(\S*)(\s[\s\S]*)$/;

interface RawSegment {
  kind: 'kruti' | 'english';
  text: string;
}

function appendSegment(segments: RawSegment[], kind: 'kruti' | 'english', text: string): void {
  if (!text) {
    return;
  }
  const prev = segments[segments.length - 1];
  if (prev && prev.kind === kind) {
    prev.text += text;
  } else {
    segments.push({ kind, text });
  }
}

function splitMixedUnicodeInput(input: string): RawSegment[] {
  const tokens: Array<{ kind: 'devanagari' | 'english' | 'neutral'; text: string }> = [];
  let lastIndex = 0;
  MIXED_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = MIXED_TOKEN_REGEX.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'neutral', text: input.slice(lastIndex, match.index) });
    }
    const matchedText = match[0];
    tokens.push({
      kind: HAS_LATIN_LETTER.test(matchedText) ? 'english' : 'devanagari',
      text: matchedText,
    });
    lastIndex = match.index + matchedText.length;
  }
  if (lastIndex < input.length) {
    tokens.push({ kind: 'neutral', text: input.slice(lastIndex) });
  }

  const segments: RawSegment[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind === 'devanagari') {
      appendSegment(segments, 'kruti', token.text);
      continue;
    }
    if (token.kind === 'english') {
      appendSegment(segments, 'english', token.text);
      continue;
    }

    // Neutral token (whitespace, punctuation, digits)
    const prevKind = i > 0 ? tokens[i - 1].kind : null;
    const nextKind = i + 1 < tokens.length ? tokens[i + 1].kind : null;

    if (prevKind === 'english' && nextKind === 'english') {
      appendSegment(segments, 'english', token.text);
    } else if (prevKind === 'devanagari' && nextKind === 'devanagari') {
      appendSegment(segments, 'kruti', token.text);
    } else if (prevKind === null) {
      appendSegment(segments, nextKind === 'english' ? 'english' : 'kruti', token.text);
    } else if (nextKind === null) {
      appendSegment(segments, prevKind === 'english' ? 'english' : 'kruti', token.text);
    } else if (prevKind === 'devanagari' && nextKind === 'english') {
      // Split at last whitespace: leading punctuation + whitespace stays with Devanagari,
      // trailing punctuation glued to the English token (e.g. "(", '"') stays with English.
      const wsMatch = SPLIT_BEFORE_ENGLISH_REGEX.exec(token.text);
      if (wsMatch) {
        appendSegment(segments, 'kruti', wsMatch[1]);
        appendSegment(segments, 'english', wsMatch[2]);
      } else {
        appendSegment(segments, 'english', token.text);
      }
    } else {
      // prevKind === 'english' && nextKind === 'devanagari'
      // Split at first whitespace: punctuation glued to the end of English (e.g. ")", ".", ",")
      // stays with English; whitespace + punctuation before Devanagari stays with Devanagari.
      const wsMatch = SPLIT_AFTER_ENGLISH_REGEX.exec(token.text);
      if (wsMatch) {
        appendSegment(segments, 'english', wsMatch[1]);
        appendSegment(segments, 'kruti', wsMatch[2]);
      } else {
        appendSegment(segments, 'english', token.text);
      }
    }
  }

  return segments;
}

export function krutiDevToUnicode(input: string): string {
  return processInChunks(input, convertKrutiChunkToUnicode);
}

export function unicodeToKrutiDevDetailed(input: string): UnicodeToKrutiResult {
  if (input === '') {
    return { text: '', segments: [] };
  }

  // Fast path 1: No English letters -> convert entire text as Kruti Dev 010
  if (!HAS_LATIN_LETTER.test(input)) {
    const converted = processInChunks(input, convertUnicodeChunkToKruti);
    return {
      text: converted,
      segments: [{ kind: 'kruti', text: converted }],
    };
  }

  // Fast path 2: Contains English letters and no Devanagari -> pass through verbatim
  if (!HAS_DEVANAGARI.test(input)) {
    return {
      text: input,
      segments: [{ kind: 'english', text: input }],
    };
  }

  // Mixed Devanagari + English -> convert only Devanagari segments, keep English verbatim
  const rawSegments = splitMixedUnicodeInput(input);
  const convertedSegments: LegacySegment[] = [];
  let combined = '';

  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    const segText =
      seg.kind === 'kruti' ? processInChunks(seg.text, convertUnicodeChunkToKruti) : seg.text;
    convertedSegments.push({ kind: seg.kind, text: segText });
    combined += segText;
  }

  return {
    text: combined,
    segments: convertedSegments,
  };
}

export function unicodeToKrutiDev(input: string): string {
  return unicodeToKrutiDevDetailed(input).text;
}
