import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Columns2,
  History,
  Link2,
  Maximize,
  Minimize,
  Moon,
  Redo2,
  Sun,
  Undo2,
  Unlink2,
} from 'lucide-react';
import { ConverterPanel, type PasteButtonState } from './components/ConverterPanel';
import { HistoryDrawer } from './components/HistoryDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemePicker } from './components/ThemePicker';
import {
  copyRichTextToClipboard,
  getPasteShortcutLabel,
  readClipboardText,
} from './utils/clipboard';
import {
  krutiDevToUnicode,
  unicodeToKrutiDevDetailed,
  type LegacySegment,
} from './utils/converter';
import {
  buildWordClipboardHtml,
  convertLegacySegmentsToUnicode,
  parseWordClipboardHtml,
  sliceLegacySegments,
  spliceLegacySegments,
} from './utils/wordPaste';
import {
  canRedo,
  canUndo,
  clampFontStep,
  createUndoState,
  LARGE_TEXT_THRESHOLD,
  MAX_FONT_STEP,
  MIN_FONT_STEP,
  pushSnapshot,
  redoSnapshot,
  undoSnapshot,
  type DraftSnapshot,
  type UndoState,
} from './utils/history';
import {
  parseSavedDrafts,
  removeSavedDraft,
  SAVED_DRAFTS_STORAGE_KEY,
  upsertSavedDraft,
  type SavedDraft,
} from './utils/savedDrafts';
import {
  DEFAULT_COLOR_THEME,
  getThemeConfig,
  isColorThemeId,
  type ColorThemeId,
} from './utils/themes';
import {
  clampSplitPercent,
  computeSplitPercentFromPointer,
  computeSyncedScrollTop,
  DEFAULT_SPLIT_PERCENT,
  MAX_SPLIT_PERCENT,
  MIN_SPLIT_PERCENT,
} from './utils/workbench';
import type { ConvertWorkerRequest, ConvertWorkerResponse } from './workers/converter.worker';

type ThemeMode = 'light' | 'dark';
type PaneId = 'legacy' | 'unicode';

interface UserPrefs {
  theme: ThemeMode;
  colorTheme: ColorThemeId;
  fontStep: number;
  syncScroll: boolean;
  splitPercent: number;
}

const DRAFT_STORAGE_KEY = 'kd_converter_draft_v1';
const PREFS_STORAGE_KEY = 'kd_converter_prefs_v1';
const MAX_AUTOSAVE_CHARS = 250_000;
const WORKER_DEBOUNCE_MS = 120;

const LEGACY_FONT_SIZE_CLASSES: Record<number, string> = {
  [-2]: 'text-[16px] leading-[1.7]',
  [-1]: 'text-[18px] leading-[1.7]',
  [0]: 'text-[20px] leading-[1.7]',
  [1]: 'text-[22px] leading-[1.7]',
  [2]: 'text-[24px] leading-[1.7]',
  [3]: 'text-[26px] leading-[1.7]',
  [4]: 'text-[28px] leading-[1.7]',
  [5]: 'text-[30px] leading-[1.7]',
  [6]: 'text-[32px] leading-[1.7]',
};

const UNICODE_FONT_SIZE_CLASSES: Record<number, string> = {
  [-2]: 'text-[11px] leading-[2.45]',
  [-1]: 'text-[12px] leading-[2.45]',
  [0]: 'text-[13.5px] leading-[2.45]',
  [1]: 'text-[15px] leading-[2.45]',
  [2]: 'text-[16px] leading-[2.45]',
  [3]: 'text-[17.5px] leading-[2.45]',
  [4]: 'text-[19px] leading-[2.45]',
  [5]: 'text-[20px] leading-[2.45]',
  [6]: 'text-[21.5px] leading-[2.45]',
};

const INLINE_ENGLISH_FONT_SIZE_CLASSES: Record<number, string> = {
  [-2]: 'font-sans text-[11.5px]',
  [-1]: 'font-sans text-[12.5px]',
  [0]: 'font-sans text-[14px]',
  [1]: 'font-sans text-[15.5px]',
  [2]: 'font-sans text-[17px]',
  [3]: 'font-sans text-[18.5px]',
  [4]: 'font-sans text-[20px]',
  [5]: 'font-sans text-[21px]',
  [6]: 'font-sans text-[22.5px]',
};

const HAS_LATIN_REGEX = /[A-Za-z]/;

function readInitialDraft(): DraftSnapshot {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return { legacyText: '', unicodeText: '' };
    }
    const parsed = JSON.parse(raw) as Partial<DraftSnapshot>;
    return {
      legacyText: typeof parsed.legacyText === 'string' ? parsed.legacyText : '',
      unicodeText: typeof parsed.unicodeText === 'string' ? parsed.unicodeText : '',
    };
  } catch {
    return { legacyText: '', unicodeText: '' };
  }
}

function readInitialPrefs(): UserPrefs {
  const defaults: UserPrefs = {
    theme: 'light',
    colorTheme: DEFAULT_COLOR_THEME,
    fontStep: 0,
    syncScroll: false,
    splitPercent: DEFAULT_SPLIT_PERCENT,
  };
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<
      Record<keyof UserPrefs | 'syncScrollV2', unknown>
    >;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      colorTheme: isColorThemeId(parsed.colorTheme) ? parsed.colorTheme : DEFAULT_COLOR_THEME,
      fontStep: typeof parsed.fontStep === 'number' ? clampFontStep(parsed.fontStep) : 0,
      syncScroll:
        parsed.syncScrollV2 === true && typeof parsed.syncScroll === 'boolean'
          ? parsed.syncScroll
          : false,
      splitPercent:
        typeof parsed.splitPercent === 'number'
          ? clampSplitPercent(parsed.splitPercent)
          : DEFAULT_SPLIT_PERCENT,
    };
  } catch {
    return defaults;
  }
}

function readInitialSavedDrafts(): SavedDraft[] {
  try {
    return parseSavedDrafts(window.localStorage.getItem(SAVED_DRAFTS_STORAGE_KEY));
  } catch {
    return [];
  }
}

function copyTextareaContent(
  textarea: HTMLTextAreaElement | null,
  text: string,
  onSuccess: () => void,
): void {
  if (!text) {
    return;
  }

  if (textarea) {
    textarea.focus();
    textarea.select();
  }

  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(onSuccess)
      .catch(() => {
        try {
          if (document.execCommand('copy')) {
            onSuccess();
          }
        } catch {
          // Clipboard access blocked by browser policy
        }
      });
    return;
  }

  try {
    if (document.execCommand('copy')) {
      onSuccess();
    }
  } catch {
    // Clipboard unavailable
  }
}

function downloadTextFile(filename: string, content: string, includeUtf8Bom: boolean): void {
  if (!content) {
    return;
  }
  const payload = includeUtf8Bom ? `\uFEFF${content}` : content;
  const blob = new Blob([payload], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PASTE_SHORTCUT_LABEL = getPasteShortcutLabel();

export default function App() {
  const [undoState, setUndoState] = useState<UndoState>(() => createUndoState(readInitialDraft()));
  const [prefs, setPrefs] = useState<UserPrefs>(() => readInitialPrefs());
  const [copiedPane, setCopiedPane] = useState<PaneId | null>(null);
  const [pasteFeedback, setPasteFeedback] = useState<{
    pane: PaneId;
    state: Exclude<PasteButtonState, 'idle'>;
  } | null>(null);
  const [expandedPane, setExpandedPane] = useState<PaneId | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => readInitialSavedDrafts());
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [lastEditSource, setLastEditSource] = useState<PaneId>('unicode');
  const [legacySegmentsCache, setLegacySegmentsCache] = useState<{
    text: string;
    segments: readonly LegacySegment[];
  } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const legacyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const legacyMixedViewRef = useRef<HTMLDivElement>(null);
  const unicodeTextareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const pasteTimerRef = useRef<number | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerDisabledRef = useRef(false);
  const workerTimerRef = useRef<number | null>(null);
  const requestIdRef = useRef<number>(0);
  const scrollSyncLockRef = useRef<PaneId | null>(null);
  const scrollUnlockFrameRef = useRef<number | null>(null);
  const pendingSplitRef = useRef<number | null>(null);
  const hasMountedPrefsRef = useRef(false);
  const hasMountedSavedDraftsRef = useRef(false);

  const presentRef = useRef<DraftSnapshot>(undoState.present);
  presentRef.current = undoState.present;

  const { legacyText, unicodeText } = undoState.present;
  const undoAvailable = canUndo(undoState);
  const redoAvailable = canRedo(undoState);
  const isDark = prefs.theme === 'dark';
  const activeTheme = getThemeConfig(prefs.colorTheme);

  const legacyDisplaySegments = useMemo<readonly LegacySegment[] | null>(() => {
    if (!legacyText) {
      return null;
    }
    if (legacySegmentsCache && legacySegmentsCache.text === legacyText) {
      return legacySegmentsCache.segments;
    }
    if (lastEditSource === 'legacy') {
      return null;
    }
    if (unicodeText.length <= LARGE_TEXT_THRESHOLD && HAS_LATIN_REGEX.test(unicodeText)) {
      const detailed = unicodeToKrutiDevDetailed(unicodeText);
      if (detailed.text === legacyText) {
        return detailed.segments;
      }
    }
    return null;
  }, [lastEditSource, legacySegmentsCache, legacyText, unicodeText]);

  const legacyDisplaySegmentsRef = useRef<readonly LegacySegment[] | null>(null);
  legacyDisplaySegmentsRef.current = legacyDisplaySegments;

  const cancelPendingAsyncConversion = useCallback(() => {
    requestIdRef.current += 1;
    if (workerTimerRef.current !== null) {
      window.clearTimeout(workerTimerRef.current);
      workerTimerRef.current = null;
    }
  }, []);

  // Sync dark mode class and theme-color meta tag
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0C1628' : activeTheme.metaThemeColor);
    }
  }, [activeTheme.metaThemeColor, isDark]);

  // Sync split CSS custom property
  useEffect(() => {
    if (formRef.current) {
      formRef.current.style.setProperty('--split-left', `${prefs.splitPercent}%`);
    }
  }, [prefs.splitPercent]);

  // Persist user preferences when changed
  useEffect(() => {
    if (!hasMountedPrefsRef.current) {
      hasMountedPrefsRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ ...prefs, syncScrollV2: true }),
      );
    } catch {
      // Storage unavailable
    }
  }, [prefs]);

  // Debounced auto-save of draft to localStorage
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (!legacyText && !unicodeText) {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
          return;
        }
        if (legacyText.length + unicodeText.length > MAX_AUTOSAVE_CHARS) {
          return;
        }
        window.localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ legacyText, unicodeText }),
        );
      } catch {
        // Storage quota exceeded or disabled
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [legacyText, unicodeText]);

  // Persist saved drafts history to localStorage when changed
  useEffect(() => {
    if (!hasMountedSavedDraftsRef.current) {
      hasMountedSavedDraftsRef.current = true;
      return;
    }
    try {
      if (savedDrafts.length === 0) {
        window.localStorage.removeItem(SAVED_DRAFTS_STORAGE_KEY);
      } else {
        window.localStorage.setItem(SAVED_DRAFTS_STORAGE_KEY, JSON.stringify(savedDrafts));
      }
    } catch {
      // Storage quota exceeded or disabled
    }
  }, [savedDrafts]);

  const recordDraftToHistory = useCallback((snapshot: DraftSnapshot) => {
    setSavedDrafts((prev) => upsertSavedDraft(prev, snapshot));
  }, []);

  // Cleanup timers, frames, and worker on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (pasteTimerRef.current !== null) {
        window.clearTimeout(pasteTimerRef.current);
      }
      if (workerTimerRef.current !== null) {
        window.clearTimeout(workerTimerRef.current);
      }
      if (scrollUnlockFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollUnlockFrameRef.current);
      }
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const getWorker = useCallback((): Worker | null => {
    if (workerDisabledRef.current || typeof Worker === 'undefined') {
      return null;
    }
    if (!workerRef.current) {
      try {
        const worker = new Worker(
          new URL('./workers/converter.worker.ts', import.meta.url),
          { type: 'module' },
        );
        worker.onmessage = (event: MessageEvent<ConvertWorkerResponse>) => {
          const { id, direction, result, segments } = event.data;
          if (id !== requestIdRef.current) {
            return;
          }
          if (direction === 'toKrutiDev' && segments) {
            setLegacySegmentsCache({ text: result, segments });
          } else if (direction === 'toUnicode') {
            setLegacySegmentsCache(null);
          }
          setUndoState((prev) => ({
            ...prev,
            present:
              direction === 'toUnicode'
                ? { ...prev.present, unicodeText: result }
                : { ...prev.present, legacyText: result },
          }));
        };
        worker.onerror = () => {
          worker.terminate();
          workerRef.current = null;
          workerDisabledRef.current = true;
        };
        workerRef.current = worker;
      } catch {
        workerDisabledRef.current = true;
        return null;
      }
    }
    return workerRef.current;
  }, []);

  const scheduleLargeConversion = useCallback(
    (direction: 'toUnicode' | 'toKrutiDev', text: string) => {
      cancelPendingAsyncConversion();
      const requestId = requestIdRef.current;

      workerTimerRef.current = window.setTimeout(() => {
        workerTimerRef.current = null;
        const worker = getWorker();
        if (worker) {
          const payload: ConvertWorkerRequest = { id: requestId, direction, text };
          worker.postMessage(payload);
          return;
        }

        if (direction === 'toUnicode') {
          const result = krutiDevToUnicode(text);
          if (requestId !== requestIdRef.current) {
            return;
          }
          setLegacySegmentsCache(null);
          setUndoState((prev) => ({
            ...prev,
            present: { ...prev.present, unicodeText: result },
          }));
          return;
        }

        const detailed = unicodeToKrutiDevDetailed(text);
        if (requestId !== requestIdRef.current) {
          return;
        }
        setLegacySegmentsCache({ text: detailed.text, segments: detailed.segments });
        setUndoState((prev) => ({
          ...prev,
          present: { ...prev.present, legacyText: detailed.text },
        }));
      }, WORKER_DEBOUNCE_MS);
    },
    [cancelPendingAsyncConversion, getWorker],
  );

  const handleUndo = useCallback(() => {
    cancelPendingAsyncConversion();
    setLastEditSource('unicode');
    setUndoState((prev) => undoSnapshot(prev));
    setCopiedPane(null);
  }, [cancelPendingAsyncConversion]);

  const handleRedo = useCallback(() => {
    cancelPendingAsyncConversion();
    setLastEditSource('unicode');
    setUndoState((prev) => redoSnapshot(prev));
    setCopiedPane(null);
  }, [cancelPendingAsyncConversion]);

  // Keyboard shortcuts: Escape closes history drawer or restores expanded pane; Ctrl+Z/Y for Undo/Redo
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isHistoryOpen) {
          event.preventDefault();
          setIsHistoryOpen(false);
          return;
        }
        if (expandedPane !== null) {
          event.preventDefault();
          setExpandedPane(null);
          return;
        }
        if (isPseudoFullscreen) {
          event.preventDefault();
          setIsPseudoFullscreen(false);
          return;
        }
      }
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (!event.shiftKey && key === 'z' && !legacyText && !unicodeText && undoAvailable) {
        event.preventDefault();
        handleUndo();
      } else if (((event.shiftKey && key === 'z') || key === 'y') && redoAvailable) {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    expandedPane,
    handleRedo,
    handleUndo,
    isHistoryOpen,
    isPseudoFullscreen,
    legacyText,
    redoAvailable,
    unicodeText,
    undoAvailable,
  ]);

  // Sync native browser fullscreen state (including Esc / F11 exits)
  useEffect(() => {
    const syncFullscreen = () => {
      const webkitDoc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = Boolean(document.fullscreenElement ?? webkitDoc.webkitFullscreenElement);
      setIsNativeFullscreen(active);
      if (active) {
        setIsPseudoFullscreen(false);
      }
    };
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  // Synchronized scroll handler between the two textareas
  const handlePaneScroll = useCallback(
    (source: PaneId) => {
      if (!prefs.syncScroll || expandedPane !== null) {
        return;
      }
      if (scrollSyncLockRef.current && scrollSyncLockRef.current !== source) {
        return;
      }

      const sourceEl =
        source === 'legacy'
          ? (legacyMixedViewRef.current ?? legacyTextareaRef.current)
          : unicodeTextareaRef.current;
      const targetEl =
        source === 'legacy'
          ? unicodeTextareaRef.current
          : (legacyMixedViewRef.current ?? legacyTextareaRef.current);
      if (!sourceEl || !targetEl) {
        return;
      }

      scrollSyncLockRef.current = source;
      const syncedTop = computeSyncedScrollTop(
        sourceEl.scrollTop,
        sourceEl.scrollHeight,
        sourceEl.clientHeight,
        targetEl.scrollHeight,
        targetEl.clientHeight,
      );
      targetEl.scrollTop = syncedTop;
      if (source === 'unicode' && legacyMixedViewRef.current && legacyTextareaRef.current) {
        legacyTextareaRef.current.scrollTop = syncedTop;
      }

      if (scrollUnlockFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollUnlockFrameRef.current);
      }
      scrollUnlockFrameRef.current = window.requestAnimationFrame(() => {
        scrollSyncLockRef.current = null;
        scrollUnlockFrameRef.current = null;
      });
    },
    [expandedPane, prefs.syncScroll],
  );

  // Draggable split divider handlers (DOM-only updates during drag; commit state once on release)
  const handleDividerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pendingSplitRef.current = prefs.splitPercent;
    setIsDraggingSplit(true);
  };

  const handleDividerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit || !formRef.current) {
      return;
    }
    const rect = formRef.current.getBoundingClientRect();
    const nextPercent = computeSplitPercentFromPointer(event.clientX, rect.left, rect.width);
    if (pendingSplitRef.current === nextPercent) {
      return;
    }
    pendingSplitRef.current = nextPercent;
    formRef.current.style.setProperty('--split-left', `${nextPercent}%`);
    event.currentTarget.setAttribute('aria-valuenow', String(Math.round(nextPercent)));
  };

  const handleDividerPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const finalSplit = pendingSplitRef.current;
    pendingSplitRef.current = null;
    setIsDraggingSplit(false);
    if (finalSplit !== null) {
      setPrefs((prev) =>
        prev.splitPercent === finalSplit ? prev : { ...prev, splitPercent: finalSplit },
      );
    }
  };

  const handleDividerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setPrefs((prev) => ({ ...prev, splitPercent: clampSplitPercent(prev.splitPercent - 5) }));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setPrefs((prev) => ({ ...prev, splitPercent: clampSplitPercent(prev.splitPercent + 5) }));
    } else if (event.key === 'Home' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setPrefs((prev) => ({ ...prev, splitPercent: DEFAULT_SPLIT_PERCENT }));
    }
  };

  const triggerCopyFeedback = useCallback((pane: PaneId) => {
    setCopiedPane(pane);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedPane(null);
      copyTimerRef.current = null;
    }, 1800);
  }, []);

  const triggerPasteFeedback = useCallback(
    (pane: PaneId, state: Exclude<PasteButtonState, 'idle'>, durationMs = 1800) => {
      setPasteFeedback({ pane, state });
      if (pasteTimerRef.current !== null) {
        window.clearTimeout(pasteTimerRef.current);
      }
      pasteTimerRef.current = window.setTimeout(() => {
        setPasteFeedback(null);
        pasteTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const applyLegacyInput = useCallback(
    (nextValue: string, forceCheckpoint = false) => {
      setLastEditSource('legacy');
      setLegacySegmentsCache(null);
      if (nextValue.length <= LARGE_TEXT_THRESHOLD) {
        cancelPendingAsyncConversion();
        const converted = krutiDevToUnicode(nextValue);
        setUndoState((prev) =>
          pushSnapshot(
            prev,
            { legacyText: nextValue, unicodeText: converted },
            { force: forceCheckpoint },
          ),
        );
        return;
      }

      setUndoState((prev) =>
        pushSnapshot(
          prev,
          { legacyText: nextValue, unicodeText: prev.present.unicodeText },
          { force: true },
        ),
      );
      scheduleLargeConversion('toUnicode', nextValue);
    },
    [cancelPendingAsyncConversion, scheduleLargeConversion],
  );

  const applyUnicodeInput = useCallback(
    (nextValue: string, forceCheckpoint = false) => {
      setLastEditSource('unicode');
      if (nextValue.length <= LARGE_TEXT_THRESHOLD) {
        cancelPendingAsyncConversion();
        const detailed = unicodeToKrutiDevDetailed(nextValue);
        setLegacySegmentsCache({ text: detailed.text, segments: detailed.segments });
        setUndoState((prev) =>
          pushSnapshot(
            prev,
            { legacyText: detailed.text, unicodeText: nextValue },
            { force: forceCheckpoint },
          ),
        );
        return;
      }

      setUndoState((prev) =>
        pushSnapshot(
          prev,
          { legacyText: prev.present.legacyText, unicodeText: nextValue },
          { force: true },
        ),
      );
      scheduleLargeConversion('toKrutiDev', nextValue);
    },
    [cancelPendingAsyncConversion, scheduleLargeConversion],
  );

  const applyLegacyRichSegments = useCallback(
    (nextSegments: readonly LegacySegment[], nextUnicodeText?: string) => {
      cancelPendingAsyncConversion();
      const nextLegacyText = nextSegments.map((seg) => seg.text).join('');
      const resolvedUnicodeText =
        nextUnicodeText !== undefined
          ? nextUnicodeText
          : convertLegacySegmentsToUnicode(nextSegments);

      setLastEditSource('legacy');
      setLegacySegmentsCache({ text: nextLegacyText, segments: nextSegments });
      setUndoState((prev) =>
        pushSnapshot(
          prev,
          { legacyText: nextLegacyText, unicodeText: resolvedUnicodeText },
          { force: true },
        ),
      );
    },
    [cancelPendingAsyncConversion],
  );

  const handlePasteIntoPane = useCallback(
    async (pane: PaneId) => {
      const textarea = pane === 'legacy' ? legacyTextareaRef.current : unicodeTextareaRef.current;
      const outcome = await readClipboardText({ preferHtml: pane === 'legacy' });

      if (outcome.status === 'pasted') {
        if (pane === 'legacy') {
          if (outcome.html) {
            const parsed = parseWordClipboardHtml(outcome.html);
            if (parsed) {
              applyLegacyRichSegments(parsed.segments, parsed.unicodeText);
              const isMixed =
                parsed.segments.some((seg) => seg.kind === 'english') &&
                parsed.segments.some((seg) => seg.kind === 'kruti');
              if (!isMixed) {
                textarea?.focus();
              }
              triggerPasteFeedback(pane, 'pasted', 1600);
              return;
            }
          }
          if (outcome.text.length > 0) {
            applyLegacyInput(outcome.text, true);
            textarea?.focus();
            triggerPasteFeedback(pane, 'pasted', 1600);
            return;
          }
          textarea?.focus();
          triggerPasteFeedback(pane, 'empty', 1800);
          return;
        }

        applyUnicodeInput(outcome.text, true);
        textarea?.focus();
        triggerPasteFeedback(pane, 'pasted', 1600);
        return;
      }

      textarea?.focus();
      if (outcome.status === 'empty') {
        triggerPasteFeedback(pane, 'empty', 1800);
      } else {
        triggerPasteFeedback(pane, 'blocked', 3000);
      }
    },
    [applyLegacyInput, applyLegacyRichSegments, applyUnicodeInput, triggerPasteFeedback],
  );

  const handleLegacyChange = useCallback(
    (val: string) => applyLegacyInput(val, false),
    [applyLegacyInput],
  );

  const handleUnicodeChange = useCallback(
    (val: string) => applyUnicodeInput(val, false),
    [applyUnicodeInput],
  );

  const handleLegacyUpload = useCallback(
    (val: string) => {
      const current = presentRef.current;
      if (current.legacyText.trim() || current.unicodeText.trim()) {
        recordDraftToHistory(current);
      }
      applyLegacyInput(val, true);
    },
    [applyLegacyInput, recordDraftToHistory],
  );

  const handleUnicodeUpload = useCallback(
    (val: string) => {
      const current = presentRef.current;
      if (current.legacyText.trim() || current.unicodeText.trim()) {
        recordDraftToHistory(current);
      }
      applyUnicodeInput(val, true);
    },
    [applyUnicodeInput, recordDraftToHistory],
  );

  const handleLegacyDownload = useCallback(() => {
    const current = presentRef.current;
    recordDraftToHistory(current);
    downloadTextFile('krutidev-010.txt', current.legacyText, false);
  }, [recordDraftToHistory]);

  const handleUnicodeDownload = useCallback(() => {
    const current = presentRef.current;
    recordDraftToHistory(current);
    downloadTextFile('unicode-text.txt', current.unicodeText, true);
  }, [recordDraftToHistory]);

  const handleLegacyPaste = useCallback(
    () => void handlePasteIntoPane('legacy'),
    [handlePasteIntoPane],
  );

  const handleUnicodePaste = useCallback(
    () => void handlePasteIntoPane('unicode'),
    [handlePasteIntoPane],
  );

  const handleLegacyNativePaste = useCallback(
    (event: ReactClipboardEvent<HTMLTextAreaElement>) => {
      const html = event.clipboardData?.getData('text/html') ?? '';
      if (html) {
        const parsed = parseWordClipboardHtml(html);
        if (parsed) {
          event.preventDefault();
          const textarea = event.currentTarget;
          const currentLegacy = presentRef.current.legacyText;
          const selStart = textarea.selectionStart ?? currentLegacy.length;
          const selEnd = textarea.selectionEnd ?? currentLegacy.length;

          const isFullReplace =
            currentLegacy.length === 0 || (selStart === 0 && selEnd === currentLegacy.length);

          if (isFullReplace) {
            applyLegacyRichSegments(parsed.segments, parsed.unicodeText);
            const isMixed =
              parsed.segments.some((seg) => seg.kind === 'english') &&
              parsed.segments.some((seg) => seg.kind === 'kruti');
            if (isMixed) {
              textarea.blur();
            } else {
              const nextCaret = parsed.legacyText.length;
              window.requestAnimationFrame(() => {
                if (legacyTextareaRef.current) {
                  legacyTextareaRef.current.setSelectionRange(nextCaret, nextCaret);
                }
              });
            }
          } else {
            const baseSegments: readonly LegacySegment[] = legacyDisplaySegmentsRef.current ?? [
              { kind: 'kruti', text: currentLegacy },
            ];
            const nextSegments = spliceLegacySegments(
              baseSegments,
              selStart,
              selEnd,
              parsed.segments,
            );
            applyLegacyRichSegments(nextSegments);
            const nextCaret = selStart + parsed.legacyText.length;
            window.requestAnimationFrame(() => {
              if (legacyTextareaRef.current) {
                legacyTextareaRef.current.setSelectionRange(nextCaret, nextCaret);
              }
            });
          }

          triggerPasteFeedback('legacy', 'pasted', 1400);
          return;
        }
      }
      triggerPasteFeedback('legacy', 'pasted', 1400);
    },
    [applyLegacyRichSegments, triggerPasteFeedback],
  );

  const handleUnicodeNativePaste = useCallback(
    (_event: ReactClipboardEvent<HTMLTextAreaElement>) => {
      triggerPasteFeedback('unicode', 'pasted', 1400);
    },
    [triggerPasteFeedback],
  );

  const handleCopyLegacy = useCallback(() => {
    const current = presentRef.current;
    if (!current.legacyText) {
      return;
    }
    const segments: readonly LegacySegment[] = legacyDisplaySegmentsRef.current ?? [
      { kind: 'kruti', text: current.legacyText },
    ];
    const html = buildWordClipboardHtml(segments);
    void copyRichTextToClipboard(current.legacyText, html).then((copied) => {
      if (copied) {
        recordDraftToHistory(current);
        triggerCopyFeedback('legacy');
      }
    });
  }, [recordDraftToHistory, triggerCopyFeedback]);

  const handleLegacyNativeCopy = useCallback(
    (event: ReactClipboardEvent<HTMLElement>) => {
      const current = presentRef.current;
      if (!current.legacyText || !event.clipboardData) {
        return;
      }

      const fullSegments: readonly LegacySegment[] = legacyDisplaySegmentsRef.current ?? [
        { kind: 'kruti', text: current.legacyText },
      ];

      let start = 0;
      let end = current.legacyText.length;

      if (event.currentTarget instanceof HTMLTextAreaElement) {
        const selStart = event.currentTarget.selectionStart;
        const selEnd = event.currentTarget.selectionEnd;
        if (selStart === selEnd) {
          return;
        }
        start = selStart;
        end = selEnd;
      } else if (legacyMixedViewRef.current) {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
          return;
        }
        const range = selection.getRangeAt(0);
        if (!legacyMixedViewRef.current.contains(range.commonAncestorContainer)) {
          return;
        }
        const preRange = document.createRange();
        preRange.selectNodeContents(legacyMixedViewRef.current);
        preRange.setEnd(range.startContainer, range.startOffset);
        start = preRange.toString().length;
        end = start + range.toString().length;
      }

      const selectedSegments = sliceLegacySegments(fullSegments, start, end);
      if (selectedSegments.length === 0) {
        return;
      }

      const selectedPlain = selectedSegments.map((seg) => seg.text).join('');
      const isPartialInline =
        (start > 0 || end < current.legacyText.length) && !selectedPlain.includes('\n');
      const html = buildWordClipboardHtml(selectedSegments, { inline: isPartialInline });

      event.preventDefault();
      event.clipboardData.setData('text/plain', selectedPlain);
      event.clipboardData.setData('text/html', html);
    },
    [],
  );

  const handleCopyUnicode = useCallback(() => {
    const current = presentRef.current;
    copyTextareaContent(unicodeTextareaRef.current, current.unicodeText, () => {
      recordDraftToHistory(current);
      triggerCopyFeedback('unicode');
    });
  }, [recordDraftToHistory, triggerCopyFeedback]);

  const handleClearAll = useCallback(() => {
    const current = presentRef.current;
    if (current.legacyText.trim() || current.unicodeText.trim()) {
      recordDraftToHistory(current);
    }
    cancelPendingAsyncConversion();
    setLegacySegmentsCache(null);
    setUndoState((prev) =>
      pushSnapshot(prev, { legacyText: '', unicodeText: '' }, { force: true }),
    );
    setCopiedPane(null);
  }, [cancelPendingAsyncConversion, recordDraftToHistory]);

  const handleToggleExpandLegacy = useCallback(
    () => setExpandedPane((prev) => (prev === 'legacy' ? null : 'legacy')),
    [],
  );

  const handleToggleExpandUnicode = useCallback(
    () => setExpandedPane((prev) => (prev === 'unicode' ? null : 'unicode')),
    [],
  );

  const handleLegacyScroll = useCallback(() => handlePaneScroll('legacy'), [handlePaneScroll]);
  const handleUnicodeScroll = useCallback(() => handlePaneScroll('unicode'), [handlePaneScroll]);

  const handleCloseHistory = useCallback(() => setIsHistoryOpen(false), []);

  const handleSaveCurrentDraft = useCallback(() => {
    recordDraftToHistory(presentRef.current);
  }, [recordDraftToHistory]);

  const handleRestoreDraft = useCallback(
    (draft: SavedDraft) => {
      cancelPendingAsyncConversion();
      setLastEditSource('unicode');
      setLegacySegmentsCache(null);
      const current = presentRef.current;
      if (
        (current.legacyText.trim() || current.unicodeText.trim()) &&
        (current.legacyText !== draft.legacyText || current.unicodeText !== draft.unicodeText)
      ) {
        recordDraftToHistory(current);
      }
      setUndoState((prev) =>
        pushSnapshot(
          prev,
          { legacyText: draft.legacyText, unicodeText: draft.unicodeText },
          { force: true },
        ),
      );
      setCopiedPane(null);
      setIsHistoryOpen(false);
    },
    [cancelPendingAsyncConversion, recordDraftToHistory],
  );

  const handleDeleteDraft = useCallback((id: string) => {
    setSavedDrafts((prev) => removeSavedDraft(prev, id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setSavedDrafts([]);
  }, []);

  const handleDecreaseFont = () => {
    setPrefs((prev) => ({ ...prev, fontStep: clampFontStep(prev.fontStep - 1) }));
  };

  const handleIncreaseFont = () => {
    setPrefs((prev) => ({ ...prev, fontStep: clampFontStep(prev.fontStep + 1) }));
  };

  const handleToggleSyncScroll = () => {
    setPrefs((prev) => ({ ...prev, syncScroll: !prev.syncScroll }));
  };

  const handleToggleTheme = () => {
    setPrefs((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleSelectColorTheme = useCallback((colorTheme: ColorThemeId) => {
    setPrefs((prev) => ({ ...prev, colorTheme }));
  }, []);

  const handleResetWidth = () => {
    setExpandedPane(null);
    setPrefs((prev) => ({ ...prev, splitPercent: DEFAULT_SPLIT_PERCENT }));
  };

  const handleToggleFullscreen = useCallback(async () => {
    const webkitDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    const nativeActive = Boolean(document.fullscreenElement ?? webkitDoc.webkitFullscreenElement);

    if (nativeActive) {
      setIsPseudoFullscreen(false);
      try {
        if (typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else if (typeof webkitDoc.webkitExitFullscreen === 'function') {
          await webkitDoc.webkitExitFullscreen();
        }
      } catch {
        // Ignore browser exit errors
      }
      return;
    }

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      return;
    }

    try {
      if (typeof rootEl.requestFullscreen === 'function') {
        await rootEl.requestFullscreen();
        return;
      }
      if (typeof rootEl.webkitRequestFullscreen === 'function') {
        await rootEl.webkitRequestFullscreen();
        return;
      }
    } catch {
      // Blocked by iframe/browser policy — fall back to edge-to-edge fullscreen layout
    }
    setIsPseudoFullscreen(true);
  }, [isPseudoFullscreen]);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;

  const legacyFontSizeClass = LEGACY_FONT_SIZE_CLASSES[prefs.fontStep] ?? 'text-[20px] leading-[1.7]';
  const unicodeFontSizeClass =
    UNICODE_FONT_SIZE_CLASSES[prefs.fontStep] ?? 'text-[13.5px] leading-[2.45]';
  const inlineEnglishFontClass =
    INLINE_ENGLISH_FONT_SIZE_CLASSES[prefs.fontStep] ?? 'font-sans text-[14px]';

  const headerIconButtonClass = activeTheme.headerButton;
  const activeSyncButtonClass = activeTheme.headerButtonActive;

  const showLegacy = expandedPane !== 'unicode';
  const showUnicode = expandedPane !== 'legacy';
  const showSplitDivider = showLegacy && showUnicode;
  const canResetWidth = prefs.splitPercent !== DEFAULT_SPLIT_PERCENT || expandedPane !== null;

  return (
    <div
      className={`min-h-dvh lg:h-dvh flex flex-col text-[#0F172A] dark:text-[#F1F5F9] ${
        activeTheme.pageBg
      } ${isDraggingSplit ? 'select-none' : ''}`}
    >
      {/* Subtle Sovereign Institutional Accent Ribbon */}
      <div
        className={`h-[3px] w-full shrink-0 ${activeTheme.topRibbon}`}
        aria-hidden="true"
      />

      {/* Light Refined Official Header Matching Dual-Tone Panels */}
      <header className={`w-full shrink-0 ${activeTheme.headerBar}`}>
        <div className="w-full px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <h1
            id="top-heading"
            className={`text-base sm:text-lg lg:text-xl font-bold tracking-tight leading-snug text-center sm:text-left text-balance ${activeTheme.headerTitle}`}
          >
            Kruti Dev 010 to Unicode &amp; Unicode to Kruti Dev 010 Converter
          </h1>

          <div className="flex items-center justify-center sm:justify-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!undoAvailable}
              aria-label="Undo"
              title="Undo"
              className={headerIconButtonClass}
            >
              <Undo2 size={15} strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!redoAvailable}
              aria-label="Redo"
              title="Redo"
              className={headerIconButtonClass}
            >
              <Redo2 size={15} strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              aria-label="Saved history"
              aria-expanded={isHistoryOpen}
              title="History"
              className={isHistoryOpen ? activeSyncButtonClass : headerIconButtonClass}
            >
              <History size={15} strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleToggleSyncScroll}
              aria-label="Toggle synced scroll"
              aria-pressed={prefs.syncScroll}
              title={prefs.syncScroll ? 'Synced scroll on' : 'Synced scroll off'}
              className={prefs.syncScroll ? activeSyncButtonClass : headerIconButtonClass}
            >
              {prefs.syncScroll ? (
                <Link2 size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Unlink2 size={15} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetWidth}
              disabled={!canResetWidth}
              aria-label="Reset panel width"
              title="Reset width"
              className={activeTheme.headerResetButton}
            >
              <Columns2 size={15} strokeWidth={2} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleDecreaseFont}
              disabled={prefs.fontStep <= MIN_FONT_STEP}
              aria-label="Decrease font size"
              title="Decrease font size"
              className={headerIconButtonClass}
            >
              A-
            </button>

            <button
              type="button"
              onClick={handleIncreaseFont}
              disabled={prefs.fontStep >= MAX_FONT_STEP}
              aria-label="Increase font size"
              title="Increase font size"
              className={headerIconButtonClass}
            >
              A+
            </button>

            <ThemePicker
              value={prefs.colorTheme}
              onChange={handleSelectColorTheme}
              buttonClassName={headerIconButtonClass}
              activeButtonClassName={activeSyncButtonClass}
            />

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className={headerIconButtonClass}
            >
              {isDark ? (
                <Sun size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={15} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className={isFullscreen ? activeSyncButtonClass : headerIconButtonClass}
            >
              {isFullscreen ? (
                <Minimize size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Maximize size={15} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <PWAInstallButton className={headerIconButtonClass} theme={activeTheme} />
          </div>
        </div>
      </header>

      {/* Full-Viewport Resizable Converter Workbench */}
      <main
        className={`flex-1 flex flex-col w-full min-h-0 ${
          isPseudoFullscreen ? 'p-0' : 'p-3 sm:p-4 lg:p-5'
        }`}
      >
        <form
          ref={formRef}
          name="form1"
          id="converterForm"
          onSubmit={(event) => event.preventDefault()}
          className={`flex-1 min-h-0 w-full overflow-hidden flex flex-col lg:flex-row ${
            isPseudoFullscreen ? 'rounded-none' : 'rounded-xl'
          } ${activeTheme.cardFrame}`}
        >
          {showLegacy && (
            <ConverterPanel
              containerId="legacyContainer"
              title="Kruti Dev 010"
              ariaTarget="Kruti Dev 010 text"
              palette={activeTheme.panel}
              textareaId="legacy_text"
              textareaName="TextToConvert"
              textareaFontClass={`font-krutidev ${legacyFontSizeClass}`}
              englishFontClass={inlineEnglishFontClass}
              englishTextareaFontClass={`font-sans ${unicodeFontSizeClass}`}
              displaySegments={legacyDisplaySegments}
              mixedViewRef={legacyMixedViewRef}
              containerClassName={
                showSplitDivider
                  ? `flex-1 lg:flex-none lg:basis-[var(--split-left,50%)] border-b lg:border-b-0 ${activeTheme.leftPaneDividerBorder}`
                  : 'flex-1'
              }
              value={legacyText}
              copied={copiedPane === 'legacy'}
              pasteState={pasteFeedback?.pane === 'legacy' ? pasteFeedback.state : 'idle'}
              pasteShortcutLabel={PASTE_SHORTCUT_LABEL}
              isExpanded={expandedPane === 'legacy'}
              textareaRef={legacyTextareaRef}
              onChange={handleLegacyChange}
              onUploadText={handleLegacyUpload}
              onDownload={handleLegacyDownload}
              onPaste={handleLegacyPaste}
              onNativePaste={handleLegacyNativePaste}
              onCopy={handleCopyLegacy}
              onNativeCopy={handleLegacyNativeCopy}
              onClear={handleClearAll}
              onToggleExpand={handleToggleExpandLegacy}
              onScroll={handleLegacyScroll}
            />
          )}

          {showSplitDivider && (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label="Resize panels"
              aria-valuemin={MIN_SPLIT_PERCENT}
              aria-valuemax={MAX_SPLIT_PERCENT}
              aria-valuenow={Math.round(prefs.splitPercent)}
              title="Drag to resize · Double-click to reset"
              onPointerDown={handleDividerPointerDown}
              onPointerMove={handleDividerPointerMove}
              onPointerUp={handleDividerPointerUp}
              onPointerCancel={handleDividerPointerUp}
              onDoubleClick={() =>
                setPrefs((prev) => ({ ...prev, splitPercent: DEFAULT_SPLIT_PERCENT }))
              }
              onKeyDown={handleDividerKeyDown}
              className={`group hidden lg:flex w-1.5 shrink-0 cursor-col-resize items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isDraggingSplit ? activeTheme.splitDividerActive : activeTheme.splitDividerIdle
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-0.5 h-8 rounded-full transition-colors ${activeTheme.splitDividerHandle}`}
              />
            </div>
          )}

          {showUnicode && (
            <ConverterPanel
              containerId="unicodeContainer"
              title="Unicode"
              ariaTarget="Unicode text"
              palette={activeTheme.panel}
              textareaId="unicode_text"
              textareaName="ConvertedText"
              textareaFontClass={`font-devanagari ${unicodeFontSizeClass}`}
              containerClassName="flex-1"
              value={unicodeText}
              copied={copiedPane === 'unicode'}
              pasteState={pasteFeedback?.pane === 'unicode' ? pasteFeedback.state : 'idle'}
              pasteShortcutLabel={PASTE_SHORTCUT_LABEL}
              isExpanded={expandedPane === 'unicode'}
              textareaRef={unicodeTextareaRef}
              onChange={handleUnicodeChange}
              onUploadText={handleUnicodeUpload}
              onDownload={handleUnicodeDownload}
              onPaste={handleUnicodePaste}
              onNativePaste={handleUnicodeNativePaste}
              onCopy={handleCopyUnicode}
              onClear={handleClearAll}
              onToggleExpand={handleToggleExpandUnicode}
              onScroll={handleUnicodeScroll}
            />
          )}
        </form>
      </main>

      <HistoryDrawer
        open={isHistoryOpen}
        drafts={savedDrafts}
        canSaveCurrent={Boolean(legacyText.trim() || unicodeText.trim())}
        theme={activeTheme}
        onClose={handleCloseHistory}
        onSaveCurrent={handleSaveCurrentDraft}
        onRestore={handleRestoreDraft}
        onDelete={handleDeleteDraft}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
