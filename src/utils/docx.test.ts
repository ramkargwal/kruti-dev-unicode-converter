import test from 'node:test';
import assert from 'node:assert/strict';
import { strToU8, unzipSync, zipSync, strFromU8 } from 'fflate';
import { unicodeToKrutiDevDetailed } from './converter.ts';
import { buildExportFilename, buildKrutiDevDocx, buildUnicodeDocx, parseDocxFile } from './docx.ts';

/**
 * Minimal inert XML DOM parser for Node.js tests (mirrors browser DOMParser('application/xml')).
 */
interface TestAttr {
  name: string;
  value: string;
}

interface TestXmlNode {
  nodeType: number;
  nodeValue: string | null;
  childNodes: TestXmlNode[];
  tagName?: string;
  localName?: string;
  attributes?: TestAttr[];
  getAttribute?: (name: string) => string | null;
  textContent?: string;
}

function decodeXmlEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return String.fromCodePoint(parseInt(entity.slice(2), 16));
    }
    if (entity.startsWith('#')) {
      return String.fromCodePoint(parseInt(entity.slice(1), 10));
    }
    switch (entity) {
      case 'amp':
        return '&';
      case 'lt':
        return '<';
      case 'gt':
        return '>';
      case 'quot':
        return '"';
      case 'apos':
        return "'";
      default:
        return full;
    }
  });
}

function makeXmlElement(tagName: string, attrs: TestAttr[]): TestXmlNode {
  const colonIdx = tagName.indexOf(':');
  const localName = colonIdx === -1 ? tagName : tagName.slice(colonIdx + 1);
  const attrMap = new Map<string, string>();
  for (const attr of attrs) {
    attrMap.set(attr.name, attr.value);
  }
  const node: TestXmlNode = {
    nodeType: 1,
    nodeValue: null,
    tagName,
    localName,
    attributes: attrs,
    childNodes: [],
    getAttribute(name: string) {
      return attrMap.get(name) ?? null;
    },
    get textContent() {
      return node.childNodes
        .map((c) => (c.nodeType === 3 ? (c.nodeValue ?? '') : c.nodeType === 1 ? (c.textContent ?? '') : ''))
        .join('');
    },
  };
  return node;
}

function parseXmlAttrs(raw: string): TestAttr[] {
  const attrs: TestAttr[] = [];
  const regex = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    attrs.push({
      name: match[1],
      value: decodeXmlEntities(match[2] ?? match[3] ?? ''),
    });
  }
  return attrs;
}

function parseTestXmlDocument(xml: string): Document {
  const root = makeXmlElement('document', []);
  const stack: TestXmlNode[] = [root];
  let pos = 0;
  const len = xml.length;

  while (pos < len) {
    const lt = xml.indexOf('<', pos);
    if (lt === -1) {
      const text = decodeXmlEntities(xml.slice(pos));
      if (text) {
        stack[stack.length - 1].childNodes.push({ nodeType: 3, nodeValue: text, childNodes: [] });
      }
      break;
    }
    if (lt > pos) {
      const text = decodeXmlEntities(xml.slice(pos, lt));
      if (text) {
        stack[stack.length - 1].childNodes.push({ nodeType: 3, nodeValue: text, childNodes: [] });
      }
    }

    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      pos = end === -1 ? len : end + 3;
      continue;
    }
    if (xml.startsWith('<?', lt)) {
      const end = xml.indexOf('?>', lt + 2);
      pos = end === -1 ? len : end + 2;
      continue;
    }

    const gt = xml.indexOf('>', lt + 1);
    if (gt === -1) {
      break;
    }
    const inner = xml.slice(lt + 1, gt).trim();
    pos = gt + 1;

    if (inner.startsWith('/')) {
      if (stack.length > 1) {
        stack.pop();
      }
      continue;
    }

    const selfClosing = inner.endsWith('/');
    const cleaned = selfClosing ? inner.slice(0, -1).trim() : inner;
    const spaceIdx = cleaned.search(/\s/);
    const tagName = spaceIdx === -1 ? cleaned : cleaned.slice(0, spaceIdx);
    const rawAttrs = spaceIdx === -1 ? '' : cleaned.slice(spaceIdx + 1);

    const el = makeXmlElement(tagName, parseXmlAttrs(rawAttrs));
    stack[stack.length - 1].childNodes.push(el);
    if (!selfClosing) {
      stack.push(el);
    }
  }

  const documentElement = root.childNodes.find((n) => n.nodeType === 1) ?? root;
  return { documentElement } as unknown as Document;
}

test('buildKrutiDevDocx and parseDocxFile round-trip mixed Hindi + English with special Kruti glyphs', () => {
  const sourceUnicode =
    'राजकीय औद्योगिक प्रशिक्षण संस्थान, हांसी (Govt. ITI Hansi) में "Skill & Placement Workshop"\n' +
    'द्वितीय पैराग्राफ,\tत्रुटिहीन Data Entry और स्पष्ट संवाद - झील व ढोल।\n' +
    '\n' +
    'अंतिम पंक्ति (2026)';

  const detailed = unicodeToKrutiDevDetailed(sourceUnicode);
  const docxBytes = buildKrutiDevDocx(detailed.segments);

  // Verify ZIP structure contains standard OOXML parts
  const files = unzipSync(docxBytes);
  assert.ok(files['[Content_Types].xml']);
  assert.ok(files['_rels/.rels']);
  assert.ok(files['word/document.xml']);
  assert.ok(files['word/styles.xml']);

  const docXml = strFromU8(files['word/document.xml']);
  assert.ok(docXml.includes('w:ascii="Kruti Dev 010"'));
  assert.ok(docXml.includes('w:ascii="Calibri"'));
  assert.ok(docXml.includes('<w:jc w:val="both"/>'));
  assert.ok(docXml.includes('<w:tab/>'));

  const parsed = parseDocxFile(docxBytes, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.hasKrutiFont, true);
  assert.equal(parsed.rawText, detailed.text);
  assert.equal(parsed.unicodeText, sourceUnicode);
});

test('buildUnicodeDocx and parseDocxFile round-trip Unicode Hindi + English text', () => {
  const sourceUnicode = 'नमस्ते भारत (India)\nदूसरी पंक्ति\tटैब के साथ';
  const docxBytes = buildUnicodeDocx(sourceUnicode);

  const files = unzipSync(docxBytes);
  const docXml = strFromU8(files['word/document.xml']);
  assert.ok(docXml.includes('w:cs="Mangal"'));
  assert.ok(docXml.includes('w:ascii="Calibri"'));

  const parsed = parseDocxFile(docxBytes, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.hasKrutiFont, false);
  assert.equal(parsed.rawText, sourceUnicode);
});

test('parseDocxFile resolves Kruti Dev font via styles.xml inheritance and preserves English runs', () => {
  const stylesXml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">' +
    '<w:rPr><w:rFonts w:ascii="Kruti Dev 010" w:hAnsi="Kruti Dev 010"/></w:rPr>' +
    '</w:style>' +
    '<w:style w:type="paragraph" w:styleId="BodyCopy">' +
    '<w:basedOn w:val="Normal"/>' +
    '</w:style>' +
    '<w:style w:type="character" w:styleId="EnglishSpan">' +
    '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr>' +
    '</w:style>' +
    '</w:styles>';

  const documentXml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' +
    '<w:p>' +
    '<w:pPr><w:pStyle w:val="BodyCopy"/></w:pPr>' +
    '<w:r><w:t xml:space="preserve">ueLrs </w:t></w:r>' +
    '<w:r><w:rPr><w:rStyle w:val="EnglishSpan"/></w:rPr><w:t>Govt. ITI Hansi</w:t></w:r>' +
    '</w:p>' +
    '</w:body>' +
    '</w:document>';

  const fakeDocx = zipSync({
    'word/styles.xml': strToU8(stylesXml),
    'word/document.xml': strToU8(documentXml),
  });

  const parsed = parseDocxFile(fakeDocx, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.hasKrutiFont, true);
  assert.equal(parsed.unicodeText, 'नमस्ते Govt. ITI Hansi');
});

test('parseDocxFile extracts Word tables and hyperlinks cleanly', () => {
  const documentXml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' +
    '<w:p>' +
    '<w:hyperlink><w:r><w:rPr><w:rFonts w:ascii="Calibri"/></w:rPr><w:t>example.com</w:t></w:r></w:hyperlink>' +
    '</w:p>' +
    '<w:tbl>' +
    '<w:tr>' +
    '<w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Kruti Dev 010"/></w:rPr><w:t>uke</w:t></w:r></w:p></w:tc>' +
    '<w:tc><w:p><w:r><w:rPr><w:rFonts w:ascii="Calibri"/></w:rPr><w:t>Data Entry</w:t></w:r></w:p></w:tc>' +
    '</w:tr>' +
    '</w:tbl>' +
    '</w:body>' +
    '</w:document>';

  const fakeDocx = zipSync({
    'word/document.xml': strToU8(documentXml),
  });

  const parsed = parseDocxFile(fakeDocx, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.hasKrutiFont, true);
  assert.equal(parsed.unicodeText, 'example.com\nनाम\tData Entry');
});

test('buildUnicodeDocx strips invalid XML control characters and parseDocxFile rejects invalid archives', () => {
  const docxBytes = buildUnicodeDocx('Hello\u0000\u0007World');
  const parsed = parseDocxFile(docxBytes, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.rawText, 'HelloWorld');

  assert.throws(() => parseDocxFile(new Uint8Array(0)), /empty/i);
  assert.throws(() => parseDocxFile(strToU8('not a zip file')), /invalid|corrupted/i);
});

test('pure Kruti Dev .docx with Calibri Normal style keeps pure kruti segments without phantom english newlines', () => {
  const stylesXml =
    '\uFEFF<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">' +
    '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr>' +
    '</w:style>' +
    '</w:styles>';

  const documentXml =
    '\uFEFF<?xml version="1.0" encoding="UTF-8"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' +
    '<w:p><w:r><w:rPr><w:rFonts w:ascii="Kruti Dev 010"/></w:rPr><w:t>ueLrs</w:t></w:r></w:p>' +
    '<w:p><w:r><w:rPr><w:rFonts w:ascii="Kruti Dev 010"/></w:rPr><w:t>Hkkjr</w:t></w:r></w:p>' +
    '</w:body>' +
    '</w:document>';

  // Also test Windows backslash path normalization inside ZIP entries
  const fakeDocx = zipSync({
    'word\\styles.xml': strToU8(stylesXml),
    'word\\document.xml': strToU8(documentXml),
  });

  const parsed = parseDocxFile(fakeDocx, { parseXml: parseTestXmlDocument });
  assert.equal(parsed.hasKrutiFont, true);
  assert.equal(parsed.unicodeText, 'नमस्ते\nभारत');
  assert.equal(parsed.segments.length, 1);
  assert.equal(parsed.segments[0].kind, 'kruti');
});

test('buildKrutiDevDocx adds <w:noProof/> to Kruti runs and buildUnicodeDocx sets hi-IN bidi language', () => {
  const krutiBytes = buildKrutiDevDocx([
    { kind: 'kruti', text: 'ueLrs ' },
    { kind: 'english', text: 'India' },
  ]);
  const krutiXml = strFromU8(unzipSync(krutiBytes)['word/document.xml']);
  assert.ok(krutiXml.includes('<w:noProof/>'));
  assert.ok(krutiXml.includes('<w:lang w:val="en-US"/>'));

  const unicodeBytes = buildUnicodeDocx('नमस्ते India');
  const unicodeXml = strFromU8(unzipSync(unicodeBytes)['word/document.xml']);
  assert.ok(unicodeXml.includes('<w:lang w:val="en-US" w:bidi="hi-IN"/>'));
});

test('buildExportFilename derives clean filenames from uploaded source names', () => {
  assert.equal(
    buildExportFilename('Office Notice.docx', 'krutidev-010', 'krutidev', 'docx'),
    'Office Notice-krutidev.docx',
  );
  assert.equal(
    buildExportFilename('report:2026*.txt', 'unicode-text', 'unicode', 'txt'),
    'report 2026 -unicode.txt'.replace(' -', '-'),
  );
  assert.equal(
    buildExportFilename(null, 'krutidev-010', 'krutidev', 'docx'),
    'krutidev-010.docx',
  );
});
