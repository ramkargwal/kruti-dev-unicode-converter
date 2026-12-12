import test from 'node:test';
import assert from 'node:assert/strict';
import { strFromU8, strToU8, unzipSync } from 'fflate';
import {
  buildBatchZipArchive,
  convertSingleBatchFile,
} from './batchConvert.ts';
import { unicodeToKrutiDevDetailed } from './converter.ts';
import { buildKrutiDevDocx, buildUnicodeDocx, parseDocxFile } from './docx.ts';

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

test('convertSingleBatchFile converts Unicode .docx and .txt to Kruti Dev .docx and preserves English runs', () => {
  const sourceUnicode = 'नमस्ते भारत (Govt. ITI Hansi)';
  const unicodeDocx = buildUnicodeDocx(sourceUnicode);

  const fromDocx = convertSingleBatchFile(
    { name: 'Notice.docx', bytes: unicodeDocx },
    { direction: 'toKrutiDev', outputFormat: 'docx', parseXml: parseTestXmlDocument },
  );
  assert.equal(fromDocx.outputName, 'Notice-krutidev.docx');
  assert.equal(fromDocx.extension, 'docx');

  const reparsed = parseDocxFile(fromDocx.data, { parseXml: parseTestXmlDocument });
  assert.equal(reparsed.hasKrutiFont, true);
  assert.equal(reparsed.unicodeText, sourceUnicode);

  const fromTxt = convertSingleBatchFile(
    { name: 'Draft.txt', bytes: strToU8(`\uFEFF${sourceUnicode}`) },
    { direction: 'toKrutiDev', outputFormat: 'same' },
  );
  assert.equal(fromTxt.outputName, 'Draft-krutidev.txt');
  assert.equal(fromTxt.extension, 'txt');
  assert.equal(strFromU8(fromTxt.data), unicodeToKrutiDevDetailed(sourceUnicode).text);
});

test('convertSingleBatchFile converts Kruti Dev .docx and .txt to Unicode and rejects legacy .doc', () => {
  const sourceUnicode = 'राजकीय औद्योगिक प्रशिक्षण संस्थान, हांसी (Govt. ITI Hansi)';
  const krutiDocx = buildKrutiDevDocx(unicodeToKrutiDevDetailed(sourceUnicode).segments);

  const toUnicodeDocx = convertSingleBatchFile(
    { name: 'Letter.docx', bytes: krutiDocx },
    { direction: 'toUnicode', outputFormat: 'docx', parseXml: parseTestXmlDocument },
  );
  assert.equal(toUnicodeDocx.outputName, 'Letter-unicode.docx');
  const parsedUnicode = parseDocxFile(toUnicodeDocx.data, { parseXml: parseTestXmlDocument });
  assert.equal(parsedUnicode.rawText, sourceUnicode);

  const toUnicodeTxt = convertSingleBatchFile(
    { name: 'Note.txt', bytes: strToU8('ueLrs Hkkjr') },
    { direction: 'toUnicode', outputFormat: 'txt' },
  );
  assert.equal(toUnicodeTxt.outputName, 'Note-unicode.txt');
  assert.deepEqual(Array.from(toUnicodeTxt.data.slice(0, 3)), [0xef, 0xbb, 0xbf]);
  assert.equal(strFromU8(toUnicodeTxt.data), 'नमस्ते भारत');

  assert.throws(
    () =>
      convertSingleBatchFile(
        { name: 'OldFile.doc', bytes: new Uint8Array([1, 2, 3]) },
        { direction: 'toUnicode', outputFormat: 'docx' },
      ),
    /\.doc/i,
  );
});

test('buildBatchZipArchive bundles multiple files and deduplicates colliding output filenames', () => {
  const f1 = convertSingleBatchFile(
    { name: 'Report.txt', bytes: strToU8('नमस्ते') },
    { direction: 'toKrutiDev', outputFormat: 'txt' },
  );
  const f2 = convertSingleBatchFile(
    { name: 'Report.docx', bytes: buildUnicodeDocx('भारत') },
    { direction: 'toKrutiDev', outputFormat: 'txt', parseXml: parseTestXmlDocument },
  );

  const zipBytes = buildBatchZipArchive([f1, f2]);
  const unzipped = unzipSync(zipBytes);
  const names = Object.keys(unzipped).sort();
  assert.deepEqual(names, ['Report-krutidev (2).txt', 'Report-krutidev.txt']);
  assert.equal(strFromU8(unzipped['Report-krutidev.txt']), 'ueLrs');
  assert.equal(strFromU8(unzipped['Report-krutidev (2).txt']), 'Hkkjr');
});
