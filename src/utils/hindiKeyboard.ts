export type HindiKeyboardMode = 'off' | 'phonetic' | 'inscript';

/**
 * Standard Government of India (BIS / DOE) Devanagari InScript keyboard mapping.
 * Left hand maps vowel matras (unshifted) & independent vowels (shifted);
 * right hand maps Devanagari consonants & standard conjunct shortcuts.
 */
export const INSCRIPT_KEY_MAP: Readonly<Record<string, string>> = {
  // Unshifted vowels / matras / modifiers (left hand)
  '`': '़',
  '-': '-',
  '=': 'ृ',
  q: 'ौ',
  w: 'ै',
  e: 'ा',
  r: 'ी',
  t: 'ू',
  a: 'ो',
  s: 'े',
  d: '्',
  f: 'ि',
  g: 'ु',
  z: '़',
  x: 'ं',

  // Shifted independent vowels & modifiers (left hand)
  '~': '्',
  _: 'ः',
  '+': 'ऋ',
  Q: 'औ',
  W: 'ऐ',
  E: 'आ',
  R: 'ई',
  T: 'ऊ',
  A: 'ओ',
  S: 'ए',
  D: 'अ',
  F: 'इ',
  G: 'उ',
  X: 'ँ',

  // Unshifted consonants (right hand)
  y: 'ब',
  u: 'ह',
  i: 'ग',
  o: 'द',
  p: 'ज',
  '[': 'ड',
  ']': '़',
  h: 'प',
  j: 'र',
  k: 'क',
  l: 'त',
  ';': 'च',
  "'": 'ट',
  c: 'म',
  v: 'न',
  b: 'व',
  n: 'ल',
  m: 'स',
  ',': ',',
  '.': '.',
  '/': 'य',

  // Shifted consonants & standard InScript conjuncts (right hand)
  Y: 'भ',
  U: 'ङ',
  I: 'घ',
  O: 'ध',
  P: 'झ',
  '{': 'ढ',
  '}': 'ञ',
  H: 'फ',
  J: 'ऱ',
  K: 'ख',
  L: 'थ',
  ':': 'छ',
  '"': 'ठ',
  C: 'ण',
  V: 'ऩ',
  B: 'ऴ',
  N: 'ळ',
  M: 'श',
  '<': 'ष',
  '>': '।',
  '?': '?',

  // Standard InScript conjunct shortcuts on number row (Shift)
  '%': 'ज्ञ',
  '^': 'त्र',
  '&': 'क्ष',
  '*': 'श्र',
  ')': '॰',
};

export interface InScriptReferenceRow {
  readonly group: string;
  readonly items: readonly { key: string; char: string }[];
}

export const INSCRIPT_REFERENCE_ROWS: readonly InScriptReferenceRow[] = [
  {
    group: 'मात्राएँ (Unshifted)',
    items: [
      { key: 'e', char: 'ा' },
      { key: 'f', char: 'ि' },
      { key: 'r', char: 'ी' },
      { key: 'g', char: 'ु' },
      { key: 't', char: 'ू' },
      { key: 's', char: 'े' },
      { key: 'w', char: 'ै' },
      { key: 'a', char: 'ो' },
      { key: 'q', char: 'ौ' },
      { key: 'd', char: '्' },
      { key: 'x', char: 'ं' },
      { key: '=', char: 'ृ' },
    ],
  },
  {
    group: 'स्वर (Shift)',
    items: [
      { key: 'D', char: 'अ' },
      { key: 'E', char: 'आ' },
      { key: 'F', char: 'इ' },
      { key: 'R', char: 'ई' },
      { key: 'G', char: 'उ' },
      { key: 'T', char: 'ऊ' },
      { key: 'S', char: 'ए' },
      { key: 'W', char: 'ऐ' },
      { key: 'A', char: 'ओ' },
      { key: 'Q', char: 'औ' },
      { key: 'X', char: 'ँ' },
      { key: '_', char: 'ः' },
    ],
  },
  {
    group: 'व्यंजन (मुख्य)',
    items: [
      { key: 'k/K', char: 'क/ख' },
      { key: 'i/I', char: 'ग/घ' },
      { key: ';/:', char: 'च/छ' },
      { key: 'p/P', char: 'ज/झ' },
      { key: '\'/"', char: 'ट/ठ' },
      { key: '[/ {', char: 'ड/ढ' },
      { key: 'l/L', char: 'त/थ' },
      { key: 'o/O', char: 'द/ध' },
      { key: 'v/C', char: 'न/ण' },
      { key: 'h/H', char: 'प/फ' },
      { key: 'y/Y', char: 'ब/भ' },
      { key: 'c', char: 'म' },
      { key: '/ j n b', char: 'य र ल व' },
      { key: 'M < m u', char: 'श ष स ह' },
      { key: '> & ^ % *', char: '। क्ष त्र ज्ञ श्र' },
    ],
  },
];

export function mapInScriptKey(key: string): string | null {
  if (key.length !== 1) {
    return null;
  }
  return INSCRIPT_KEY_MAP[key] ?? null;
}

// High-frequency Hindi everyday & official drafting words for crisp first-choice accuracy
const PHONETIC_COMMON_WORDS: Readonly<Record<string, readonly string[]>> = {
  aap: ['आप'],
  aapka: ['आपका'],
  aapki: ['आपकी'],
  aapke: ['आपके'],
  aur: ['और'],
  bharat: ['भारत'],
  bharatiya: ['भारतीय'],
  bhi: ['भी'],
  date: ['दिनांक', 'डेट'],
  dinank: ['दिनांक'],
  dvitiya: ['द्वितीय'],
  dwara: ['द्वारा'],
  ek: ['एक'],
  evam: ['एवं'],
  gaya: ['गया'],
  gayi: ['गई', 'गयी'],
  gaye: ['गए', 'गये'],
  govt: ['Govt', 'सरकारी'],
  hai: ['है'],
  hain: ['हैं'],
  ham: ['हम'],
  hamara: ['हमारा'],
  hansi: ['हांसी', 'हंसी'],
  haryana: ['हरियाणा'],
  hindi: ['हिंदी', 'हिन्दी'],
  hisar: ['हिसार'],
  ho: ['हो'],
  hoga: ['होगा'],
  hogi: ['होगी'],
  hona: ['होना'],
  hota: ['होता'],
  hoti: ['होती'],
  hua: ['हुआ'],
  hui: ['हुई'],
  hue: ['हुए'],
  is: ['इस'],
  iske: ['इसके'],
  iski: ['इसकी'],
  isme: ['इसमें'],
  ismein: ['इसमें'],
  iti: ['आईटीआई', 'ITI'],
  ja: ['जा'],
  jata: ['जाता'],
  jati: ['जाती'],
  jaye: ['जाए', 'जाये'],
  ji: ['जी'],
  jo: ['जो'],
  ka: ['का'],
  kar: ['कर'],
  karna: ['करना'],
  karne: ['करने'],
  karke: ['करके'],
  karyalaya: ['कार्यालय'],
  karyalay: ['कार्यालय'],
  ke: ['के'],
  ki: ['की', 'कि'],
  kiya: ['किया'],
  kiye: ['किए', 'किये'],
  ko: ['को'],
  kramank: ['क्रमांक'],
  kripya: ['कृपया'],
  kruti: ['कृति'],
  kuch: ['कुछ'],
  kuchh: ['कुछ'],
  kumar: ['कुमार', 'कुमर'],
  kya: ['क्या'],
  liye: ['लिए', 'लिये'],
  mahoday: ['महोदय'],
  mahodaya: ['महोदया'],
  main: ['मैं'],
  me: ['में', 'मे'],
  mein: ['में'],
  mera: ['मेरा'],
  meri: ['मेरी'],
  mere: ['मेरे'],
  mukhya: ['मुख्य'],
  naam: ['नाम'],
  nahi: ['नहीं'],
  nahin: ['नहीं'],
  namaste: ['नमस्ते'],
  namaskar: ['नमस्कार'],
  ne: ['ने'],
  nivedan: ['निवेदन'],
  par: ['पर'],
  parantu: ['परंतु', 'परन्तु'],
  patra: ['पत्र'],
  pradesh: ['प्रदेश'],
  prakash: ['प्रकाश'],
  prashikshan: ['प्रशिक्षण'],
  prati: ['प्रति'],
  pratham: ['प्रथम'],
  rajkiya: ['राजकीय'],
  ram: ['राम'],
  raha: ['रहा'],
  rahi: ['रही'],
  rahe: ['रहे'],
  sabhi: ['सभी'],
  sahi: ['सही'],
  samay: ['समय'],
  sambandh: ['संबंध', 'सम्बन्ध'],
  samvad: ['संवाद'],
  sansthan: ['संस्थान'],
  sarkar: ['सरकार'],
  sarkari: ['सरकारी'],
  se: ['से'],
  seva: ['सेवा'],
  sewa: ['सेवा'],
  shri: ['श्री'],
  shriman: ['श्रीमान'],
  shrimati: ['श्रीमती'],
  shuru: ['शुरू'],
  siksha: ['शिक्षा'],
  shiksha: ['शिक्षा'],
  spasht: ['स्पष्ट'],
  suchna: ['सूचना'],
  sudarshan: ['सुदर्शन'],
  tak: ['तक'],
  tatha: ['तथा'],
  tha: ['था'],
  thi: ['थी'],
  the: ['थे'],
  to: ['तो'],
  trutiheen: ['त्रुटिहीन'],
  unke: ['उनके'],
  unki: ['उनकी'],
  unhone: ['उन्होंने'],
  us: ['उस'],
  uske: ['उसके'],
  uski: ['उसकी'],
  va: ['व'],
  vibhag: ['विभाग'],
  vidyalaya: ['विद्यालय'],
  vishay: ['विषय'],
  wa: ['व'],
  wah: ['वह'],
  wahan: ['वहाँ', 'वहां'],
  yah: ['यह'],
  yahan: ['यहाँ', 'यहां'],
  ya: ['या'],
  yadi: ['यदि'],
  ye: ['ये'],
  yojana: ['योजना'],
};

interface PhoneticRule {
  readonly latin: string;
  readonly devanagari: string;
}

const PHONETIC_CONSONANTS: readonly PhoneticRule[] = [
  { latin: 'ksh', devanagari: 'क्ष' },
  { latin: 'shr', devanagari: 'श्र' },
  { latin: 'chh', devanagari: 'छ' },
  { latin: 'gya', devanagari: 'ज्ञ' },
  { latin: 'gy', devanagari: 'ज्ञ' },
  { latin: 'jn', devanagari: 'ज्ञ' },
  { latin: 'tr', devanagari: 'त्र' },
  { latin: 'kh', devanagari: 'ख' },
  { latin: 'gh', devanagari: 'घ' },
  { latin: 'ch', devanagari: 'च' },
  { latin: 'jh', devanagari: 'झ' },
  { latin: 'th', devanagari: 'थ' },
  { latin: 'dh', devanagari: 'ध' },
  { latin: 'ph', devanagari: 'फ' },
  { latin: 'bh', devanagari: 'भ' },
  { latin: 'sh', devanagari: 'श' },
  { latin: 'k', devanagari: 'क' },
  { latin: 'q', devanagari: 'क़' },
  { latin: 'g', devanagari: 'ग' },
  { latin: 'c', devanagari: 'क' },
  { latin: 'j', devanagari: 'ज' },
  { latin: 'z', devanagari: 'ज़' },
  { latin: 't', devanagari: 'त' },
  { latin: 'd', devanagari: 'द' },
  { latin: 'n', devanagari: 'न' },
  { latin: 'p', devanagari: 'प' },
  { latin: 'f', devanagari: 'फ़' },
  { latin: 'b', devanagari: 'ब' },
  { latin: 'm', devanagari: 'म' },
  { latin: 'y', devanagari: 'य' },
  { latin: 'r', devanagari: 'र' },
  { latin: 'l', devanagari: 'ल' },
  { latin: 'v', devanagari: 'व' },
  { latin: 'w', devanagari: 'व' },
  { latin: 's', devanagari: 'स' },
  { latin: 'h', devanagari: 'ह' },
  { latin: 'x', devanagari: 'क्ष' },
];

const PHONETIC_VOWELS: readonly {
  readonly latin: string;
  readonly independent: string;
  readonly matra: string;
}[] = [
  { latin: 'aa', independent: 'आ', matra: 'ा' },
  { latin: 'ai', independent: 'ऐ', matra: 'ै' },
  { latin: 'au', independent: 'औ', matra: 'ौ' },
  { latin: 'ou', independent: 'औ', matra: 'ौ' },
  { latin: 'ee', independent: 'ई', matra: 'ी' },
  { latin: 'ii', independent: 'ई', matra: 'ी' },
  { latin: 'oo', independent: 'ऊ', matra: 'ू' },
  { latin: 'uu', independent: 'ऊ', matra: 'ू' },
  { latin: 'ri', independent: 'ऋ', matra: 'ृ' },
  { latin: 'a', independent: 'अ', matra: '' },
  { latin: 'i', independent: 'इ', matra: 'ि' },
  { latin: 'u', independent: 'उ', matra: 'ु' },
  { latin: 'e', independent: 'ए', matra: 'े' },
  { latin: 'o', independent: 'ओ', matra: 'ो' },
];

const HALANT = '्';

function matchConsonantAt(
  lower: string,
  pos: number,
  options: { retroflex?: boolean; useSsa?: boolean },
): { len: number; ch: string } | null {
  for (let i = 0; i < PHONETIC_CONSONANTS.length; i++) {
    const rule = PHONETIC_CONSONANTS[i];
    if (lower.startsWith(rule.latin, pos)) {
      let ch = rule.devanagari;
      if (options.retroflex) {
        if (rule.latin === 't') ch = 'ट';
        else if (rule.latin === 'th') ch = 'ठ';
        else if (rule.latin === 'd') ch = 'ड';
        else if (rule.latin === 'dh') ch = 'ढ';
        else if (rule.latin === 'n') ch = 'ण';
      }
      if (options.useSsa && rule.latin === 'sh') {
        ch = 'ष';
      }
      return { len: rule.latin.length, ch };
    }
  }
  return null;
}

function matchVowelAt(
  lower: string,
  pos: number,
  options: { longEndVowels?: boolean },
): { len: number; independent: string; matra: string } | null {
  for (let i = 0; i < PHONETIC_VOWELS.length; i++) {
    const rule = PHONETIC_VOWELS[i];
    if (lower.startsWith(rule.latin, pos)) {
      // Only treat `ri` as ऋ/ृ when NOT followed by another vowel (e.g. `kriya` -> क्रिय, `kripa` -> कृपा)
      if (rule.latin === 'ri') {
        const nextChar = lower.charAt(pos + 2);
        if (nextChar && 'aeiou'.includes(nextChar)) {
          continue;
        }
      }
      let matra = rule.matra;
      let independent = rule.independent;
      const isAtEnd = pos + rule.latin.length === lower.length;
      if (isAtEnd && options.longEndVowels) {
        if (rule.latin === 'a') {
          matra = 'ा';
        } else if (rule.latin === 'i') {
          matra = 'ी';
          independent = 'ई';
        } else if (rule.latin === 'u') {
          matra = 'ू';
          independent = 'ऊ';
        }
      }
      return { len: rule.latin.length, independent, matra };
    }
  }
  return null;
}

function transliterateAlgorithmic(
  rawWord: string,
  options: {
    anusvaraBeforeConsonant?: boolean;
    retroflex?: boolean;
    useSsa?: boolean;
    longEndVowels?: boolean;
  } = {},
): string {
  const lower = rawWord.toLowerCase();
  const len = lower.length;
  let pos = 0;
  let out = '';

  while (pos < len) {
    // Handle uppercase ITRANS hints (A, I, U, T, D, N, S) if user explicitly typed them
    const rawCh = rawWord.charAt(pos);
    if (pos > 0 && (rawCh === 'A' || rawCh === 'I' || rawCh === 'U')) {
      const matra = rawCh === 'A' ? 'ा' : rawCh === 'I' ? 'ी' : 'ू';
      out += matra;
      pos++;
      continue;
    }

    // Nasal `n` / `m` before another consonant -> anusvara `ं` when enabled
    if (
      options.anusvaraBeforeConsonant &&
      pos > 0 &&
      (lower.charAt(pos) === 'n' || lower.charAt(pos) === 'm') &&
      pos + 1 < len
    ) {
      const nextIsVowel = matchVowelAt(lower, pos + 1, {}) !== null;
      const nextIsConsonant = matchConsonantAt(lower, pos + 1, options) !== null;
      if (!nextIsVowel && nextIsConsonant) {
        out += 'ं';
        pos++;
        continue;
      }
    }

    const consonant = matchConsonantAt(lower, pos, options);
    if (consonant) {
      out += consonant.ch;
      pos += consonant.len;

      // Special case: `gya` already includes inherent `a` if matched as `gya`
      if (lower.startsWith('gya', pos - consonant.len) && consonant.len === 3) {
        continue;
      }

      const vowel = matchVowelAt(lower, pos, options);
      if (vowel) {
        out += vowel.matra;
        pos += vowel.len;
      } else if (pos < len) {
        const nextConsonant = matchConsonantAt(lower, pos, options);
        if (nextConsonant) {
          out += HALANT;
        }
      }
      continue;
    }

    const vowel = matchVowelAt(lower, pos, options);
    if (vowel) {
      out += vowel.independent;
      pos += vowel.len;
      continue;
    }

    out += rawWord.charAt(pos);
    pos++;
  }

  return out;
}

/**
 * Generates ranked offline Hindi (Devanagari) phonetic transliteration candidates
 * for a Latin/Hinglish word (e.g. `namaste` -> `['नमस्ते', ...]`).
 */
export function getPhoneticCandidates(latinWord: string): string[] {
  const trimmed = latinWord.trim();
  if (!trimmed || !/^[A-Za-z]+$/.test(trimmed)) {
    return [];
  }

  const lower = trimmed.toLowerCase();
  const candidates: string[] = [];
  const pushUnique = (value: string) => {
    if (value && !candidates.includes(value)) {
      candidates.push(value);
    }
  };

  const dictHits = PHONETIC_COMMON_WORDS[lower];
  if (dictHits) {
    for (let i = 0; i < dictHits.length; i++) {
      pushUnique(dictHits[i]);
    }
  }

  // Primary algorithmic candidate (with natural anusvara before consonants)
  pushUnique(
    transliterateAlgorithmic(trimmed, {
      anusvaraBeforeConsonant: true,
      longEndVowels: false,
    }),
  );

  // Alternate with long final vowel (e.g. `raja` -> `राजा`, `pani` -> `पानी`, `shuru` -> `शुरू`)
  pushUnique(
    transliterateAlgorithmic(trimmed, {
      anusvaraBeforeConsonant: true,
      longEndVowels: true,
    }),
  );

  // Alternate with explicit half-nasal (`हिन्दी` vs `हिंदी`)
  pushUnique(
    transliterateAlgorithmic(trimmed, {
      anusvaraBeforeConsonant: false,
      longEndVowels: false,
    }),
  );

  // Alternate with retroflex consonants (`ट/ठ/ड/ढ/ण`) or `ष` when relevant
  if (/[tdn]/.test(lower)) {
    pushUnique(
      transliterateAlgorithmic(trimmed, {
        anusvaraBeforeConsonant: true,
        retroflex: true,
        longEndVowels: false,
      }),
    );
  } else if (lower.includes('sh')) {
    pushUnique(
      transliterateAlgorithmic(trimmed, {
        anusvaraBeforeConsonant: true,
        useSsa: true,
      }),
    );
  }

  return candidates.slice(0, 4);
}

export interface ActiveLatinWord {
  readonly word: string;
  readonly start: number;
  readonly end: number;
}

const LATIN_LETTER_REGEX = /^[A-Za-z]$/;

/**
 * Extracts the active ASCII Latin word immediately before `caretPos` (when caret is
 * at the end of a Latin word and not in the middle of an English word).
 */
export function getActiveLatinWordAtCaret(text: string, caretPos: number): ActiveLatinWord | null {
  if (!text || caretPos <= 0 || caretPos > text.length) {
    return null;
  }
  // Do not trigger if caret is immediately before another Latin letter
  if (caretPos < text.length && LATIN_LETTER_REGEX.test(text.charAt(caretPos))) {
    return null;
  }

  let start = caretPos;
  while (start > 0 && LATIN_LETTER_REGEX.test(text.charAt(start - 1))) {
    start--;
  }
  if (start === caretPos) {
    return null;
  }
  // Ignore very long tokens (e.g. URLs/identifiers)
  if (caretPos - start > 32) {
    return null;
  }

  return {
    word: text.slice(start, caretPos),
    start,
    end: caretPos,
  };
}
