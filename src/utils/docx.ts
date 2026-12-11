import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { LegacySegment } from './converter';
import { convertLegacySegmentsToUnicode, isKrutiDevFont } from './wordPaste';

export type XmlDocumentParser = (xml: string) => Document;

export interface ParsedDocxResult {
  readonly rawText: string;
  readonly unicodeText: string;
  readonly segments: readonly LegacySegment[];
  readonly hasKrutiFont: boolean;
}

const MAX_DOCX_BYTES = 25 * 1024 * 1024; // 25 MB compressed limit
const MAX_XML_BYTES = 20 * 1024 * 1024; // 20 MB per XML entry (ZIP-bomb guard)
const MAX_XML_DEPTH = 256;
const MAX_STYLE_CHAIN_DEPTH = 32;

const NODE_ELEMENT = 1;
const CRLF_REGEX = /\r\n?/g;
const LEADING_SLASHES_REGEX = /^\/+/;
const BACKSLASH_REGEX = /\\/g;
// Strip invalid XML 1.0 control characters so MS Word never reports a corrupted document
// eslint-disable-next-line no-control-regex
const INVALID_XML_CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

interface StyleEntry {
  readonly basedOn: string | null;
  readonly font: string | null;
}

interface DocxStyleSheet {
  readonly docDefaultFont: string | null;
  readonly defaultParagraphStyleId: string | null;
  readonly styles: Map<string, StyleEntry>;
}

interface MutableSegment {
  kind: 'kruti' | 'english';
  text: string;
}

function normalizeZipPath(path: string): string {
  return path.replace(BACKSLASH_REGEX, '/').replace(LEADING_SLASHES_REGEX, '').toLowerCase();
}

function stripUtf8Bom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function localTagName(element: Element): string {
  const raw = element.localName || element.tagName || '';
  const colonIdx = raw.indexOf(':');
  return (colonIdx === -1 ? raw : raw.slice(colonIdx + 1)).toLowerCase();
}

function hasXmlParserError(doc: Document | null): boolean {
  const root = doc?.documentElement;
  if (!root) {
    return true;
  }
  if (localTagName(root) === 'parsererror') {
    return true;
  }
  if (typeof doc.getElementsByTagName === 'function') {
    const errors = doc.getElementsByTagName('parsererror');
    if (errors && errors.length > 0) {
      return true;
    }
  }
  return false;
}

function getWordAttr(element: Element, attrLocalName: string): string | null {
  const direct =
    element.getAttribute(`w:${attrLocalName}`) ??
    element.getAttribute(attrLocalName);
  if (direct !== null) {
    return direct;
  }

  // Fallback for XML parsers that normalize or preserve alternate namespace prefixes
  const attrs = element.attributes;
  if (attrs) {
    const targetLower = attrLocalName.toLowerCase();
    for (let i = 0; i < attrs.length; i++) {
      const attr = attrs[i];
      const name = attr.name;
      const idx = name.indexOf(':');
      const local = (idx === -1 ? name : name.slice(idx + 1)).toLowerCase();
      if (local === targetLower) {
        return attr.value;
      }
    }
  }
  return null;
}

function getElementChildren(parent: Element): Element[] {
  const result: Element[] = [];
  const children = parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === NODE_ELEMENT) {
      result.push(child as Element);
    }
  }
  return result;
}

function findDirectChild(parent: Element, localName: string): Element | null {
  const children = parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === NODE_ELEMENT && localTagName(child as Element) === localName) {
      return child as Element;
    }
  }
  return null;
}

/**
 * Extracts the effective ASCII/Latin font family from a `<w:rFonts>` element.
 * Mirrors MS Word's Kruti Dev 010 rendering: prioritizes `w:ascii`, then `w:hAnsi`,
 * then `w:asciiTheme` / `w:hAnsiTheme` (Latin theme font reset). Intentionally ignores
 * `w:cs` (complex script) so Devanagari/bidi fallbacks never misclassify runs.
 */
function extractFontFromRFonts(rFonts: Element | null): string | null {
  if (!rFonts) {
    return null;
  }
  const ascii = getWordAttr(rFonts, 'ascii')?.trim();
  if (ascii) {
    return ascii;
  }
  const hAnsi = getWordAttr(rFonts, 'hAnsi')?.trim();
  if (hAnsi) {
    return hAnsi;
  }
  const asciiTheme = getWordAttr(rFonts, 'asciiTheme')?.trim();
  const hAnsiTheme = getWordAttr(rFonts, 'hAnsiTheme')?.trim();
  if (asciiTheme || hAnsiTheme) {
    return 'theme-latin';
  }
  return null;
}

function extractFontFromRPr(rPr: Element | null): string | null {
  if (!rPr) {
    return null;
  }
  return extractFontFromRFonts(findDirectChild(rPr, 'rfonts'));
}

function defaultParseXmlDocument(xml: string): Document | null {
  if (typeof DOMParser === 'undefined') {
    return null;
  }
  return new DOMParser().parseFromString(xml, 'application/xml');
}

function parseStylesXml(xml: string, parseXml?: XmlDocumentParser): DocxStyleSheet {
  const empty: DocxStyleSheet = {
    docDefaultFont: null,
    defaultParagraphStyleId: null,
    styles: new Map(),
  };

  if (!xml) {
    return empty;
  }

  const doc = parseXml ? parseXml(xml) : defaultParseXmlDocument(xml);
  if (hasXmlParserError(doc)) {
    return empty;
  }
  const root = doc!.documentElement;

  let docDefaultFont: string | null = null;
  let defaultParagraphStyleId: string | null = null;
  const styles = new Map<string, StyleEntry>();

  const children = getElementChildren(root);
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const name = localTagName(child);

    if (name === 'docdefaults') {
      const rPrDefault = findDirectChild(child, 'rprdefault');
      const rPr = rPrDefault ? findDirectChild(rPrDefault, 'rpr') : null;
      docDefaultFont = extractFontFromRPr(rPr);
      continue;
    }

    if (name === 'style') {
      const styleId = getWordAttr(child, 'styleId')?.trim();
      if (!styleId) {
        continue;
      }
      const styleType = getWordAttr(child, 'type')?.trim().toLowerCase();
      const isDefault = getWordAttr(child, 'default')?.trim();
      if (styleType === 'paragraph' && (isDefault === '1' || isDefault === 'true')) {
        defaultParagraphStyleId = styleId;
      }

      const basedOnEl = findDirectChild(child, 'basedon');
      const basedOn = basedOnEl ? (getWordAttr(basedOnEl, 'val')?.trim() ?? null) : null;
      const rPr = findDirectChild(child, 'rpr');
      const font = extractFontFromRPr(rPr);

      styles.set(styleId, { basedOn, font });
    }
  }

  return { docDefaultFont, defaultParagraphStyleId, styles };
}

function resolveStyleFont(styleId: string | null, sheet: DocxStyleSheet): string | null {
  if (!styleId) {
    return null;
  }
  let currentId: string | null = styleId;
  const visited = new Set<string>();
  let depth = 0;

  while (currentId && depth < MAX_STYLE_CHAIN_DEPTH && !visited.has(currentId)) {
    visited.add(currentId);
    const entry = sheet.styles.get(currentId);
    if (!entry) {
      break;
    }
    if (entry.font) {
      return entry.font;
    }
    currentId = entry.basedOn;
    depth++;
  }
  return null;
}

function appendSegment(segments: MutableSegment[], kind: 'kruti' | 'english', text: string): void {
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

function appendStructuralChar(
  segments: MutableSegment[],
  ch: '\n' | '\t',
  fallbackKind: 'kruti' | 'english',
): void {
  const kind = segments.length > 0 ? segments[segments.length - 1].kind : fallbackKind;
  appendSegment(segments, kind, ch);
}

function trimTrailingNewline(segments: MutableSegment[]): void {
  if (segments.length === 0) {
    return;
  }
  const last = segments[segments.length - 1];
  if (last.text.endsWith('\n')) {
    last.text = last.text.slice(0, -1);
    if (last.text.length === 0) {
      segments.pop();
    }
  }
}

function findZipEntry(
  files: Record<string, Uint8Array>,
  targetNormalizedPath: string,
): Uint8Array | null {
  const keys = Object.keys(files);
  for (let i = 0; i < keys.length; i++) {
    if (normalizeZipPath(keys[i]) === targetNormalizedPath) {
      return files[keys[i]];
    }
  }
  return null;
}

/**
 * Parses an MS Word `.docx` file (OpenXML ZIP archive) into Kruti Dev vs. English
 * segments plus full raw text and converted Unicode text.
 */
export function parseDocxFile(
  bytes: Uint8Array,
  options?: { parseXml?: XmlDocumentParser },
): ParsedDocxResult {
  if (!bytes || bytes.byteLength === 0) {
    throw new Error('The selected .docx file is empty.');
  }
  if (bytes.byteLength > MAX_DOCX_BYTES) {
    throw new Error('The selected .docx file exceeds the 25 MB size limit.');
  }

  let oversizedEntry = false;
  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(bytes, {
      filter(file) {
        const normalized = normalizeZipPath(file.name);
        if (normalized !== 'word/document.xml' && normalized !== 'word/styles.xml') {
          return false;
        }
        if (file.originalSize > MAX_XML_BYTES) {
          oversizedEntry = true;
          return false;
        }
        return true;
      },
    });
  } catch {
    throw new Error('Invalid or corrupted .docx file.');
  }

  if (oversizedEntry) {
    throw new Error('The .docx document XML exceeds the maximum allowed size.');
  }

  const documentEntry = findZipEntry(unzipped, 'word/document.xml');
  if (!documentEntry) {
    throw new Error('Missing word/document.xml inside .docx archive.');
  }
  if (documentEntry.byteLength > MAX_XML_BYTES) {
    throw new Error('The .docx document XML exceeds the maximum allowed size.');
  }

  const documentXml = stripUtf8Bom(strFromU8(documentEntry));
  const stylesEntry = findZipEntry(unzipped, 'word/styles.xml');
  const stylesXml =
    stylesEntry && stylesEntry.byteLength <= MAX_XML_BYTES
      ? stripUtf8Bom(strFromU8(stylesEntry))
      : '';
  const styleSheet = parseStylesXml(stylesXml, options?.parseXml);

  const doc = options?.parseXml
    ? options.parseXml(documentXml)
    : defaultParseXmlDocument(documentXml);
  if (hasXmlParserError(doc)) {
    throw new Error('Could not parse Word document XML.');
  }
  const root = doc!.documentElement;

  const body =
    localTagName(root) === 'body' ? root : findDirectChild(root, 'body') ?? root;

  const segments: MutableSegment[] = [];
  let hasKrutiFont = false;
  let lastEmitWasBlockNewline = false;

  const defaultParaFont =
    resolveStyleFont(styleSheet.defaultParagraphStyleId, styleSheet) ??
    styleSheet.docDefaultFont;

  const emitText = (text: string, font: string | null) => {
    if (!text) {
      return;
    }
    const isKruti = isKrutiDevFont(font);
    if (isKruti) {
      hasKrutiFont = true;
    }
    appendSegment(segments, isKruti ? 'kruti' : 'english', text);
    lastEmitWasBlockNewline = false;
  };

  const walkRun = (runEl: Element, paraInheritedFont: string | null, paraMarkFont: string | null) => {
    const rPr = findDirectChild(runEl, 'rpr');
    const directFont = extractFontFromRPr(rPr);
    const rStyleEl = rPr ? findDirectChild(rPr, 'rstyle') : null;
    const rStyleId = rStyleEl ? getWordAttr(rStyleEl, 'val')?.trim() ?? null : null;
    const rStyleFont = resolveStyleFont(rStyleId, styleSheet);

    const effectiveFont = directFont ?? rStyleFont ?? paraInheritedFont ?? paraMarkFont;
    const fallbackKind: 'kruti' | 'english' = isKrutiDevFont(effectiveFont) ? 'kruti' : 'english';

    const children = getElementChildren(runEl);
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const tag = localTagName(child);
      if (tag === 't') {
        const text = child.textContent ?? '';
        if (text) {
          emitText(text, effectiveFont);
        }
      } else if (tag === 'tab') {
        appendStructuralChar(segments, '\t', fallbackKind);
        lastEmitWasBlockNewline = false;
      } else if (tag === 'br' || tag === 'cr') {
        appendStructuralChar(segments, '\n', fallbackKind);
        lastEmitWasBlockNewline = false;
      } else if (tag === 'nobreakhyphen') {
        emitText('-', effectiveFont);
      }
    }
  };

  const walkParagraphContent = (
    container: Element,
    paraInheritedFont: string | null,
    paraMarkFont: string | null,
    depth: number,
  ) => {
    if (depth > MAX_XML_DEPTH) {
      return;
    }
    const children = getElementChildren(container);
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const tag = localTagName(child);
      if (tag === 'r') {
        walkRun(child, paraInheritedFont, paraMarkFont);
      } else if (
        tag === 'hyperlink' ||
        tag === 'ins' ||
        tag === 'smarttag' ||
        tag === 'fldsimple' ||
        tag === 'customxml'
      ) {
        walkParagraphContent(child, paraInheritedFont, paraMarkFont, depth + 1);
      } else if (tag === 'sdt') {
        const sdtContent = findDirectChild(child, 'sdtcontent');
        if (sdtContent) {
          walkParagraphContent(sdtContent, paraInheritedFont, paraMarkFont, depth + 1);
        }
      }
    }
  };

  const walkParagraph = (paraEl: Element, depth: number) => {
    const pPr = findDirectChild(paraEl, 'ppr');
    const pStyleEl = pPr ? findDirectChild(pPr, 'pstyle') : null;
    const pStyleId = pStyleEl ? getWordAttr(pStyleEl, 'val')?.trim() ?? null : null;
    const pStyleFont = resolveStyleFont(pStyleId, styleSheet);
    const paraInheritedFont = pStyleFont ?? defaultParaFont;
    const paraMarkRPr = pPr ? findDirectChild(pPr, 'rpr') : null;
    const paraMarkFont = extractFontFromRPr(paraMarkRPr);

    walkParagraphContent(paraEl, paraInheritedFont, paraMarkFont, depth + 1);

    // Inherit preceding segment kind so pure Kruti Dev paragraphs don't get phantom 'english' newlines
    const fallbackKind: 'kruti' | 'english' = isKrutiDevFont(paraInheritedFont ?? paraMarkFont)
      ? 'kruti'
      : 'english';
    appendStructuralChar(segments, '\n', fallbackKind);
    lastEmitWasBlockNewline = true;
  };

  const walkBlockContainer = (container: Element, depth: number) => {
    if (depth > MAX_XML_DEPTH) {
      return;
    }
    const children = getElementChildren(container);
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      const tag = localTagName(child);

      if (tag === 'p') {
        walkParagraph(child, depth + 1);
      } else if (tag === 'tbl') {
        walkTable(child, depth + 1);
      } else if (tag === 'sdt') {
        const sdtContent = findDirectChild(child, 'sdtcontent');
        if (sdtContent) {
          walkBlockContainer(sdtContent, depth + 1);
        }
      } else if (tag === 'customxml' || tag === 'ins') {
        walkBlockContainer(child, depth + 1);
      }
    }
  };

  const walkTable = (tblEl: Element, depth: number) => {
    if (depth > MAX_XML_DEPTH) {
      return;
    }
    const rows = getElementChildren(tblEl).filter((el) => localTagName(el) === 'tr');
    for (let r = 0; r < rows.length; r++) {
      const cells = getElementChildren(rows[r]).filter((el) => localTagName(el) === 'tc');
      for (let c = 0; c < cells.length; c++) {
        if (c > 0) {
          appendStructuralChar(segments, '\t', 'english');
          lastEmitWasBlockNewline = false;
        }
        const hadBlockBreakBefore = lastEmitWasBlockNewline;
        lastEmitWasBlockNewline = false;
        walkBlockContainer(cells[c], depth + 1);
        if (lastEmitWasBlockNewline) {
          trimTrailingNewline(segments);
        }
        lastEmitWasBlockNewline = hadBlockBreakBefore;
      }
      appendStructuralChar(segments, '\n', 'english');
      lastEmitWasBlockNewline = true;
    }
  };

  walkBlockContainer(body, 0);
  if (lastEmitWasBlockNewline) {
    trimTrailingNewline(segments);
  }

  const rawText = segments.map((s) => s.text).join('');
  const unicodeText = convertLegacySegmentsToUnicode(segments);

  return {
    rawText,
    unicodeText,
    segments,
    hasKrutiFont,
  };
}

function escapeXmlText(text: string): string {
  return text
    .replace(INVALID_XML_CONTROL_CHARS_REGEX, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildRunXml(text: string, rPrXml: string): string {
  if (!text) {
    return '';
  }
  const tabParts = text.split('\t');
  let inner = '';
  for (let i = 0; i < tabParts.length; i++) {
    if (i > 0) {
      inner += '<w:tab/>';
    }
    if (tabParts[i].length > 0) {
      inner += `<w:t xml:space="preserve">${escapeXmlText(tabParts[i])}</w:t>`;
    }
  }
  if (!inner) {
    return '';
  }
  return `<w:r>${rPrXml}${inner}</w:r>`;
}

// `<w:noProof/>` prevents MS Word from underlining Kruti Dev ASCII glyphs with red English spellcheck squiggles
const KRUTI_RUN_RPR =
  '<w:rPr><w:rFonts w:ascii="Kruti Dev 010" w:hAnsi="Kruti Dev 010" w:cs="Kruti Dev 010"/><w:noProof/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>';

const ENGLISH_RUN_RPR =
  '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US"/></w:rPr>';

const UNICODE_RUN_RPR =
  '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Mangal"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:bidi="hi-IN"/></w:rPr>';

const CONTENT_TYPES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
  '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
  '</Types>';

const ROOT_RELS_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
  '</Relationships>';

const DOCUMENT_RELS_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
  '</Relationships>';

const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
  '<w:docDefaults>' +
  '<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Mangal"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:bidi="hi-IN"/></w:rPr></w:rPrDefault>' +
  '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:pPrDefault>' +
  '</w:docDefaults>' +
  '<w:style w:type="paragraph" w:default="1" w:styleId="Normal">' +
  '<w:name w:val="Normal"/>' +
  '<w:pPr><w:jc w:val="both"/></w:pPr>' +
  '</w:style>' +
  '</w:styles>';

const SECT_PR_XML =
  '<w:sectPr>' +
  '<w:pgSz w:w="11906" w:h="16838"/>' +
  '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>' +
  '</w:sectPr>';

function packageDocx(paragraphsXml: string): Uint8Array {
  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    `<w:body>${paragraphsXml}${SECT_PR_XML}</w:body>` +
    '</w:document>';

  return zipSync(
    {
      '[Content_Types].xml': strToU8(CONTENT_TYPES_XML),
      '_rels/.rels': strToU8(ROOT_RELS_XML),
      'word/_rels/document.xml.rels': strToU8(DOCUMENT_RELS_XML),
      'word/styles.xml': strToU8(STYLES_XML),
      'word/document.xml': strToU8(documentXml),
    },
    { level: 6 },
  );
}

/**
 * Generates an MS Word `.docx` file from Kruti Dev 010 + English segments,
 * assigning `Kruti Dev 010` (14pt, no English spellcheck squiggles) to Hindi segments
 * and `Calibri` (11pt) to English segments.
 */
export function buildKrutiDevDocx(segments: readonly LegacySegment[]): Uint8Array {
  const lines: MutableSegment[][] = [[]];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg.text) {
      continue;
    }
    const normalized = seg.text.replace(CRLF_REGEX, '\n');
    const parts = normalized.split('\n');
    for (let p = 0; p < parts.length; p++) {
      if (p > 0) {
        lines.push([]);
      }
      if (parts[p].length > 0) {
        const line = lines[lines.length - 1];
        const prev = line[line.length - 1];
        if (prev && prev.kind === seg.kind) {
          prev.text += parts[p];
        } else {
          line.push({ kind: seg.kind, text: parts[p] });
        }
      }
    }
  }

  let paragraphsXml = '';
  for (let i = 0; i < lines.length; i++) {
    const runs = lines[i];
    let runsXml = '';
    for (let r = 0; r < runs.length; r++) {
      const run = runs[r];
      const rPr = run.kind === 'kruti' ? KRUTI_RUN_RPR : ENGLISH_RUN_RPR;
      runsXml += buildRunXml(run.text, rPr);
    }
    // Set paragraph mark rPr to Kruti Dev so continuing to type in Word stays in Kruti Dev 010
    const paraMarkRPr =
      runs.length > 0 && runs.every((run) => run.kind === 'english')
        ? ENGLISH_RUN_RPR
        : KRUTI_RUN_RPR;
    paragraphsXml += `<w:p><w:pPr><w:jc w:val="both"/>${paraMarkRPr}</w:pPr>${runsXml}</w:p>`;
  }

  return packageDocx(paragraphsXml);
}

/**
 * Generates an MS Word `.docx` file from Unicode Devanagari + English text,
 * using `Mangal` for Devanagari complex script and `Calibri` for Latin characters.
 */
export function buildUnicodeDocx(text: string): Uint8Array {
  const normalized = text.replace(CRLF_REGEX, '\n');
  const lines = normalized.split('\n');

  let paragraphsXml = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const runXml = line.length > 0 ? buildRunXml(line, UNICODE_RUN_RPR) : '';
    paragraphsXml += `<w:p><w:pPr><w:jc w:val="both"/>${UNICODE_RUN_RPR}</w:pPr>${runXml}</w:p>`;
  }

  return packageDocx(paragraphsXml);
}

/**
 * Derives a clean download filename from an optional uploaded source filename.
 * Example: `office-letter.docx` + `krutidev` + `docx` -> `office-letter-krutidev.docx`.
 */
export function buildExportFilename(
  sourceBaseName: string | null,
  fallbackBaseName: string,
  suffix: string,
  extension: 'docx' | 'txt',
): string {
  if (!sourceBaseName) {
    return `${fallbackBaseName}.${extension}`;
  }
  const sanitized = sourceBaseName
    .replace(/\.[^.]+$/, '')
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, ' ')
    .trim()
    .slice(0, 80);
  if (!sanitized) {
    return `${fallbackBaseName}.${extension}`;
  }
  return `${sanitized}-${suffix}.${extension}`;
}
