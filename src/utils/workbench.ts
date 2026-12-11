export const MIN_SPLIT_PERCENT = 25;
export const MAX_SPLIT_PERCENT = 75;
export const DEFAULT_SPLIT_PERCENT = 50;

export function clampSplitPercent(percent: number): number {
  if (!Number.isFinite(percent)) {
    return DEFAULT_SPLIT_PERCENT;
  }
  return Math.max(MIN_SPLIT_PERCENT, Math.min(MAX_SPLIT_PERCENT, Math.round(percent * 10) / 10));
}

export function computeSplitPercentFromPointer(
  clientX: number,
  containerLeft: number,
  containerWidth: number,
): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return DEFAULT_SPLIT_PERCENT;
  }
  const rawPercent = ((clientX - containerLeft) / containerWidth) * 100;
  return clampSplitPercent(rawPercent);
}

export function computeSyncedScrollTop(
  sourceScrollTop: number,
  sourceScrollHeight: number,
  sourceClientHeight: number,
  targetScrollHeight: number,
  targetClientHeight: number,
): number {
  const sourceMax = sourceScrollHeight - sourceClientHeight;
  const targetMax = targetScrollHeight - targetClientHeight;
  if (sourceMax <= 0 || targetMax <= 0) {
    return 0;
  }
  const ratio = Math.max(0, Math.min(1, sourceScrollTop / sourceMax));
  return Math.round(ratio * targetMax);
}
