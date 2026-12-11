export type PasteOutcome =
  | { status: 'pasted'; text: string }
  | { status: 'empty' }
  | { status: 'blocked' };

function tryExecCommandPaste(): string | null {
  if (typeof document === 'undefined' || !document.body) {
    return null;
  }

  const probe = document.createElement('textarea');
  probe.setAttribute('aria-hidden', 'true');
  probe.className = 'fixed -top-[9999px] -left-[9999px] opacity-0 pointer-events-none';
  document.body.appendChild(probe);

  try {
    probe.focus({ preventScroll: true });
    const ok = document.execCommand('paste');
    if (ok && probe.value.length > 0) {
      return probe.value;
    }
    return null;
  } catch {
    return null;
  } finally {
    probe.remove();
  }
}

export async function readClipboardText(): Promise<PasteOutcome> {
  let apiSucceeded = false;

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    if (typeof navigator.clipboard.readText === 'function') {
      try {
        const text = await navigator.clipboard.readText();
        apiSucceeded = true;
        if (text.length > 0) {
          return { status: 'pasted', text };
        }
      } catch {
        // Blocked by browser/iframe permissions policy — try fallbacks below
      }
    }

    if (!apiSucceeded && typeof navigator.clipboard.read === 'function') {
      try {
        const items = await navigator.clipboard.read();
        apiSucceeded = true;
        for (const item of items) {
          if (item.types.includes('text/plain')) {
            const blob = await item.getType('text/plain');
            const text = await blob.text();
            if (text.length > 0) {
              return { status: 'pasted', text };
            }
          }
        }
      } catch {
        // Blocked — try execCommand fallback below
      }
    }
  }

  if (apiSucceeded) {
    return { status: 'empty' };
  }

  const legacyText = tryExecCommandPaste();
  if (legacyText !== null) {
    return { status: 'pasted', text: legacyText };
  }

  return { status: 'blocked' };
}

export function getPasteShortcutLabel(): string {
  if (typeof navigator === 'undefined') {
    return 'Ctrl+V';
  }
  const platform = (navigator.platform || navigator.userAgent || '').toLowerCase();
  return /mac|iphone|ipad|ipod/.test(platform) ? '⌘V' : 'Ctrl+V';
}
