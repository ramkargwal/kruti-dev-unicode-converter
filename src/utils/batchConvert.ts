import { strToU8, zipSync } from 'fflate';
import { krutiDevToUnicode, unicodeToKrutiDevDetailed } from './converter';
import {
  buildExportFilename,
  buildKrutiDevDocx,
  buildUnicodeDocx,
  parseDocxFile,
  type XmlDocumentParser,
} from './docx';

export type BatchDirection = 'toKrutiDev' | 'toUnicode';
export type BatchOutputFormat = 'docx' | 'txt' | 'same';

export interface BatchInputFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

export interface BatchConvertedFile {
  readonly sourceName: string;
  readonly outputName: string;
  readonly extension: 'docx' | 'txt';
  readonly data: Uint8Array;
}

export interface BatchConversionOptions {
  readonly direction: BatchDirection;
  readonly outputFormat: BatchOutputFormat;
  readonly parseXml?: XmlDocumentParser;
}

export const MAX_BATCH_FILES = 50;

function isDocxFilename(name: string): boolean {
  return name.toLowerCase().endsWith('.docx');
}

function isLegacyDocFilename(name: string): boolean {
  return name.toLowerCase().endsWith('.doc');
}

function decodeUtf8Text(bytes: Uint8Array): string {
  const text = new TextDecoder('utf-8').decode(bytes);
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function ensureUniqueFilename(name: string, usedLower: Set<string>): string {
  const lower = name.toLowerCase();
  if (!usedLower.has(lower)) {
    usedLower.add(lower);
    return name;
  }

  const dotIdx = name.lastIndexOf('.');
  const stem = dotIdx === -1 ? name : name.slice(0, dotIdx);
  const ext = dotIdx === -1 ? '' : name.slice(dotIdx);

  let counter = 2;
  while (counter < 1000) {
    const candidate = `${stem} (${counter})${ext}`;
    const candidateLower = candidate.toLowerCase();
    if (!usedLower.has(candidateLower)) {
      usedLower.add(candidateLower);
      return candidate;
    }
    counter++;
  }
  return `${stem}-${Date.now()}${ext}`;
}

/**
 * Converts a single `.docx` or `.txt` file in either direction (`toKrutiDev` or `toUnicode`)
 * into the requested output format (`.docx`, `.txt`, or same as source).
 */
export function convertSingleBatchFile(
  input: BatchInputFile,
  options: BatchConversionOptions,
): BatchConvertedFile {
  if (isLegacyDocFilename(input.name)) {
    throw new Error('Legacy .doc format is unsupported — save as .docx first.');
  }

  const inputIsDocx = isDocxFilename(input.name);
  const targetExt: 'docx' | 'txt' =
    options.outputFormat === 'same' ? (inputIsDocx ? 'docx' : 'txt') : options.outputFormat;

  const suffix = options.direction === 'toKrutiDev' ? 'krutidev' : 'unicode';
  const fallback = options.direction === 'toKrutiDev' ? 'krutidev-010' : 'unicode-text';
  const outputName = buildExportFilename(input.name, fallback, suffix, targetExt);

  if (options.direction === 'toKrutiDev') {
    const sourceUnicode = inputIsDocx
      ? parseDocxFile(input.bytes, { parseXml: options.parseXml }).rawText
      : decodeUtf8Text(input.bytes);
    const detailed = unicodeToKrutiDevDetailed(sourceUnicode);
    const data =
      targetExt === 'docx'
        ? buildKrutiDevDocx(detailed.segments)
        : strToU8(detailed.text);

    return {
      sourceName: input.name,
      outputName,
      extension: targetExt,
      data,
    };
  }

  // Direction: Kruti Dev 010 -> Unicode
  let convertedUnicode: string;
  if (inputIsDocx) {
    const parsed = parseDocxFile(input.bytes, { parseXml: options.parseXml });
    convertedUnicode = parsed.hasKrutiFont
      ? parsed.unicodeText
      : krutiDevToUnicode(parsed.rawText);
  } else {
    convertedUnicode = krutiDevToUnicode(decodeUtf8Text(input.bytes));
  }

  const data =
    targetExt === 'docx'
      ? buildUnicodeDocx(convertedUnicode)
      : strToU8(`\uFEFF${convertedUnicode}`);

  return {
    sourceName: input.name,
    outputName,
    extension: targetExt,
    data,
  };
}

/**
 * Bundles multiple converted files into a single ZIP archive with deduplicated filenames.
 */
export function buildBatchZipArchive(files: readonly BatchConvertedFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const uniqueName = ensureUniqueFilename(file.outputName, usedNames);
    entries[uniqueName] = file.data;
  }

  return zipSync(entries, { level: 6 });
}
