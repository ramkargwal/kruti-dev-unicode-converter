import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

interface ExternalInputSyncHandlers {
  readonly emitIfChanged: (nextValue: string) => void;
  readonly syncFromDom: () => void;
}

/**
 * Keeps a React controlled `<textarea>` or `<input>` synchronized with browser extensions
 * (such as Google Input Tools Chrome extension) and third-party IMEs that directly mutate
 * `element.value` — bypassing React's `_valueTracker` or omitting synthetic `input` events.
 */
export function useExternalInputSync<T extends HTMLTextAreaElement | HTMLInputElement>(
  elementRef: RefObject<T | null>,
  value: string,
  onChange: (nextValue: string) => void,
  isFocused: boolean,
  enabled = true,
): ExternalInputSyncHandlers {
  const committedValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Update committed value synchronously right after React commits `value` to the DOM
  useLayoutEffect(() => {
    committedValueRef.current = value;
  }, [value]);

  const emitIfChanged = useCallback((nextValue: string) => {
    if (nextValue === committedValueRef.current) {
      return;
    }
    committedValueRef.current = nextValue;
    onChangeRef.current(nextValue);
  }, []);

  const syncFromDom = useCallback(() => {
    const el = elementRef.current;
    if (!el) {
      return;
    }
    emitIfChanged(el.value);
  }, [elementRef, emitIfChanged]);

  // Native DOM listeners bypass React's internal `_valueTracker` suppression
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const el = elementRef.current;
    if (!el) {
      return;
    }

    let deferredFrame: number | null = null;
    const scheduleSync = () => {
      syncFromDom();
      if (deferredFrame !== null) {
        window.cancelAnimationFrame(deferredFrame);
      }
      deferredFrame = window.requestAnimationFrame(() => {
        deferredFrame = null;
        syncFromDom();
      });
    };

    el.addEventListener('input', syncFromDom);
    el.addEventListener('change', syncFromDom);
    el.addEventListener('compositionend', scheduleSync);
    el.addEventListener('textInput', scheduleSync);
    el.addEventListener('keyup', scheduleSync);

    return () => {
      el.removeEventListener('input', syncFromDom);
      el.removeEventListener('change', syncFromDom);
      el.removeEventListener('compositionend', scheduleSync);
      el.removeEventListener('textInput', scheduleSync);
      el.removeEventListener('keyup', scheduleSync);
      if (deferredFrame !== null) {
        window.cancelAnimationFrame(deferredFrame);
      }
    };
  }, [elementRef, enabled, syncFromDom]);

  // Focus-scoped lightweight sync catches silent DOM `.value` updates (e.g. mouse-clicking
  // a candidate word inside Google Input Tools' floating popup)
  useEffect(() => {
    if (isFocused) {
      syncFromDom();
      const intervalId = window.setInterval(syncFromDom, 100);
      return () => window.clearInterval(intervalId);
    }

    const t1 = window.setTimeout(syncFromDom, 50);
    const t2 = window.setTimeout(syncFromDom, 250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isFocused, syncFromDom]);

  return { emitIfChanged, syncFromDom };
}
