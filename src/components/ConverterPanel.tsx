import {
  memo,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type RefObject,
} from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LegacySegment } from '../utils/converter';
import type { PanelPalette } from '../utils/themes';

export type PasteButtonState = 'idle' | 'pasted' | 'empty' | 'blocked';

interface ConverterPanelProps {
  containerId: string;
  title: string;
  ariaTarget: string;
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
  pasteShortcutLabel: string;
  isExpanded: boolean;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (nextValue: string) => void;
  onUploadText: (text: string) => void;
  onDownload: () => void;
  onPaste: () => void;
  onNativePaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
  onCopy: () => void;
  onNativeCopy?: (event: ClipboardEvent<HTMLElement>) => void;
  onClear: () => void;
  onToggleExpand: () => void;
  onScroll: () => void;
}

export const ConverterPanel = memo(function ConverterPanel({
  containerId,
  title,
  ariaTarget,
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
  pasteShortcutLabel,
  isExpanded,
  textareaRef,
  onChange,
  onUploadText,
  onDownload,
  onPaste,
  onNativePaste,
  onCopy,
  onNativeCopy,
  onClear,
  onToggleExpand,
  onScroll,
}: ConverterPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isTextareaFocused, setIsTextareaFocused] = useState(false);
  const isEmpty = value.length === 0;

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

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const content = await file.text();
      onUploadText(content.replace(/^\uFEFF/, ''));
    } catch {
      // Ignore unreadable files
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
            accept=".txt,text/plain"
            onChange={(event) => void handleFileChange(event)}
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label={`Upload ${ariaTarget} file`}
            title="Upload .txt file"
            className={iconActionClass}
          >
            <Upload size={14} strokeWidth={2} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={isEmpty}
            aria-label={`Download ${ariaTarget} file`}
            title="Download .txt file"
            className={iconActionClass}
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
          </button>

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
      <div className={`relative flex-1 flex flex-col min-h-0 ${palette.textareaSurface}`}>
        <textarea
          ref={textareaRef}
          name={textareaName}
          id={textareaId}
          aria-label={title}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onPaste={onNativePaste}
          onCopy={onNativeCopy}
          onScroll={onScroll}
          onFocus={() => setIsTextareaFocused(true)}
          onBlur={() => setIsTextareaFocused(false)}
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
      </div>
    </section>
  );
});
