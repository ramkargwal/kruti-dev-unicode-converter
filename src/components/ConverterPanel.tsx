import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  FileText,
  FileType2,
  HelpCircle,
  Keyboard,
  Maximize2,
  Minimize2,
  Sparkles,
  Trash2,
  Upload,
  WrapText,
} from 'lucide-react';
import { useExternalInputSync } from '../hooks/useExternalInputSync';
import type { LegacySegment } from '../utils/converter';
import {
  getActiveLatinWordAtCaret,
  getPhoneticCandidates,
  INSCRIPT_REFERENCE_ROWS,
  mapInScriptKey,
  type HindiKeyboardMode,
} from '../utils/hindiKeyboard';
import type { CleanupMode } from '../utils/textCleanup';
import { computeTextStats } from '../utils/textStats';
import type { PanelPalette } from '../utils/themes';

export type PasteButtonState = 'idle' | 'pasted' | 'empty' | 'blocked';

interface ConverterPanelProps {
  containerId: string;
  title: string;
  ariaTarget: string;
  docxSubtitle: string;
  palette: PanelPalette;
  textareaId: string;
  textareaName: string;
  textareaFontClass: string;
  englishFontClass?: string;
  englishTextareaFontClass?: string;
  displaySegments?: readonly LegacySegment[] | null;
  mixedViewRef?: RefObject<HTMLDivElement | null>;
  containerClassName?: string;
  value: string;
  copied: boolean;
  pasteState: PasteButtonState;
  uploadError?: string | null;
  pasteShortcutLabel: string;
  isExpanded: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (nextValue: string) => void;
  onUploadFile: (file: File) => void;
  onDownloadTxt: () => void;
  onDownloadDocx: () => void;
  onCleanup?: (mode: CleanupMode) => void;
  onPaste: () => void;
  onNativePaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
  onCopy: () => void;
  onNativeCopy?: (event: ClipboardEvent<HTMLElement>) => void;
  onClear: () => void;
  onToggleExpand: () => void;
  onScroll: () => void;
  onFocusPane?: () => void;
  keyboardMode?: HindiKeyboardMode;
  onChangeKeyboardMode?: (mode: HindiKeyboardMode) => void;
}

export const ConverterPanel = memo(function ConverterPanel({
  containerId,
  title,
  ariaTarget,
  docxSubtitle,
  palette,
  textareaId,
  textareaName,
  textareaFontClass,
  englishFontClass,
  englishTextareaFontClass,
  displaySegments = null,
  mixedViewRef,
  containerClassName = '',
  value,
  copied,
  pasteState,
  uploadError = null,
  pasteShortcutLabel,
  isExpanded,
  textareaRef,
  onChange,
  onUploadFile,
  onDownloadTxt,
  onDownloadDocx,
  onCleanup,
  onPaste,
  onNativePaste,
  onCopy,
  onNativeCopy,
  onClear,
  onToggleExpand,
  onScroll,
  onFocusPane,
  keyboardMode = 'off',
  onChangeKeyboardMode,
}: ConverterPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadMenuRef = useRef<HTMLDivElement>(null);
  const cleanupMenuRef = useRef<HTMLDivElement>(null);
  const keymapRef = useRef<HTMLDivElement>(null);
  const dragDepthRef = useRef(0);
  const [isTextareaFocused, setIsTextareaFocused] = useState(false);
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  const [isCleanupMenuOpen, setIsCleanupMenuOpen] = useState(false);
  const [isKeymapOpen, setIsKeymapOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [phoneticCaret, setPhoneticCaret] = useState<number | null>(null);
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState(0);
  const [dismissedWordRange, setDismissedWordRange] = useState<string | null>(null);
  const isEmpty = value.length === 0;
  const stats = useMemo(() => computeTextStats(value), [value]);
  const { emitIfChanged, syncFromDom } = useExternalInputSync(
    textareaRef,
    value,
    onChange,
    isTextareaFocused,
  );

  const activeLatinWord = useMemo(() => {
    if (keyboardMode !== 'phonetic' || phoneticCaret === null) {
      return null;
    }
    const found = getActiveLatinWordAtCaret(value, phoneticCaret);
    if (!found) {
      return null;
    }
    if (dismissedWordRange === `${found.start}:${found.word}`) {
      return null;
    }
    return found;
  }, [dismissedWordRange, keyboardMode, phoneticCaret, value]);

  const phoneticCandidates = useMemo(
    () => (activeLatinWord ? getPhoneticCandidates(activeLatinWord.word) : []),
    [activeLatinWord],
  );

  const clampedCandidateIdx =
    phoneticCandidates.length === 0
      ? 0
      : Math.min(selectedCandidateIdx, phoneticCandidates.length - 1);

  let hasEnglishSegments = false;
  let hasKrutiSegments = false;
  if (displaySegments) {
    for (let i = 0; i < displaySegments.length; i++) {
      if (displaySegments[i].kind === 'english') {
        hasEnglishSegments = true;
      } else {
        hasKrutiSegments = true;
      }
      if (hasEnglishSegments && hasKrutiSegments) {
        break;
      }
    }
  }
  const isPureEnglish = hasEnglishSegments && !hasKrutiSegments;
  const showMixedOverlay = hasEnglishSegments && hasKrutiSegments && !isTextareaFocused;
  const activeTextareaFontClass =
    isPureEnglish && englishTextareaFontClass ? englishTextareaFontClass : textareaFontClass;

  useEffect(() => {
    if (showMixedOverlay && mixedViewRef?.current && textareaRef.current) {
      mixedViewRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }, [mixedViewRef, showMixedOverlay, textareaRef]);

  useEffect(() => {
    if (!isDownloadMenuOpen && !isCleanupMenuOpen && !isKeymapOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (isDownloadMenuOpen && downloadMenuRef.current && !downloadMenuRef.current.contains(target)) {
        setIsDownloadMenuOpen(false);
      }
      if (isCleanupMenuOpen && cleanupMenuRef.current && !cleanupMenuRef.current.contains(target)) {
        setIsCleanupMenuOpen(false);
      }
      if (isKeymapOpen && keymapRef.current && !keymapRef.current.contains(target)) {
        setIsKeymapOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsDownloadMenuOpen(false);
        setIsCleanupMenuOpen(false);
        setIsKeymapOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isCleanupMenuOpen, isDownloadMenuOpen, isKeymapOpen]);

  useEffect(() => {
    if (isEmpty) {
      if (isDownloadMenuOpen) setIsDownloadMenuOpen(false);
      if (isCleanupMenuOpen) setIsCleanupMenuOpen(false);
    }
  }, [isCleanupMenuOpen, isDownloadMenuOpen, isEmpty]);

  useEffect(() => {
    if (keyboardMode !== 'inscript' && isKeymapOpen) {
      setIsKeymapOpen(false);
    }
    if (keyboardMode !== 'phonetic') {
      setPhoneticCaret(null);
      setDismissedWordRange(null);
    }
  }, [isKeymapOpen, keyboardMode]);

  const commitPhoneticCandidate = (
    replacement: string,
    trailingChar = '',
  ) => {
    if (!activeLatinWord) {
      return;
    }
    const nextText =
      value.slice(0, activeLatinWord.start) +
      replacement +
      trailingChar +
      value.slice(activeLatinWord.end);
    const nextCaret = activeLatinWord.start + replacement.length + trailingChar.length;
    emitIfChanged(nextText);
    setPhoneticCaret(nextCaret);
    setSelectedCandidateIdx(0);
    setDismissedWordRange(null);
    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCaret, nextCaret);
      }
    });
  };

  const handleTextareaKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (keyboardMode === 'inscript') {
      const mapped = mapInScriptKey(event.key);
      if (mapped !== null) {
        event.preventDefault();
        const textarea = event.currentTarget;
        const start = textarea.selectionStart ?? value.length;
        const end = textarea.selectionEnd ?? value.length;
        const nextText = value.slice(0, start) + mapped + value.slice(end);
        const nextCaret = start + mapped.length;
        emitIfChanged(nextText);
        window.requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.setSelectionRange(nextCaret, nextCaret);
          }
        });
      }
      return;
    }

    if (keyboardMode === 'phonetic' && activeLatinWord && phoneticCandidates.length > 0) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setDismissedWordRange(`${activeLatinWord.start}:${activeLatinWord.word}`);
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'Tab') {
        event.preventDefault();
        setSelectedCandidateIdx((prev) => (prev + 1) % phoneticCandidates.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedCandidateIdx(
          (prev) => (prev - 1 + phoneticCandidates.length) % phoneticCandidates.length,
        );
        return;
      }
      if (event.key >= '1' && event.key <= '4') {
        const idx = Number(event.key) - 1;
        if (idx < phoneticCandidates.length) {
          event.preventDefault();
          commitPhoneticCandidate(phoneticCandidates[idx], ' ');
        }
        return;
      }
      if (
        event.key === ' ' ||
        event.key === 'Enter' ||
        event.key === ',' ||
        event.key === '.' ||
        event.key === '?' ||
        event.key === '!' ||
        event.key === ';'
      ) {
        event.preventDefault();
        const chosen = phoneticCandidates[clampedCandidateIdx] ?? activeLatinWord.word;
        const trailing =
          event.key === 'Enter'
            ? '\n'
            : event.key === '.'
              ? '।'
              : event.key;
        commitPhoneticCandidate(chosen, trailing);
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    onUploadFile(file);
  };

  const hasDraggedFiles = (event: DragEvent<HTMLElement>): boolean =>
    Array.from(event.dataTransfer?.types ?? []).includes('Files');

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!hasDraggedFiles(event)) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  };

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!hasDraggedFiles(event)) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!hasDraggedFiles(event)) {
      return;
    }
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!hasDraggedFiles(event)) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const iconActionClass = `inline-flex items-center justify-center min-h-[34px] min-w-[32px] sm:min-w-[34px] px-1.5 sm:px-2 py-1.5 text-xs font-medium rounded-md border border-transparent ${palette.actionHover} disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`;

  const pasteButtonClass =
    pasteState === 'blocked'
      ? `inline-flex items-center gap-1.5 min-h-[34px] px-2 sm:px-2.5 py-1.5 text-xs font-semibold rounded-md border ${palette.blockedPaste} focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`
      : `inline-flex items-center gap-1.5 min-h-[34px] px-1.5 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-transparent ${palette.actionHover} focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`;

  return (
    <section
      id={containerId}
      aria-label={title}
      className={`flex flex-col min-h-0 min-w-0 bg-white dark:bg-[#0F172A] ${containerClassName}`}
    >
      {/* Pane Header */}
      <div
        className={`flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3 shrink-0 ${palette.headerBar}`}
      >
        <h2
          className={`text-[15px] font-semibold tracking-tight whitespace-nowrap shrink-0 ${palette.titleText}`}
        >
          {title}
        </h2>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={handleFileChange}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label={`Upload ${ariaTarget} (.docx or .txt)`}
            title={uploadError ?? 'Upload .docx or .txt file (or drag & drop)'}
            className={
              uploadError
                ? `inline-flex items-center gap-1 min-h-[34px] px-2 py-1.5 text-xs font-semibold rounded-md border border-[#DC2626]/40 bg-[#FEE2E2] dark:bg-[#450A0A]/60 text-[#B91C1C] dark:text-[#FCA5A5] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`
                : iconActionClass
            }
          >
            <Upload size={14} strokeWidth={2} aria-hidden="true" />
            {uploadError && <span className="hidden sm:inline">{uploadError}</span>}
          </button>

          <div ref={downloadMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsDownloadMenuOpen((prev) => !prev)}
              disabled={isEmpty}
              aria-label={`Download ${ariaTarget} (.docx or .txt)`}
              aria-haspopup="menu"
              aria-expanded={isDownloadMenuOpen}
              title="Download .docx or .txt"
              className={iconActionClass}
            >
              <Download size={14} strokeWidth={2} aria-hidden="true" />
            </button>

            {isDownloadMenuOpen && !isEmpty && (
              <div
                role="menu"
                aria-label={`Download ${title} format`}
                className="absolute right-0 mt-1.5 z-40 w-52 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] shadow-lg p-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsDownloadMenuOpen(false);
                    onDownloadDocx();
                  }}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 text-left rounded-md hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors duration-150 cursor-pointer"
                >
                  <FileType2
                    size={15}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#0F172A] dark:text-white">
                      Word Document (.docx)
                    </span>
                    <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {docxSubtitle}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsDownloadMenuOpen(false);
                    onDownloadTxt();
                  }}
                  className="w-full flex items-start gap-2.5 px-2.5 py-2 text-left rounded-md hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors duration-150 cursor-pointer"
                >
                  <FileText
                    size={15}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0 text-[#475569] dark:text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#0F172A] dark:text-white">
                      Text File (.txt)
                    </span>
                    <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      Plain text
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>

          {onCleanup && (
            <div ref={cleanupMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsCleanupMenuOpen((prev) => !prev)}
                disabled={isEmpty}
                aria-label={`Clean up ${ariaTarget}`}
                aria-haspopup="menu"
                aria-expanded={isCleanupMenuOpen}
                title="Clean up extra spaces or broken lines"
                className={iconActionClass}
              >
                <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
              </button>

              {isCleanupMenuOpen && !isEmpty && (
                <div
                  role="menu"
                  aria-label={`Clean up ${title}`}
                  className="absolute right-0 mt-1.5 z-40 w-56 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] shadow-lg p-1.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsCleanupMenuOpen(false);
                      onCleanup('spaces');
                    }}
                    className="w-full flex items-start gap-2.5 px-2.5 py-2 text-left rounded-md hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors duration-150 cursor-pointer"
                  >
                    <Sparkles
                      size={15}
                      strokeWidth={2}
                      className="mt-0.5 shrink-0 text-[#0F766E] dark:text-[#5EEAD4]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#0F172A] dark:text-white">
                        Clean Extra Spaces
                      </span>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Fix double spaces &amp; blank lines
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsCleanupMenuOpen(false);
                      onCleanup('broken-lines');
                    }}
                    className="w-full flex items-start gap-2.5 px-2.5 py-2 text-left rounded-md hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors duration-150 cursor-pointer"
                  >
                    <WrapText
                      size={15}
                      strokeWidth={2}
                      className="mt-0.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#0F172A] dark:text-white">
                        Fix Broken Lines (PDF)
                      </span>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Join mid-sentence wraps safely
                      </span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onPaste}
            aria-label={`Paste ${ariaTarget}`}
            title={
              pasteState === 'blocked'
                ? `Clipboard access restricted by browser preview — press ${pasteShortcutLabel}`
                : 'Paste'
            }
            className={pasteButtonClass}
          >
            {pasteState === 'pasted' ? (
              <>
                <Check
                  size={14}
                  strokeWidth={2.25}
                  className="text-[#15803D] dark:text-[#4ADE80]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline text-[#15803D] dark:text-[#4ADE80]">Pasted</span>
              </>
            ) : pasteState === 'blocked' ? (
              <>
                <ClipboardPaste size={14} strokeWidth={2} aria-hidden="true" />
                <span>Press {pasteShortcutLabel}</span>
              </>
            ) : pasteState === 'empty' ? (
              <>
                <ClipboardPaste size={14} strokeWidth={2} aria-hidden="true" />
                <span className="text-[#64748B] dark:text-[#94A3B8]">Empty</span>
              </>
            ) : (
              <>
                <ClipboardPaste size={14} strokeWidth={2} aria-hidden="true" />
                <span className="hidden sm:inline">Paste</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onCopy}
            disabled={isEmpty}
            aria-label={`Copy ${ariaTarget}`}
            title="Copy"
            className={`inline-flex items-center gap-1.5 min-h-[34px] px-1.5 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-transparent ${palette.actionHover} disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`}
          >
            {copied ? (
              <>
                <Check
                  size={14}
                  strokeWidth={2.25}
                  className="text-[#15803D] dark:text-[#4ADE80]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline text-[#15803D] dark:text-[#4ADE80]">Copied</span>
              </>
            ) : (
              <>
                <Copy size={14} strokeWidth={2} aria-hidden="true" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            disabled={isEmpty}
            aria-label={`Clear ${ariaTarget}`}
            title="Clear"
            className={`inline-flex items-center gap-1.5 min-h-[34px] px-1.5 sm:px-2.5 py-1.5 text-xs font-medium rounded-md border border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/80 dark:hover:bg-[#450A0A]/50 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.focusOutline} transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0`}
          >
            <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? `Restore split view` : `Expand ${title}`}
            aria-pressed={isExpanded}
            title={isExpanded ? 'Restore split view' : `Expand ${title}`}
            className={iconActionClass}
          >
            {isExpanded ? (
              <Minimize2 size={14} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Maximize2 size={14} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Textarea Surface */}
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex-1 flex flex-col min-h-0 ${palette.textareaSurface}`}
      >
        <textarea
          ref={textareaRef}
          name={textareaName}
          id={textareaId}
          aria-label={title}
          value={value}
          onChange={(event) => {
            emitIfChanged(event.target.value);
            if (keyboardMode === 'phonetic') {
              setPhoneticCaret(event.target.selectionStart ?? event.target.value.length);
              setSelectedCandidateIdx(0);
            }
          }}
          onKeyDown={handleTextareaKeyDown}
          onSelect={(event) => {
            if (keyboardMode === 'phonetic') {
              setPhoneticCaret(event.currentTarget.selectionStart ?? null);
            }
          }}
          onPaste={onNativePaste}
          onCopy={onNativeCopy}
          onScroll={onScroll}
          onFocus={() => {
            setIsTextareaFocused(true);
            onFocusPane?.();
          }}
          onBlur={() => {
            syncFromDom();
            setIsTextareaFocused(false);
          }}
          spellCheck={false}
          className={`${activeTextareaFontClass} text-justify flex-1 block w-full h-full min-h-[320px] sm:min-h-[380px] lg:min-h-0 px-4 sm:px-6 py-4 sm:py-5 bg-transparent text-[#0F172A] dark:text-[#F1F5F9] resize-none border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${palette.textareaRing} overflow-y-auto ${
            showMixedOverlay ? 'opacity-0' : ''
          }`}
        />

        {showMixedOverlay && displaySegments && (
          <div
            ref={mixedViewRef}
            onCopy={onNativeCopy}
            onScroll={() => {
              if (mixedViewRef?.current && textareaRef.current) {
                textareaRef.current.scrollTop = mixedViewRef.current.scrollTop;
              }
              onScroll();
            }}
            onMouseUp={() => {
              const selected = window.getSelection()?.toString();
              if (!selected && textareaRef.current) {
                if (mixedViewRef?.current) {
                  textareaRef.current.scrollTop = mixedViewRef.current.scrollTop;
                }
                textareaRef.current.focus();
              }
            }}
            className={`${textareaFontClass} text-justify absolute inset-0 px-4 sm:px-6 py-4 sm:py-5 text-[#0F172A] dark:text-[#F1F5F9] overflow-y-auto whitespace-pre-wrap break-words cursor-text`}
          >
            {displaySegments.map((segment, index) => (
              <span
                key={index}
                className={segment.kind === 'english' ? englishFontClass : undefined}
              >
                {segment.text}
              </span>
            ))}
          </div>
        )}

        {isDraggingFile && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-lg border-2 border-dashed border-[#1D4ED8]/60 dark:border-[#60A5FA]/70 bg-white/85 dark:bg-[#0F172A]/85 backdrop-blur-[1px]"
          >
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              <Upload size={15} strokeWidth={2} />
              <span>Drop .docx or .txt file into {title}</span>
            </div>
          </div>
        )}
      </div>

      {/* Phonetic Hindi Candidate Strip */}
      {keyboardMode === 'phonetic' && activeLatinWord && phoneticCandidates.length > 0 && (
        <div
          role="listbox"
          aria-label="Hindi phonetic suggestions"
          className={`flex flex-wrap items-center gap-1.5 px-3.5 sm:px-6 py-1.5 shrink-0 border-t border-black/5 dark:border-white/10 ${palette.footerBar}`}
        >
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mr-0.5">
            {activeLatinWord.word} →
          </span>
          {phoneticCandidates.map((candidate, idx) => {
            const isSelected = idx === clampedCandidateIdx;
            return (
              <button
                key={candidate}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(event) => {
                  event.preventDefault();
                  commitPhoneticCandidate(candidate, ' ');
                }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-devanagari transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] font-semibold'
                    : 'bg-white/90 dark:bg-white/10 text-[#0F172A] dark:text-[#F1F5F9] hover:bg-white dark:hover:bg-white/20 border border-black/10 dark:border-white/10'
                }`}
              >
                <span className="text-[10px] opacity-70 font-sans">{idx + 1}.</span>
                <span>{candidate}</span>
              </button>
            );
          })}
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              setDismissedWordRange(`${activeLatinWord.start}:${activeLatinWord.word}`);
            }}
            className="ml-auto text-[11px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            Esc: keep &ldquo;{activeLatinWord.word}&rdquo;
          </button>
        </div>
      )}

      {/* Subtle Word / Character / Line Count Footer + Optional Hindi Keyboard Switcher */}
      <div
        aria-label={`${title} statistics`}
        className={`flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-6 py-1.5 shrink-0 text-[11.5px] font-medium tabular-nums select-none ${palette.footerBar}`}
      >
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5">
          <span>
            Words:{' '}
            <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {stats.words.toLocaleString()}
            </strong>
          </span>
          <span title={`Characters (excluding spaces): ${stats.charsNoSpaces.toLocaleString()}`}>
            Characters:{' '}
            <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {stats.chars.toLocaleString()}
            </strong>
          </span>
          <span>
            Lines:{' '}
            <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {stats.lines.toLocaleString()}
            </strong>
          </span>
        </div>

        {onChangeKeyboardMode && (
          <div ref={keymapRef} className="relative flex items-center gap-1.5">
            <Keyboard size={13} strokeWidth={2} className="opacity-75 shrink-0" aria-hidden="true" />
            <div
              role="group"
              aria-label="Offline Hindi typing keyboard"
              className="inline-flex items-center rounded-md border border-black/10 dark:border-white/15 bg-white/70 dark:bg-black/25 p-0.5"
            >
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'phonetic', label: 'Phonetic' },
                  { id: 'inscript', label: 'InScript' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onChangeKeyboardMode(option.id);
                    textareaRef.current?.focus();
                  }}
                  aria-pressed={keyboardMode === option.id}
                  title={
                    option.id === 'phonetic'
                      ? 'Type Hinglish (e.g. namaste + Space -> नमस्ते)'
                      : option.id === 'inscript'
                        ? 'Standard Hindi InScript keyboard'
                        : 'Use default system keyboard / extensions'
                  }
                  className={`px-1.5 py-0.5 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                    keyboardMode === option.id
                      ? 'bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A]'
                      : 'hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {keyboardMode === 'inscript' && (
              <button
                type="button"
                onClick={() => setIsKeymapOpen((prev) => !prev)}
                aria-label="Show InScript keyboard layout"
                aria-expanded={isKeymapOpen}
                title="InScript keymap guide"
                className="inline-flex items-center justify-center w-6 h-6 rounded hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer"
              >
                <HelpCircle size={13} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            {isKeymapOpen && keyboardMode === 'inscript' && (
              <div
                role="dialog"
                aria-label="InScript Hindi keyboard reference"
                className="absolute right-0 bottom-8 z-40 w-[300px] sm:w-[340px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#111827] shadow-xl p-3 text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold">InScript Hindi Keymap</span>
                  <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                    d = हलंत (्)
                  </span>
                </div>
                <div className="space-y-2">
                  {INSCRIPT_REFERENCE_ROWS.map((row) => (
                    <div key={row.group}>
                      <p className="text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1">
                        {row.group}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {row.items.map((item) => (
                          <span
                            key={item.key}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[11px]"
                          >
                            <kbd className="font-mono text-[10px] text-[#475569] dark:text-[#94A3B8]">
                              {item.key}
                            </kbd>
                            <span className="font-devanagari font-semibold">{item.char}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
});
