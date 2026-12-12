import { memo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import {
  CaseSensitive,
  ChevronDown,
  ChevronUp,
  Replace,
  ReplaceAll,
  Search,
  WholeWord,
  X,
} from 'lucide-react';
import { useExternalInputSync } from '../hooks/useExternalInputSync';
import type { ColorThemeConfig } from '../utils/themes';

export type FindReplaceTarget = 'unicode' | 'legacy';

interface FindReplaceBarProps {
  open: boolean;
  target: FindReplaceTarget;
  findQuery: string;
  replaceQuery: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  matchCount: number;
  activeMatchIndex: number;
  statusMessage: string | null;
  theme: ColorThemeConfig;
  findInputRef: RefObject<HTMLInputElement | null>;
  onChangeTarget: (target: FindReplaceTarget) => void;
  onChangeFind: (value: string) => void;
  onChangeReplace: (value: string) => void;
  onToggleCaseSensitive: () => void;
  onToggleWholeWord: () => void;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onReplaceCurrent: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

export const FindReplaceBar = memo(function FindReplaceBar({
  open,
  target,
  findQuery,
  replaceQuery,
  caseSensitive,
  wholeWord,
  matchCount,
  activeMatchIndex,
  statusMessage,
  theme,
  findInputRef,
  onChangeTarget,
  onChangeFind,
  onChangeReplace,
  onToggleCaseSensitive,
  onToggleWholeWord,
  onPrevMatch,
  onNextMatch,
  onReplaceCurrent,
  onReplaceAll,
  onClose,
}: FindReplaceBarProps) {
  const [useKrutiFontPreview, setUseKrutiFontPreview] = useState(false);
  const [isFindFocused, setIsFindFocused] = useState(false);
  const [isReplaceFocused, setIsReplaceFocused] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const findSync = useExternalInputSync(
    findInputRef,
    findQuery,
    onChangeFind,
    open && isFindFocused,
    open,
  );
  const replaceSync = useExternalInputSync(
    replaceInputRef,
    replaceQuery,
    onChangeReplace,
    open && isReplaceFocused,
    open,
  );

  if (!open) {
    return null;
  }

  const hasQuery = findQuery.length > 0;
  const hasMatches = matchCount > 0;
  const counterLabel = hasQuery
    ? hasMatches
      ? `${activeMatchIndex + 1} / ${matchCount}`
      : '0 / 0'
    : '';

  const showKrutiFont = target === 'legacy' && useKrutiFontPreview;
  const inputFontClass = showKrutiFont
    ? 'font-krutidev text-[17px]'
    : target === 'unicode'
      ? 'font-devanagari text-xs sm:text-[13px]'
      : 'font-sans text-xs sm:text-[13px]';

  const handleFindKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.shiftKey) {
        onPrevMatch();
      } else {
        onNextMatch();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  const handleReplaceKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        onReplaceAll();
      } else {
        onReplaceCurrent();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  const smallBtnClass = theme.headerButton;
  const smallBtnActiveClass = theme.headerButtonActive;

  return (
    <div
      role="region"
      aria-label="Find and Replace"
      className={`w-full shrink-0 ${theme.headerBar} px-3 sm:px-6 py-2`}
    >
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Target Pane Toggle */}
        <div
          role="group"
          aria-label="Search target"
          className="inline-flex items-center rounded-md border border-[#CBD5E1]/80 dark:border-white/15 bg-white/70 dark:bg-white/5 p-0.5 shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeTarget('unicode')}
            aria-pressed={target === 'unicode'}
            className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              target === 'unicode'
                ? 'bg-white dark:bg-white/20 text-[#0F172A] dark:text-white shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Unicode
          </button>
          <button
            type="button"
            onClick={() => onChangeTarget('legacy')}
            aria-pressed={target === 'legacy'}
            className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              target === 'legacy'
                ? 'bg-white dark:bg-white/20 text-[#0F172A] dark:text-white shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            Kruti Dev
          </button>
        </div>

        {/* Find Input */}
        <div className="relative flex items-center flex-1 min-w-[165px] max-w-[300px]">
          <Search
            size={14}
            strokeWidth={2}
            className="pointer-events-none absolute left-2.5 text-[#64748B] dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            ref={findInputRef}
            type="text"
            value={findQuery}
            onChange={(event) => findSync.emitIfChanged(event.target.value)}
            onFocus={() => setIsFindFocused(true)}
            onBlur={() => {
              findSync.syncFromDom();
              setIsFindFocused(false);
            }}
            onKeyDown={handleFindKeyDown}
            placeholder={target === 'unicode' ? 'Find in Unicode...' : 'Find in Kruti Dev...'}
            aria-label="Find text"
            spellCheck={false}
            className={`w-full h-[34px] pl-8 pr-14 rounded-md border border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#0F172A]/90 text-[#0F172A] dark:text-[#F1F5F9] placeholder:font-sans placeholder:text-xs placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${theme.panel.textareaRing} ${inputFontClass}`}
          />
          {counterLabel && (
            <span
              aria-live="polite"
              className={`pointer-events-none absolute right-2 text-[11px] font-medium tabular-nums ${
                hasMatches
                  ? 'text-[#475569] dark:text-[#CBD5E1]'
                  : 'text-[#B91C1C] dark:text-[#F87171]'
              }`}
            >
              {counterLabel}
            </span>
          )}
        </div>

        {/* Prev / Next Match */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onPrevMatch}
            disabled={!hasMatches}
            aria-label="Previous match"
            title="Previous match (Shift+Enter)"
            className={smallBtnClass}
          >
            <ChevronUp size={15} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onNextMatch}
            disabled={!hasMatches}
            aria-label="Next match"
            title="Next match (Enter)"
            className={smallBtnClass}
          >
            <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Replace Input */}
        <div className="relative flex items-center flex-1 min-w-[155px] max-w-[260px]">
          <input
            ref={replaceInputRef}
            type="text"
            value={replaceQuery}
            onChange={(event) => replaceSync.emitIfChanged(event.target.value)}
            onFocus={() => setIsReplaceFocused(true)}
            onBlur={() => {
              replaceSync.syncFromDom();
              setIsReplaceFocused(false);
            }}
            onKeyDown={handleReplaceKeyDown}
            placeholder="Replace with..."
            aria-label="Replace with text"
            spellCheck={false}
            className={`w-full h-[34px] px-2.5 rounded-md border border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#0F172A]/90 text-[#0F172A] dark:text-[#F1F5F9] placeholder:font-sans placeholder:text-xs placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 ${theme.panel.textareaRing} ${inputFontClass}`}
          />
        </div>

        {/* Replace Actions */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onReplaceCurrent}
            disabled={!hasMatches}
            aria-label="Replace current match"
            title="Replace current match"
            className={`${smallBtnClass} gap-1 px-2.5`}
          >
            <Replace size={14} strokeWidth={2} aria-hidden="true" />
            <span className="hidden md:inline">Replace</span>
          </button>
          <button
            type="button"
            onClick={onReplaceAll}
            disabled={!hasMatches}
            aria-label="Replace all matches"
            title="Replace all matches"
            className={`${smallBtnClass} gap-1 px-2.5`}
          >
            <ReplaceAll size={14} strokeWidth={2} aria-hidden="true" />
            <span className="hidden md:inline">Replace All</span>
          </button>
        </div>

        {/* Match Options */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleCaseSensitive}
            aria-label="Match case"
            aria-pressed={caseSensitive}
            title="Match case"
            className={caseSensitive ? smallBtnActiveClass : smallBtnClass}
          >
            <CaseSensitive size={15} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleWholeWord}
            aria-label="Match whole word"
            aria-pressed={wholeWord}
            title="Match whole word"
            className={wholeWord ? smallBtnActiveClass : smallBtnClass}
          >
            <WholeWord size={15} strokeWidth={2} aria-hidden="true" />
          </button>
          {target === 'legacy' && (
            <button
              type="button"
              onClick={() => setUseKrutiFontPreview((prev) => !prev)}
              aria-label="Preview inputs in Kruti Dev font"
              aria-pressed={useKrutiFontPreview}
              title={
                useKrutiFontPreview
                  ? 'Showing Kruti Dev font in search inputs'
                  : 'Preview search inputs in Kruti Dev font'
              }
              className={useKrutiFontPreview ? smallBtnActiveClass : smallBtnClass}
            >
              <span className="font-devanagari text-[13px] leading-none">क</span>
            </button>
          )}
        </div>

        {/* Brief Status & Close */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          {statusMessage && (
            <span
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap px-1"
            >
              {statusMessage}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Find and Replace"
            title="Close (Esc)"
            className={smallBtnClass}
          >
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
});
