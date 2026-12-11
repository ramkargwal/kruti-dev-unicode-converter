import test from 'node:test';
import assert from 'node:assert/strict';
import { unicodeToKrutiDevDetailed } from './converter.ts';
import {
  buildWordClipboardHtml,
  convertLegacySegmentsToUnicode,
  extractFontFromStyleDecl,
  isKrutiDevFont,
  parseStyleSheetFontRules,
  parseWordClipboardHtml,
  sliceLegacySegments,
  spliceLegacySegments,
} from './wordPaste.ts';

/**
 * Minimal inert DOM parser for Node.js tests (mirrors browser DOMParser behavior for
 * elements, text nodes, comments, attributes, and basic HTML entities).
 */
interface TestNode {
  nodeType: number;
  nodeValue: string | null;
  childNodes: TestNode[];
  tagName?: string;
  attributes?: Map<string, string>;
  getAttribute?: (name: string) => string | null;
  textContent?: string;
}

const ENTITY_MAP: Record<string, string> = {
  nbsp: '\u00A0',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201C',
  rdquo: '\u201D',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) {
      return String.fromCodePoint(parseInt(entity.slice(1), 10));
    }
    return ENTITY_MAP[entity] ?? full;
  });
}

function makeElement(tagName: string, attrs: Map<string, string>): TestNode {
  const node: TestNode = {
    nodeType: 1,
    nodeValue: null,
    tagName: tagName.toUpperCase(),
    attributes: attrs,
    childNodes: [],
    getAttribute(name: string) {
      return attrs.get(name.toLowerCase()) ?? null;
    },
    get textContent() {
      return node.childNodes
        .map((c) => (c.nodeType === 3 ? (c.nodeValue ?? '') : c.nodeType === 1 ? (c.textContent ?? '') : ''))
        .join('');
    },
  };
  return node;
}

function parseAttributes(rawAttrs: string): Map<string, string> {
  const attrs = new Map<string, string>();
  const attrRegex = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const key = match[1].toLowerCase();
    const val = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
    attrs.set(key, val);
  }
  return attrs;
}

const VOID_TAGS = new Set(['br', 'img', 'meta', 'link', 'hr', 'input', 'col']);

function parseTestHtmlDocument(html: string): Document {
  const root = makeElement('document', new Map());
  const stack: TestNode[] = [root];
  const styleNodes: TestNode[] = [];
  let bodyNode: TestNode | null = null;

  let pos = 0;
  const len = html.length;

  while (pos < len) {
    const currentParent = stack[stack.length - 1];
    const parentTag = currentParent.tagName?.toLowerCase();

    // Raw text elements (<style>, <script>)
    if (parentTag === 'style' || parentTag === 'script') {
      const closePattern = new RegExp(`</${parentTag}\\s*>`, 'i');
      const rest = html.slice(pos);
      const closeMatch = closePattern.exec(rest);
      const rawText = closeMatch ? rest.slice(0, closeMatch.index) : rest;
      if (rawText) {
        currentParent.childNodes.push({ nodeType: 3, nodeValue: rawText, childNodes: [] });
      }
      if (!closeMatch) {
        break;
      }
      pos += closeMatch.index + closeMatch[0].length;
      stack.pop();
      continue;
    }

    const lt = html.indexOf('<', pos);
    if (lt === -1) {
      const text = decodeEntities(html.slice(pos));
      if (text) {
        currentParent.childNodes.push({ nodeType: 3, nodeValue: text, childNodes: [] });
      }
      break;
    }

    if (lt > pos) {
      const text = decodeEntities(html.slice(pos, lt));
      if (text) {
        currentParent.childNodes.push({ nodeType: 3, nodeValue: text, childNodes: [] });
      }
    }

    // Comment
    if (html.startsWith('<!--', lt)) {
      const endComment = html.indexOf('-->', lt + 4);
      const commentData = endComment === -1 ? html.slice(lt + 4) : html.slice(lt + 4, endComment);
      currentParent.childNodes.push({ nodeType: 8, nodeValue: commentData, childNodes: [] });
      pos = endComment === -1 ? len : endComment + 3;
      continue;
    }

    const gt = html.indexOf('>', lt + 1);
    if (gt === -1) {
      break;
    }

    const tagContent = html.slice(lt + 1, gt).trim();
    pos = gt + 1;

    if (!tagContent || tagContent.startsWith('!')) {
      continue;
    }

    if (tagContent.startsWith('/')) {
      const closeTag = tagContent.slice(1).trim().toLowerCase();
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tagName?.toLowerCase() === closeTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const selfClosing = tagContent.endsWith('/');
    const cleanTagContent = selfClosing ? tagContent.slice(0, -1).trim() : tagContent;
    const tagMatch = /^([a-zA-Z0-9_:-]+)([\s\S]*)$/.exec(cleanTagContent);
    if (!tagMatch) {
      continue;
    }

    const tagName = tagMatch[1].toLowerCase();
    const attrs = parseAttributes(tagMatch[2]);
    const el = makeElement(tagName, attrs);
    currentParent.childNodes.push(el);

    if (tagName === 'style') {
      styleNodes.push(el);
    }
    if (tagName === 'body') {
      bodyNode = el;
    }

    if (!selfClosing && !VOID_TAGS.has(tagName)) {
      stack.push(el);
    }
  }

  return {
    body: bodyNode ?? root,
    getElementsByTagName(name: string) {
      return name.toLowerCase() === 'style' ? styleNodes : [];
    },
  } as unknown as Document;
}

test('extractFontFromStyleDecl and isKrutiDevFont handle MS Word font properties accurately', () => {
  assert.equal(isKrutiDevFont('"Kruti Dev 010", sans-serif'), true);
  assert.equal(isKrutiDevFont('KrutiDev010'), true);
  assert.equal(isKrutiDevFont('"Calibri", sans-serif'), false);

  // Primary font-family takes precedence over mso-bidi-font-family
  assert.equal(
    extractFontFromStyleDecl('font-family:"Calibri",sans-serif;mso-bidi-font-family:"Kruti Dev 010"'),
    '"Calibri",sans-serif',
  );
  // mso-ascii-font-family works when font-family is omitted
  assert.equal(
    extractFontFromStyleDecl('mso-ascii-font-family:"Kruti Dev 010";mso-hansi-font-family:"Kruti Dev 010"'),
    '"Kruti Dev 010"',
  );
  // mso-ascii-theme-font resets back to Latin theme font
  assert.equal(
    extractFontFromStyleDecl('mso-ascii-theme-font:minor-latin;mso-hansi-theme-font:minor-latin'),
    'theme-latin',
  );
});

test('parseStyleSheetFontRules skips @font-face/@page/@list and extracts class/tag rules', () => {
  const css = `
    @font-face { font-family:"Kruti Dev 010"; panose-1:2 11 6 4 2 2 2 2 2 4; }
    @page WordSection1 { size:595.3pt 841.9pt; }
    @list l0 { mso-list-id:123; }
    p.MsoNormal, li.MsoNormal, div.MsoNormal {
      margin:0cm;
      font-size:14.0pt;
      font-family:"Kruti Dev 010";
    }
    .EnglishRun { font-family:"Calibri",sans-serif; }
  `;
  const rules = parseStyleSheetFontRules(css);
  assert.equal(rules.tagClassRules.get('p.msonormal'), '"Kruti Dev 010"');
  assert.equal(rules.tagClassRules.get('li.msonormal'), '"Kruti Dev 010"');
  assert.equal(rules.classRules.get('englishrun'), '"Calibri",sans-serif');
  assert.equal(rules.tagRules.get('font-face'), undefined);
});

test('parseWordClipboardHtml converts Kruti Dev runs and preserves English runs from MS Word HTML', () => {
  const wordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <meta name=Generator content="Microsoft Word 15">
      <style>
        @font-face { font-family:"Kruti Dev 010"; }
        p.MsoNormal { margin:0cm; font-family:"Calibri",sans-serif; }
      </style>
    </head>
    <body>
      <!--StartFragment-->
      <p class=MsoNormal><span style='font-family:"Kruti Dev 010"'>esjk uke </span><span style='font-family:"Calibri",sans-serif'>Rahul Sharma</span><span style='font-family:"Kruti Dev 010"'> gS vkSj </span><span style='font-family:"Calibri",sans-serif'>email test@example.com</span><span style='font-family:"Kruti Dev 010"'> gSA<o:p></o:p></span></p>
      <!--EndFragment-->
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(wordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(result.legacyText, 'esjk uke Rahul Sharma gS vkSj email test@example.com gSA');
  assert.equal(result.unicodeText, 'मेरा नाम Rahul Sharma है और email test@example.com है।');
  assert.deepEqual(result.segments, [
    { kind: 'kruti', text: 'esjk uke ' },
    { kind: 'english', text: 'Rahul Sharma' },
    { kind: 'kruti', text: ' gS vkSj ' },
    { kind: 'english', text: 'email test@example.com' },
    { kind: 'kruti', text: ' gSA' },
  ]);
});

test('parseWordClipboardHtml resolves ambiguous short words (is/us/in) accurately using Word font metadata', () => {
  const wordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <style>
        p.MsoNormal { font-family:"Kruti Dev 010"; }
      </style>
    </head>
    <body>
      <p class=MsoNormal><!--StartFragment-->us is ij dke fd;k] <span style='font-family:"Calibri",sans-serif;mso-bidi-font-family:"Kruti Dev 010"'>this is in us</span> vkSj <span style='mso-ascii-theme-font:minor-latin'>PDF</span> gSA<!--EndFragment--></p>
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(wordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(result.unicodeText, 'ने पे पर काम किया, this is in us और PDF है।');
});

test('parseWordClipboardHtml preserves paragraphs, blank lines, tables, and entities from MS Word', () => {
  const wordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <style>
        p.MsoNormal { font-family:"Kruti Dev 010"; }
      </style>
    </head>
    <body>
      <div class=WordSection1>
        <!--StartFragment-->
        <p class=MsoNormal>&mdash;i;k <span style='font-family:"Arial"'>Download</span> djsaA<o:p></o:p></p>
        <p class=MsoNormal><o:p>&nbsp;</o:p></p>
        <table>
          <tr>
            <td><p class=MsoNormal>uke<o:p></o:p></p></td>
            <td><p class=MsoNormal><span style='font-family:"Calibri"'>Status</span><o:p></o:p></p></td>
          </tr>
          <tr>
            <td><p class=MsoNormal>Hkkjr<o:p></o:p></p></td>
            <td><p class=MsoNormal><span style='font-family:"Calibri"'>OK</span><o:p></o:p></p></td>
          </tr>
        </table>
        <!--EndFragment-->
      </div>
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(wordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(result.unicodeText, 'कृपया Download करें।\n\nनाम\tStatus\nभारत\tOK');
});

test('parseWordClipboardHtml keeps pure English copied from MS Word verbatim', () => {
  const wordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <meta name=Generator content="Microsoft Word 16">
      <style>p.MsoNormal { font-family:"Calibri",sans-serif; }</style>
    </head>
    <body>
      <!--StartFragment-->
      <p class=MsoNormal>Annual Report 2026<o:p></o:p></p>
      <!--EndFragment-->
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(wordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(result.legacyText, 'Annual Report 2026');
  assert.equal(result.unicodeText, 'Annual Report 2026');
  assert.deepEqual(result.segments, [{ kind: 'english', text: 'Annual Report 2026' }]);
});

test('parseWordClipboardHtml returns null for non-Word HTML without Kruti Dev font', () => {
  const plainWebHtml = `
    <html><body><span style="font-family: Arial, sans-serif">esjk uke jkgqy gSA</span></body></html>
  `;
  const result = parseWordClipboardHtml(plainWebHtml, parseTestHtmlDocument);
  assert.equal(result, null);
});

test('parseWordClipboardHtml ignores script/style tags and HTML comments safely', () => {
  const maliciousWordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
    <head><style>p.MsoNormal { font-family:"Kruti Dev 010"; }</style></head>
    <body>
      <!--StartFragment-->
      <script>alert('xss')</script>
      <p class=MsoNormal onclick="alert(1)">Hkkjr <!--[if gte mso 9]>ignored<![endif]--><span style='font-family:"Calibri"'>India</span></p>
      <!--EndFragment-->
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(maliciousWordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(result.unicodeText, 'भारत India');
  assert.equal(result.legacyText.includes('alert'), false);
  assert.equal(result.legacyText.includes('ignored'), false);
});

test('spliceLegacySegments inserts MS Word paste into existing text without losing segments', () => {
  const existing = [
    { kind: 'kruti' as const, text: 'esjk ' },
    { kind: 'english' as const, text: 'Old' },
    { kind: 'kruti' as const, text: ' gSA' },
  ];
  const inserted = [
    { kind: 'english' as const, text: 'New' },
    { kind: 'kruti' as const, text: ' uke' },
  ];

  // Replace "Old" (indices 5..8)
  const spliced = spliceLegacySegments(existing, 5, 8, inserted);
  assert.deepEqual(spliced, [
    { kind: 'kruti', text: 'esjk ' },
    { kind: 'english', text: 'New' },
    { kind: 'kruti', text: ' uke gSA' },
  ]);
  assert.equal(convertLegacySegmentsToUnicode(spliced), 'मेरा New नाम है।');
});

test('parseWordClipboardHtml handles MS Word <!-- --> style wrapper and partial inline selection with unstyled English runs', () => {
  // Real MS Word partial selection (no <p> wrapper): Kruti Dev spans have explicit font-family,
  // while English runs inherit default document font (no inline font-family)
  const partialWordHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <meta name=Generator content="Microsoft Word 15">
      <style>
      <!--
       p.MsoNormal, li.MsoNormal, div.MsoNormal {
         margin:0in;
         font-size:11.0pt;
         font-family:"Calibri",sans-serif;
       }
      -->
      </style>
    </head>
    <body lang=EN-IN>
      <!--StartFragment--><span style='font-size:14.0pt;font-family:"Kruti Dev 010"'>jktdh; vkS|ksfxd çf'k{k.k laLFkku] gkalh </span><span style='font-size:14.0pt'>(Govt. ITI Hansi)</span><span style='font-size:14.0pt;font-family:"Kruti Dev 010"'> esa vk;ksftr </span><span style='font-size:14.0pt'>&quot;Skill &amp; Placement Workshop&quot;</span><span style='font-size:14.0pt;font-family:"Kruti Dev 010"'> ds nkSjku eq[; leUo;d us dgk fd </span><span style='font-size:14.0pt'>&quot;</span><span style='font-size:14.0pt;font-family:"Kruti Dev 010"'>=qfVghu </span><span style='font-size:14.0pt'>Data Entry</span><span style='font-size:14.0pt;font-family:"Kruti Dev 010"'> vkSj Li&quot;V laokn</span><!--EndFragment-->
    </body>
    </html>
  `;

  const result = parseWordClipboardHtml(partialWordHtml, parseTestHtmlDocument);
  assert.ok(result);
  assert.equal(
    result.unicodeText,
    'राजकीय औद्योगिक प्रशिक्षण संस्थान, हांसी (Govt. ITI Hansi) में आयोजित "Skill & Placement Workshop" के दौरान मुख्य समन्वयक ने कहा कि "त्रुटिहीन Data Entry और स्पष्ट संवाद',
  );

  // Full paragraph inside <!-- --> wrapped style block with bare English text in <p class=MsoNormal>
  const paragraphWordHtml = `
    <html xmlns:w="urn:schemas-microsoft-com:office:word">
    <head>
      <style>
      <!--
       /* Font Definitions */
       @font-face { font-family:"Kruti Dev 010"; }
       /* Style Definitions */
       p.MsoNormal { font-family:"Calibri",sans-serif; mso-ascii-font-family:Calibri; }
      -->
      </style>
    </head>
    <body>
      <!--StartFragment-->
      <p class=MsoNormal><span style='font-family:"Kruti Dev 010"'>jktdh; laLFkku </span>(Govt. ITI Hansi)<span style='font-family:"Kruti Dev 010"'> esa </span>Data Entry<o:p></o:p></p>
      <!--EndFragment-->
    </body>
    </html>
  `;

  const paraResult = parseWordClipboardHtml(paragraphWordHtml, parseTestHtmlDocument);
  assert.ok(paraResult);
  assert.equal(paraResult.unicodeText, 'राजकीय संस्थान (Govt. ITI Hansi) में Data Entry');
});

test('sliceLegacySegments slices accurately across mixed Kruti Dev and English boundaries', () => {
  const segments = [
    { kind: 'kruti' as const, text: 'esjk uke ' },
    { kind: 'english' as const, text: 'Rahul Sharma' },
    { kind: 'kruti' as const, text: ' gSA' },
  ];

  // Slice "uke Rahul" (indices 5..14)
  assert.deepEqual(sliceLegacySegments(segments, 5, 14), [
    { kind: 'kruti', text: 'uke ' },
    { kind: 'english', text: 'Rahul' },
  ]);

  // Empty range
  assert.deepEqual(sliceLegacySegments(segments, 5, 5), []);
});

test('buildWordClipboardHtml emits separate Kruti Dev and English spans, escapes Kruti special chars, and round-trips cleanly', () => {
  const unicodeInput =
    'राजकीय औद्योगिक प्रशिक्षण संस्थान, हांसी (Govt. ITI Hansi) में आयोजित "Skill & Placement Workshop" और स्पष्ट संवाद।\n\nढक्कन और झरना - Data Entry test.';

  const krutiResult = unicodeToKrutiDevDetailed(unicodeInput);
  const html = buildWordClipboardHtml(krutiResult.segments);

  // Contains explicit MS Word font styles for both Kruti Dev 010 and English (Calibri)
  assert.equal(html.includes("font-family:'Kruti Dev 010'"), true);
  assert.equal(html.includes("font-family:'Calibri',sans-serif"), true);
  assert.equal(html.includes('text-align:justify'), true);

  // Special Kruti Dev ASCII chars (< for ढ, > for झ, " for ष्, ' for श्, & for -) are safely HTML-escaped
  assert.equal(html.includes('&lt;'), true);
  assert.equal(html.includes('&gt;'), true);
  assert.equal(html.includes('&quot;'), true);
  assert.equal(html.includes('&#39;'), true);
  assert.equal(html.includes('&amp;'), true);

  // Full round-trip: pasting this generated MS Word HTML back preserves Hindi + English verbatim
  const roundTripped = parseWordClipboardHtml(html, parseTestHtmlDocument);
  assert.ok(roundTripped);
  assert.equal(roundTripped.legacyText, krutiResult.text);
  assert.equal(roundTripped.unicodeText, unicodeInput);

  // Inline option omits <p> wrapper for single-line partial selections
  const inlineHtml = buildWordClipboardHtml(
    [
      { kind: 'kruti', text: 'esjk ' },
      { kind: 'english', text: 'PDF' },
    ],
    { inline: true },
  );
  assert.equal(inlineHtml.includes('<p '), false);
  assert.equal(inlineHtml.includes("font-family:'Kruti Dev 010'"), true);
  assert.equal(inlineHtml.includes("font-family:'Calibri',sans-serif"), true);
});


