import type { LegacySegment } from './converter';

export type CleanupMode = 'spaces' | 'broken-lines';

const CRLF_REGEX = /\r\n?/g;
// Strip invisible junk (NBSP normalized to space; BOM, zero-width space, soft hyphen removed)
// Intentionally preserves ZWJ (\u200D) and ZWNJ (\u200C) required by Devanagari conjuncts.
const INVISIBLE_JUNK_REGEX = /[\u200B\uFEFF\u00AD]/g;
const NBSP_REGEX = /\u00A0/g;
const MULTI_SPACE_REGEX = /[ \t]{2,}/g;
const SPACE_BEFORE_PUNCT_REGEX = / +([,.;:?!।॥)\]}])/g;
const SPACE_AFTER_OPEN_REGEX = /([(\[{]) +/g;
const EXCESS_BLANK_LINES_REGEX = /\n{3,}/g;

// Detects list/heading lines that should NOT be merged onto the previous line when fixing broken PDF line wraps
const LIST_OR_HEADING_START_REGEX =
  /^(?:[-•●▪▫*]|(?:\(?[0-9०-९]{1,3}|[a-zA-Z]|[क-ह])[.)]\s|अध्याय|विषय|प्रति|सेवा में|महोदय|भवदीय|दिनांक|क्रमांक)/;
const SENTENCE_END_REGEX = /[।॥.?!:]$/;

function joinBrokenParagraphLines(text: string): string {
  const paragraphs = text.split(/\n{2,}/);
  const cleanedParagraphs: string[] = [];

  for (let p = 0; p < paragraphs.length; p++) {
    const rawLines = paragraphs[p]
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (rawLines.length === 0) {
      continue;
    }

    const mergedLines: string[] = [rawLines[0]];
    for (let i = 1; i < rawLines.length; i++) {
      const prevLine = mergedLines[mergedLines.length - 1];
      const nextLine = rawLines[i];

      if (LIST_OR_HEADING_START_REGEX.test(nextLine) || SENTENCE_END_REGEX.test(prevLine)) {
        mergedLines.push(nextLine);
      } else {
        mergedLines[mergedLines.length - 1] = `${prevLine} ${nextLine}`;
      }
    }

    cleanedParagraphs.push(mergedLines.join('\n'));
  }

  return cleanedParagraphs.join('\n\n');
}

/**
 * Cleans Unicode Hindi / mixed English text:
 * - `'spaces'`: normalizes line endings, removes invisible junk, collapses repeated spaces,
 *   trims lines, fixes stray spaces around punctuation, and collapses excessive blank lines.
 * - `'broken-lines'`: additionally merges broken mid-sentence line wraps (common from PDFs/WhatsApp)
 *   while preserving paragraph breaks and list/heading lines.
 */
export function cleanupUnicodeText(input: string, mode: CleanupMode): string {
  if (!input) {
    return '';
  }

  let text = input
    .replace(CRLF_REGEX, '\n')
    .replace(INVISIBLE_JUNK_REGEX, '')
    .replace(NBSP_REGEX, ' ');

  const lines = text.split('\n').map((line) =>
    line
      .replace(MULTI_SPACE_REGEX, ' ')
      .replace(SPACE_BEFORE_PUNCT_REGEX, '$1')
      .replace(SPACE_AFTER_OPEN_REGEX, '$1')
      .trim(),
  );

  text = lines.join('\n').replace(EXCESS_BLANK_LINES_REGEX, '\n\n').trim();

  if (mode === 'broken-lines') {
    text = joinBrokenParagraphLines(text)
      .replace(MULTI_SPACE_REGEX, ' ')
      .replace(SPACE_BEFORE_PUNCT_REGEX, '$1')
      .replace(SPACE_AFTER_OPEN_REGEX, '$1');
  }

  return text;
}

/**
 * Safely cleans Kruti Dev 010 text using whitespace-only rules so ASCII characters that
 * represent Devanagari glyphs in Kruti Dev (such as `,`, `.`, `(`, `)`) are never altered.
 */
export function cleanupKrutiText(input: string, mode: CleanupMode): string {
  if (!input) {
    return '';
  }

  let text = input
    .replace(CRLF_REGEX, '\n')
    .replace(INVISIBLE_JUNK_REGEX, '')
    .replace(NBSP_REGEX, ' ');

  const lines = text.split('\n').map((line) => line.replace(MULTI_SPACE_REGEX, ' ').trim());
  text = lines.join('\n').replace(EXCESS_BLANK_LINES_REGEX, '\n\n').trim();

  if (mode === 'broken-lines') {
    const paragraphs = text.split(/\n{2,}/);
    const merged: string[] = [];
    for (let p = 0; p < paragraphs.length; p++) {
      const pLines = paragraphs[p]
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      if (pLines.length > 0) {
        merged.push(pLines.join(' ').replace(MULTI_SPACE_REGEX, ' '));
      }
    }
    text = merged.join('\n\n');
  }

  return text;
}

/**
 * Cleans mixed `LegacySegment[]` (Kruti Dev + English) while preserving segment kinds.
 */
export function cleanupLegacySegments(
  segments: readonly LegacySegment[],
  mode: CleanupMode,
): LegacySegment[] {
  const cleaned: LegacySegment[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    let text = seg.text
      .replace(CRLF_REGEX, '\n')
      .replace(INVISIBLE_JUNK_REGEX, '')
      .replace(NBSP_REGEX, ' ')
      .replace(MULTI_SPACE_REGEX, ' ');

    if (mode === 'broken-lines') {
      text = text.replace(/\n{3,}/g, '\n\n').replace(/(?<!\n)\n(?!\n)/g, ' ');
    } else {
      text = text.replace(EXCESS_BLANK_LINES_REGEX, '\n\n');
    }

    if (!text) {
      continue;
    }
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.kind === seg.kind) {
      cleaned[cleaned.length - 1] = {
        kind: prev.kind,
        text: `${prev.text}${text}`.replace(MULTI_SPACE_REGEX, ' '),
      };
    } else {
      cleaned.push({ kind: seg.kind, text });
    }
  }

  // Trim leading whitespace on first segment and trailing whitespace on last segment
  if (cleaned.length > 0) {
    cleaned[0] = { ...cleaned[0], text: cleaned[0].text.replace(/^[ \t\n]+/, '') };
    const lastIdx = cleaned.length - 1;
    cleaned[lastIdx] = {
      ...cleaned[lastIdx],
      text: cleaned[lastIdx].text.replace(/[ \t\n]+$/, ''),
    };
  }

  return cleaned.filter((seg) => seg.text.length > 0);
}
