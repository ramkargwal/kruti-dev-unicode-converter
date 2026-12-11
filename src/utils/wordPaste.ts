import { krutiDevToUnicode, type LegacySegment } from './converter';

export interface WordPasteResult {
  readonly legacyText: string;
  readonly unicodeText: string;
  readonly segments: readonly LegacySegment[];
}

export type HtmlDocumentParser = (html: string) => Document;

const MAX_HTML_LENGTH = 10_000_000;
const MAX_DOM_DEPTH = 256;

const KRUTI_FONT_REGEX = /kruti[\s_-]*dev/i;

const WORD_HTML_MARKER_REGEX =
  /schemas-microsoft-com:office:word|Microsoft\s+Word|ProgId\s*content\s*=\s*["']?Word\.Document|class\s*=\s*["']?Mso[A-Z]|mso-ascii-font-family|mso-hansi-font-family|mso-bidi-font-family/i;

const STYLE_DECL_REGEX = /([a-zA-Z-]+)\s*:\s*([^;]+)/g;
const IMPORTANT_SUFFIX_REGEX = /\s*!important\s*$/i;
const CSS_COMMENT_REGEX = /\/\*[\s\S]*?\*\//g;
const HTML_COMMENT_DELIMITER_REGEX = /<!--|-->/g;
const CSS_SKIP_CHAR_REGEX = /[\s;]/;
const COMPLEX_SELECTOR_REGEX = /[\s>+~[\]:]/;
const TAG_CLASS_SELECTOR_REGEX = /^([a-z][a-z0-9-]*)\.([a-z0-9_-]+)$/;
const CLASS_SELECTOR_REGEX = /^\.([a-z0-9_-]+)$/;
const TAG_SELECTOR_REGEX = /^[a-z][a-z0-9-]*$/;
const WS_OR_NBSP_ONLY_REGEX = /^[\s\u00A0]*$/;
const ASCII_WS_ONLY_REGEX = /^[ \t\r\n]*$/;
const COLLAPSE_ASCII_WS_REGEX = /[ \t\r\n]+/g;
const CRLF_REGEX = /\r\n?/g;

const IGNORED_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'head',
  'title',
  'meta',
  'link',
  'xml',
  'object',
  'iframe',
  'svg',
  'img',
  'audio',
  'video',
  'canvas',
]);

const ALWAYS_LINE_BLOCK_TAGS = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'li',
  'tr',
  'blockquote',
  'pre',
]);

const CONTAINER_CHILD_BLOCK_TAGS = new Set([
  'p',
  'div',
  'table',
  'ul',
  'ol',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'tr',
  'section',
  'article',
]);

const STRUCTURAL_WHITESPACE_PARENT_TAGS = new Set([
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'colgroup',
  'ul',
  'ol',
]);

const NODE_ELEMENT = 1;
const NODE_TEXT = 3;
const NODE_COMMENT = 8;

interface StyleFontRules {
  readonly tagRules: Map<string, string>;
  readonly classRules: Map<string, string>;
  readonly tagClassRules: Map<string, string>;
}

interface MutableSegment {
  kind: 'kruti' | 'english';
  text: string;
}

export function isKrutiDevFont(fontFamily: string | null | undefined): boolean {
  if (!fontFamily) {
    return false;
  }
  return KRUTI_FONT_REGEX.test(fontFamily);
}

function isInheritKeyword(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return (
    normalized === '' ||
    normalized === 'inherit' ||
    normalized === 'initial' ||
    normalized === 'unset' ||
    normalized === 'revert'
  );
}

/**
 * Extracts the effective Latin/ASCII font family from a CSS declaration block
 * (e.g. an element's inline `style` attribute or a `<style>` rule body).
 *
 * Precedence follows MS Word's ASCII font rendering:
 * 1. `font-family`
 * 2. `mso-ascii-font-family`
 * 3. `mso-hansi-font-family`
 * 4. `font` shorthand
 * 5. `mso-ascii-theme-font` / `mso-hansi-theme-font` (Word's Latin theme reset)
 *
 * Intentionally ignores `mso-bidi-font-family` so Word's complex-script fallback
 * never overrides an English span's primary font.
 */
export function extractFontFromStyleDecl(styleText: string): string | null {
  if (!styleText) {
    return null;
  }

  let fontFamily: string | null = null;
  let msoAsciiFont: string | null = null;
  let msoHansiFont: string | null = null;
  let fontShorthand: string | null = null;
  let hasThemeLatinReset = false;

  STYLE_DECL_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = STYLE_DECL_REGEX.exec(styleText)) !== null) {
    const prop = match[1].toLowerCase();
    const rawVal = match[2].replace(IMPORTANT_SUFFIX_REGEX, '').trim();
    if (isInheritKeyword(rawVal)) {
      continue;
    }

    if (prop === 'font-family') {
      fontFamily = rawVal;
    } else if (prop === 'mso-ascii-font-family') {
      msoAsciiFont = rawVal;
    } else if (prop === 'mso-hansi-font-family') {
      msoHansiFont = rawVal;
    } else if (prop === 'font') {
      fontShorthand = rawVal;
    } else if (prop === 'mso-ascii-theme-font' || prop === 'mso-hansi-theme-font') {
      hasThemeLatinReset = true;
    }
  }

  if (msoAsciiFont) {
    return msoAsciiFont;
  }
  if (fontFamily) {
    return fontFamily;
  }
  if (msoHansiFont) {
    return msoHansiFont;
  }
  if (fontShorthand) {
    return fontShorthand;
  }
  if (hasThemeLatinReset) {
    return 'theme-latin';
  }
  return null;
}

/**
 * Safely parses simple tag / class / tag.class font rules from `<style>` blocks
 * without executing CSS or touching the live document. Skips `@font-face`, `@page`, etc.
 */
export function parseStyleSheetFontRules(cssText: string): StyleFontRules {
  const tagRules = new Map<string, string>();
  const classRules = new Map<string, string>();
  const tagClassRules = new Map<string, string>();

  if (!cssText) {
    return { tagRules, classRules, tagClassRules };
  }

  // Strip CSS comments and MS Word's <!-- ... --> wrappers inside <style> blocks
  const cleaned = cssText
    .replace(CSS_COMMENT_REGEX, '')
    .replace(HTML_COMMENT_DELIMITER_REGEX, '');
  let pos = 0;
  const len = cleaned.length;

  while (pos < len) {
    // Skip whitespace and stray semicolons
    while (pos < len && CSS_SKIP_CHAR_REGEX.test(cleaned.charAt(pos))) {
      pos++;
    }
    if (pos >= len) {
      break;
    }

    // Skip @-rules (@font-face, @page, @list, @media, @import, etc.)
    if (cleaned.charAt(pos) === '@') {
      const nextBrace = cleaned.indexOf('{', pos);
      const nextSemi = cleaned.indexOf(';', pos);
      if (nextSemi !== -1 && (nextBrace === -1 || nextSemi < nextBrace)) {
        pos = nextSemi + 1;
        continue;
      }
      if (nextBrace === -1) {
        break;
      }
      let depth = 1;
      pos = nextBrace + 1;
      while (pos < len && depth > 0) {
        const ch = cleaned.charAt(pos);
        if (ch === '{') {
          depth++;
        } else if (ch === '}') {
          depth--;
        }
        pos++;
      }
      continue;
    }

    const openBrace = cleaned.indexOf('{', pos);
    if (openBrace === -1) {
      break;
    }
    const closeBrace = cleaned.indexOf('}', openBrace + 1);
    if (closeBrace === -1) {
      break;
    }

    const rawSelectors = cleaned.slice(pos, openBrace).trim();
    const declarations = cleaned.slice(openBrace + 1, closeBrace);
    pos = closeBrace + 1;

    if (!rawSelectors) {
      continue;
    }

    const font = extractFontFromStyleDecl(declarations);
    if (!font) {
      continue;
    }

    const selectors = rawSelectors.split(',');
    for (let i = 0; i < selectors.length; i++) {
      const sel = selectors[i].trim().toLowerCase();
      if (!sel || COMPLEX_SELECTOR_REGEX.test(sel)) {
        continue;
      }

      const tagClassMatch = TAG_CLASS_SELECTOR_REGEX.exec(sel);
      if (tagClassMatch) {
        tagClassRules.set(`${tagClassMatch[1]}.${tagClassMatch[2]}`, font);
        continue;
      }

      const classMatch = CLASS_SELECTOR_REGEX.exec(sel);
      if (classMatch) {
        classRules.set(classMatch[1], font);
        continue;
      }

      if (TAG_SELECTOR_REGEX.test(sel)) {
        tagRules.set(sel, font);
      }
    }
  }

  return { tagRules, classRules, tagClassRules };
}

function resolveElementFont(
  element: Element,
  inheritedFont: string | null,
  rules: StyleFontRules,
): string | null {
  let font = inheritedFont;
  const tag = element.tagName.toLowerCase();

  const tagFont = rules.tagRules.get(tag);
  if (tagFont) {
    font = tagFont;
  }

  const classAttr = element.getAttribute('class');
  if (classAttr) {
    const classes = classAttr.trim().split(/\s+/);
    for (let i = 0; i < classes.length; i++) {
      const cls = classes[i].toLowerCase();
      if (!cls) {
        continue;
      }
      const clsFont = rules.classRules.get(cls);
      if (clsFont) {
        font = clsFont;
      }
      const tagClsFont = rules.tagClassRules.get(`${tag}.${cls}`);
      if (tagClsFont) {
        font = tagClsFont;
      }
    }
  }

  if (tag === 'font') {
    const face = element.getAttribute('face')?.trim();
    if (face) {
      font = face;
    }
  }

  const inlineStyle = element.getAttribute('style');
  if (inlineStyle) {
    const inlineFont = extractFontFromStyleDecl(inlineStyle);
    if (inlineFont) {
      font = inlineFont;
    }
  }

  return font;
}

function hasStartFragmentComment(root: Node): boolean {
  const stack: Node[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    if (node.nodeType === NODE_COMMENT && (node.nodeValue ?? '').trim() === 'StartFragment') {
      return true;
    }
    const children = node.childNodes;
    for (let i = children.length - 1; i >= 0; i--) {
      stack.push(children[i]);
    }
  }
  return false;
}

function isLineBlockElement(element: Element): boolean {
  const tag = element.tagName.toLowerCase();
  if (ALWAYS_LINE_BLOCK_TAGS.has(tag)) {
    return true;
  }
  if (tag !== 'div') {
    return false;
  }
  // Treat <div> as a line block only if it doesn't wrap child block elements (e.g. WordSection1)
  const children = element.childNodes;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (child.nodeType === NODE_ELEMENT) {
      const childTag = (child as Element).tagName.toLowerCase();
      if (CONTAINER_CHILD_BLOCK_TAGS.has(childTag)) {
        return false;
      }
    }
  }
  return true;
}

function isOfficeEmptyParagraphMarker(element: Element): boolean {
  const tag = element.tagName.toLowerCase();
  if (tag !== 'o:p') {
    return false;
  }
  const text = element.textContent ?? '';
  return WS_OR_NBSP_ONLY_REGEX.test(text);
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

function trimTrailingNewline(segments: MutableSegment[]): void {
  while (segments.length > 0) {
    const last = segments[segments.length - 1];
    if (last.text.endsWith('\n')) {
      last.text = last.text.slice(0, -1);
      if (last.text.length === 0) {
        segments.pop();
      }
      return;
    }
    return;
  }
}

function getLastChar(segments: readonly MutableSegment[]): string {
  for (let i = segments.length - 1; i >= 0; i--) {
    const text = segments[i].text;
    if (text.length > 0) {
      return text.charAt(text.length - 1);
    }
  }
  return '';
}

function defaultParseHtmlDocument(html: string): Document | null {
  if (typeof DOMParser === 'undefined') {
    return null;
  }
  return new DOMParser().parseFromString(html, 'text/html');
}

export function convertLegacySegmentsToUnicode(segments: readonly LegacySegment[]): string {
  let result = '';
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    result += seg.kind === 'kruti' ? krutiDevToUnicode(seg.text) : seg.text;
  }
  return result;
}

export function spliceLegacySegments(
  existingSegments: readonly LegacySegment[],
  selectionStart: number,
  selectionEnd: number,
  insertedSegments: readonly LegacySegment[],
): LegacySegment[] {
  const merged: MutableSegment[] = [];
  let offset = 0;

  // Prefix before selectionStart
  for (let i = 0; i < existingSegments.length; i++) {
    const seg = existingSegments[i];
    const segStart = offset;
    const segEnd = offset + seg.text.length;
    offset = segEnd;

    if (segStart >= selectionStart) {
      break;
    }
    const takeEnd = Math.min(seg.text.length, selectionStart - segStart);
    if (takeEnd > 0) {
      appendSegment(merged, seg.kind, seg.text.slice(0, takeEnd));
    }
  }

  // Inserted segments
  for (let i = 0; i < insertedSegments.length; i++) {
    appendSegment(merged, insertedSegments[i].kind, insertedSegments[i].text);
  }

  // Suffix after selectionEnd
  offset = 0;
  for (let i = 0; i < existingSegments.length; i++) {
    const seg = existingSegments[i];
    const segStart = offset;
    const segEnd = offset + seg.text.length;
    offset = segEnd;

    if (segEnd <= selectionEnd) {
      continue;
    }
    const takeStart = Math.max(0, selectionEnd - segStart);
    if (takeStart < seg.text.length) {
      appendSegment(merged, seg.kind, seg.text.slice(takeStart));
    }
  }

  return merged;
}

export function sliceLegacySegments(
  segments: readonly LegacySegment[],
  start: number,
  end: number,
): LegacySegment[] {
  if (end <= start) {
    return [];
  }
  const sliced: MutableSegment[] = [];
  let offset = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segStart = offset;
    const segEnd = offset + seg.text.length;
    offset = segEnd;

    if (segEnd <= start) {
      continue;
    }
    if (segStart >= end) {
      break;
    }

    const from = Math.max(0, start - segStart);
    const to = Math.min(seg.text.length, end - segStart);
    if (to > from) {
      appendSegment(sliced, seg.kind, seg.text.slice(from, to));
    }
  }

  return sliced;
}

const KRUTI_WORD_SPAN_STYLE =
  "font-family:'Kruti Dev 010';mso-ascii-font-family:'Kruti Dev 010';mso-hansi-font-family:'Kruti Dev 010';font-size:14pt;";

const ENGLISH_WORD_SPAN_STYLE =
  "font-family:'Calibri',sans-serif;mso-ascii-font-family:'Calibri';mso-hansi-font-family:'Calibri';font-size:11pt;";

const WORD_PARAGRAPH_STYLE = 'margin:0;text-align:justify;';

function escapeHtmlText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatRunTextForWordHtml(
  text: string,
  preserveLeadingSpace: boolean,
  preserveTrailingSpace: boolean,
): string {
  let out = '';
  let i = 0;
  const len = text.length;

  while (i < len) {
    const ch = text.charAt(i);
    if (ch === '\t') {
      out += '<span style="mso-tab-count:1;">&#9;</span>';
      i++;
      continue;
    }
    if (ch === ' ') {
      let runEnd = i + 1;
      while (runEnd < len && text.charAt(runEnd) === ' ') {
        runEnd++;
      }
      const runLen = runEnd - i;
      const atStart = i === 0 && preserveLeadingSpace;
      const atEnd = runEnd === len && preserveTrailingSpace;

      if (runLen === 1) {
        out += atStart || atEnd ? '&nbsp;' : ' ';
      } else if (atEnd) {
        out += '&nbsp;'.repeat(runLen);
      } else {
        out += `${'&nbsp;'.repeat(runLen - 1)} `;
      }
      i = runEnd;
      continue;
    }

    // Batch non-space, non-tab characters
    let nextSpecial = i + 1;
    while (
      nextSpecial < len &&
      text.charAt(nextSpecial) !== ' ' &&
      text.charAt(nextSpecial) !== '\t'
    ) {
      nextSpecial++;
    }
    out += escapeHtmlText(text.slice(i, nextSpecial));
    i = nextSpecial;
  }

  return out;
}

/**
 * Builds an MS Word-compatible HTML clipboard fragment where Kruti Dev segments
 * explicitly carry `Kruti Dev 010` font metadata and English segments explicitly
 * carry `Calibri` font metadata, so pasting into MS Word keeps Hindi in Kruti Dev 010
 * and English in English font automatically.
 */
export function buildWordClipboardHtml(
  segments: readonly LegacySegment[],
  options?: { inline?: boolean },
): string {
  const lines: LegacySegment[][] = [[]];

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
        lines[lines.length - 1].push({ kind: seg.kind, text: parts[p] });
      }
    }
  }

  const renderLineRuns = (runs: readonly LegacySegment[]): string => {
    let html = '';
    for (let i = 0; i < runs.length; i++) {
      const run = runs[i];
      const style = run.kind === 'kruti' ? KRUTI_WORD_SPAN_STYLE : ENGLISH_WORD_SPAN_STYLE;
      const content = formatRunTextForWordHtml(
        run.text,
        i === 0,
        i === runs.length - 1,
      );
      html += `<span style="${style}">${content}</span>`;
    }
    return html;
  };

  const inline = Boolean(options?.inline) && lines.length === 1;
  let bodyContent = '';

  if (inline) {
    bodyContent = renderLineRuns(lines[0]);
  } else {
    for (let i = 0; i < lines.length; i++) {
      const runs = lines[i];
      const inner = runs.length > 0 ? renderLineRuns(runs) : '<o:p>&nbsp;</o:p>';
      bodyContent += `<p style="${WORD_PARAGRAPH_STYLE}">${inner}</p>`;
    }
  }

  return (
    '<!DOCTYPE html>' +
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">' +
    '<head><meta charset="utf-8"></head>' +
    `<body><!--StartFragment-->${bodyContent}<!--EndFragment--></body>` +
    '</html>'
  );
}

/**
 * Parses clipboard `text/html` copied from MS Word (or other rich-text editors
 * carrying explicit Kruti Dev font metadata) into Kruti Dev vs. English segments,
 * converting only the Kruti Dev segments to Unicode while preserving English runs verbatim.
 *
 * Returns `null` for plain/non-Word HTML without Kruti Dev font metadata so
 * normal plain-text Kruti Dev pasting continues untouched.
 */
export function parseWordClipboardHtml(
  html: string,
  parseHtmlDocument?: HtmlDocumentParser,
): WordPasteResult | null {
  if (!html || html.length > MAX_HTML_LENGTH) {
    return null;
  }

  const isWordHtml = WORD_HTML_MARKER_REGEX.test(html);
  const mentionsKrutiFont = KRUTI_FONT_REGEX.test(html);
  if (!isWordHtml && !mentionsKrutiFont) {
    return null;
  }

  const doc = parseHtmlDocument ? parseHtmlDocument(html) : defaultParseHtmlDocument(html);
  if (!doc || !doc.body) {
    return null;
  }

  let combinedCss = '';
  const styleElements = doc.getElementsByTagName('style');
  for (let i = 0; i < styleElements.length; i++) {
    combinedCss += `${styleElements[i].textContent ?? ''}\n`;
  }
  const styleRules = parseStyleSheetFontRules(combinedCss);

  const usesFragmentMarkers = hasStartFragmentComment(doc.body);
  let inFragment = !usesFragmentMarkers;
  const segments: MutableSegment[] = [];
  let hasResolvedFont = false;
  let hasKrutiSegment = false;
  let lastEmitWasLineBlockBreak = false;

  const emitText = (rawText: string, font: string | null, inPre: boolean) => {
    if (!inFragment || !rawText) {
      return;
    }

    let text: string;
    if (inPre) {
      text = rawText.replace(CRLF_REGEX, '\n').replaceAll('\u00A0', ' ');
    } else {
      const hasNbsp = rawText.includes('\u00A0');
      const collapsed = rawText.replace(COLLAPSE_ASCII_WS_REGEX, ' ');
      const lastChar = getLastChar(segments);
      const atLineStart = lastChar === '' || lastChar === '\n' || lastChar === '\t';

      if (!hasNbsp && collapsed === ' ' && (atLineStart || lastChar === ' ')) {
        return;
      }

      text = collapsed;
      if (!hasNbsp && (atLineStart || lastChar === ' ') && text.startsWith(' ')) {
        text = text.slice(1);
      }
      text = text.replaceAll('\u00A0', ' ');
    }

    if (!text) {
      return;
    }

    if (font !== null) {
      hasResolvedFont = true;
    }
    const kind: 'kruti' | 'english' = isKrutiDevFont(font) ? 'kruti' : 'english';
    if (kind === 'kruti') {
      hasKrutiSegment = true;
    }
    appendSegment(segments, kind, text);
    lastEmitWasLineBlockBreak = false;
  };

  const emitStructural = (ch: '\n' | '\t', font: string | null, fromLineBlock = false) => {
    if (!inFragment) {
      return;
    }
    const kind: 'kruti' | 'english' = isKrutiDevFont(font) ? 'kruti' : 'english';
    appendSegment(segments, kind, ch);
    lastEmitWasLineBlockBreak = fromLineBlock;
  };

  const walk = (
    node: Node,
    inheritedFont: string | null,
    inPre: boolean,
    isFirstCellInRow: boolean,
    depth: number,
  ) => {
    if (depth > MAX_DOM_DEPTH) {
      return;
    }

    if (node.nodeType === NODE_COMMENT) {
      const marker = (node.nodeValue ?? '').trim();
      if (marker === 'StartFragment') {
        inFragment = true;
      } else if (marker === 'EndFragment') {
        inFragment = false;
      }
      return;
    }

    if (node.nodeType === NODE_TEXT) {
      emitText(node.nodeValue ?? '', inheritedFont, inPre);
      return;
    }

    if (node.nodeType !== NODE_ELEMENT) {
      return;
    }

    const element = node as Element;
    const tag = element.tagName.toLowerCase();

    if (IGNORED_TAGS.has(tag) || isOfficeEmptyParagraphMarker(element)) {
      return;
    }

    const effectiveFont = resolveElementFont(element, inheritedFont, styleRules);

    if (tag === 'br') {
      emitStructural('\n', effectiveFont, false);
      return;
    }

    if ((tag === 'td' || tag === 'th') && !isFirstCellInRow) {
      emitStructural('\t', effectiveFont, false);
    }

    const nextInPre = inPre || tag === 'pre';
    const isLineBlock = isLineBlockElement(element);
    const children = element.childNodes;
    let seenCellInRow = false;

    const skipWhitespaceTextChildren = STRUCTURAL_WHITESPACE_PARENT_TAGS.has(tag);

    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (
        skipWhitespaceTextChildren &&
        child.nodeType === NODE_TEXT &&
        ASCII_WS_ONLY_REGEX.test(child.nodeValue ?? '')
      ) {
        continue;
      }
      let childIsFirstCell = true;
      if (tag === 'tr' && child.nodeType === NODE_ELEMENT) {
        const childTag = (child as Element).tagName.toLowerCase();
        if (childTag === 'td' || childTag === 'th') {
          childIsFirstCell = !seenCellInRow;
          seenCellInRow = true;
        }
      }
      walk(child, effectiveFont, nextInPre, childIsFirstCell, depth + 1);
    }

    if ((tag === 'td' || tag === 'th' || tag === 'li') && lastEmitWasLineBlockBreak) {
      trimTrailingNewline(segments);
      lastEmitWasLineBlockBreak = false;
    }

    if (isLineBlock && inFragment) {
      emitStructural('\n', effectiveFont, true);
    }
  };

  const bodyFont = resolveElementFont(doc.body, null, styleRules);
  const bodyChildren = doc.body.childNodes;
  for (let i = 0; i < bodyChildren.length; i++) {
    walk(bodyChildren[i], bodyFont, false, true, 0);
  }

  if (lastEmitWasLineBlockBreak) {
    trimTrailingNewline(segments);
  }

  if (segments.length === 0) {
    return null;
  }

  // Safety guard: require resolved font metadata, and for non-Word HTML require at least one Kruti Dev run
  if (!hasResolvedFont) {
    return null;
  }
  if (!isWordHtml && !hasKrutiSegment) {
    return null;
  }

  const legacyText = segments.map((s) => s.text).join('');
  if (legacyText.length === 0) {
    return null;
  }

  const unicodeText = convertLegacySegmentsToUnicode(segments);

  return {
    legacyText,
    unicodeText,
    segments,
  };
}
