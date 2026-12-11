import type { LegacySegment } from './converter';
import { spliceLegacySegments } from './wordPaste';

export interface FindReplaceOptions {
  readonly caseSensitive: boolean;
  readonly wholeWord: boolean;
}

export interface TextMatch {
  readonly start: number;
  readonly end: number;
}

// Unicode-aware word character check (handles Devanagari letters + matras/marks + Latin + digits)
const UNICODE_WORD_CHAR_REGEX = /[\p{L}\p{N}\p{M}_]/u;

function isWordBoundary(text: string, start: number, end: number): boolean {
  if (start > 0) {
    const prevChar = text.charAt(start - 1);
    if (UNICODE_WORD_CHAR_REGEX.test(prevChar)) {
      return false;
    }
  }
  if (end < text.length) {
    const nextChar = text.charAt(end);
    if (UNICODE_WORD_CHAR_REGEX.test(nextChar)) {
      return false;
    }
  }
  return true;
}

/**
 * Finds all non-overlapping literal occurrences of `query` in `text`.
 * Supports case-sensitive matching and Unicode/Devanagari-aware whole-word matching.
 */
export function findAllMatches(
  text: string,
  query: string,
  options: FindReplaceOptions,
): TextMatch[] {
  if (!text || !query) {
    return [];
  }

  const haystack = options.caseSensitive ? text : text.toLowerCase();
  const needle = options.caseSensitive ? query : query.toLowerCase();
  const needleLen = needle.length;
  if (needleLen === 0) {
    return [];
  }

  const matches: TextMatch[] = [];
  let fromIndex = 0;

  while (fromIndex <= haystack.length - needleLen) {
    const foundAt = haystack.indexOf(needle, fromIndex);
    if (foundAt === -1) {
      break;
    }
    const endAt = foundAt + needleLen;
    if (!options.wholeWord || isWordBoundary(text, foundAt, endAt)) {
      matches.push({ start: foundAt, end: endAt });
      fromIndex = endAt;
    } else {
      fromIndex = foundAt + 1;
    }
  }

  return matches;
}

/**
 * Replaces a single match range in `text` with a literal `replacement` string.
 */
export function replaceMatchAt(
  text: string,
  match: TextMatch,
  replacement: string,
): { nextText: string; nextCaret: number } {
  const nextText = text.slice(0, match.start) + replacement + text.slice(match.end);
  return {
    nextText,
    nextCaret: match.start + replacement.length,
  };
}

/**
 * Replaces all provided matches in a single forward pass using literal replacement
 * (avoids String.prototype.replace `$&` / `$1` special replacement patterns).
 */
export function replaceAllMatches(
  text: string,
  matches: readonly TextMatch[],
  replacement: string,
): { nextText: string; count: number } {
  if (matches.length === 0) {
    return { nextText: text, count: 0 };
  }

  let out = '';
  let cursor = 0;
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    out += text.slice(cursor, match.start);
    out += replacement;
    cursor = match.end;
  }
  out += text.slice(cursor);

  return {
    nextText: out,
    count: matches.length,
  };
}

function getSegmentKindAtOffset(
  segments: readonly LegacySegment[],
  offset: number,
): 'kruti' | 'english' {
  let cursor = 0;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const segEnd = cursor + seg.text.length;
    if (offset < segEnd) {
      return seg.kind;
    }
    cursor = segEnd;
  }
  return segments.length > 0 ? segments[segments.length - 1].kind : 'kruti';
}

/**
 * Replaces a single match inside `LegacySegment[]`, preserving the segment kind
 * (`kruti` or `english`) at the match position.
 */
export function replaceLegacySegmentsAt(
  segments: readonly LegacySegment[],
  match: TextMatch,
  replacement: string,
): LegacySegment[] {
  const kind = getSegmentKindAtOffset(segments, match.start);
  const inserted: LegacySegment[] = replacement ? [{ kind, text: replacement }] : [];
  return spliceLegacySegments(segments, match.start, match.end, inserted);
}

/**
 * Replaces all provided matches inside `LegacySegment[]`, preserving each match's
 * segment kind (`kruti` or `english`).
 */
export function replaceAllLegacySegments(
  segments: readonly LegacySegment[],
  matches: readonly TextMatch[],
  replacement: string,
): LegacySegment[] {
  if (matches.length === 0) {
    return [...segments];
  }
  let current: LegacySegment[] = [...segments];
  for (let i = matches.length - 1; i >= 0; i--) {
    current = replaceLegacySegmentsAt(current, matches[i], replacement);
  }
  return current;
}
