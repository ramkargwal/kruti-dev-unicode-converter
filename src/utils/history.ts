export interface DraftSnapshot {
  legacyText: string;
  unicodeText: string;
}

export interface UndoState {
  past: DraftSnapshot[];
  present: DraftSnapshot;
  future: DraftSnapshot[];
  lastRecordedAt: number;
}

export interface PushSnapshotOptions {
  force?: boolean;
  now?: number;
  coalesceMs?: number;
  maxHistory?: number;
}

export const LARGE_TEXT_THRESHOLD = 8000;
export const MIN_FONT_STEP = -2;
export const MAX_FONT_STEP = 6;

export function createUndoState(initial: DraftSnapshot): UndoState {
  return {
    past: [],
    present: initial,
    future: [],
    lastRecordedAt: 0,
  };
}

export function canUndo(state: UndoState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: UndoState): boolean {
  return state.future.length > 0;
}

export function pushSnapshot(
  state: UndoState,
  next: DraftSnapshot,
  options: PushSnapshotOptions = {},
): UndoState {
  if (
    next.legacyText === state.present.legacyText &&
    next.unicodeText === state.present.unicodeText
  ) {
    return state;
  }

  const now = options.now ?? Date.now();
  const coalesceMs = options.coalesceMs ?? 700;
  const maxHistory = options.maxHistory ?? 50;

  const charDelta = Math.max(
    Math.abs(next.legacyText.length - state.present.legacyText.length),
    Math.abs(next.unicodeText.length - state.present.unicodeText.length),
  );

  const shouldCheckpoint =
    Boolean(options.force) ||
    state.past.length === 0 ||
    state.future.length > 0 ||
    charDelta >= 20 ||
    now - state.lastRecordedAt >= coalesceMs;

  if (!shouldCheckpoint) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastRecordedAt: now,
    };
  }

  const nextPast =
    state.past.length >= maxHistory
      ? [...state.past.slice(state.past.length - maxHistory + 1), state.present]
      : [...state.past, state.present];

  return {
    past: nextPast,
    present: next,
    future: [],
    lastRecordedAt: now,
  };
}

export function undoSnapshot(state: UndoState): UndoState {
  if (state.past.length === 0) {
    return state;
  }

  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
    lastRecordedAt: 0,
  };
}

export function redoSnapshot(state: UndoState): UndoState {
  if (state.future.length === 0) {
    return state;
  }

  const next = state.future[0];
  return {
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
    lastRecordedAt: 0,
  };
}

export function clampFontStep(step: number): number {
  if (!Number.isFinite(step)) {
    return 0;
  }
  return Math.max(MIN_FONT_STEP, Math.min(MAX_FONT_STEP, Math.round(step)));
}
