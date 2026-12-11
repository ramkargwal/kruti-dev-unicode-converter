export type PasteOutcome =
  | { status: 'pasted'; text: string; html?: string }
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

async function readRichClipboardItems(
  includeHtml: boolean,
): Promise<{ text: string; html?: string } | null> {
  const items = await navigator.clipboard.read();
  let plainText = '';
  let htmlText: string | undefined;

  for (const item of items) {
    if (includeHtml && !htmlText && item.types.includes('text/html')) {
      const htmlBlob = await item.getType('text/html');
      const rawHtml = await htmlBlob.text();
      if (rawHtml.length > 0) {
        htmlText = rawHtml;
      }
    }
    if (!plainText && item.types.includes('text/plain')) {
      const plainBlob = await item.getType('text/plain');
      const rawPlain = await plainBlob.text();
      if (rawPlain.length > 0) {
        plainText = rawPlain;
      }
    }
  }

  if (plainText.length > 0 || (includeHtml && htmlText && htmlText.length > 0)) {
    return { text: plainText, html: htmlText };
  }
  return null;
}

export async function readClipboardText(options?: { preferHtml?: boolean }): Promise<PasteOutcome> {
  const preferHtml = Boolean(options?.preferHtml);
  let apiSucceeded = false;

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    if (preferHtml && typeof navigator.clipboard.read === 'function') {
      try {
        const rich = await readRichClipboardItems(true);
        apiSucceeded = true;
        if (rich) {
          return { status: 'pasted', text: rich.text, html: rich.html };
        }
      } catch {
        // Blocked or unsupported — fall back to readText below
      }
    }

    if (!apiSucceeded && typeof navigator.clipboard.readText === 'function') {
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
        const rich = await readRichClipboardItems(preferHtml);
        apiSucceeded = true;
        if (rich) {
          return { status: 'pasted', text: rich.text, html: rich.html };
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

function tryExecCommandRichCopy(plainText: string, html: string): boolean {
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }

  const probe = document.createElement('textarea');
  probe.setAttribute('aria-hidden', 'true');
  probe.setAttribute('readonly', '');
  probe.value = plainText;
  probe.className = 'fixed -top-[9999px] -left-[9999px] opacity-0 pointer-events-none';
  document.body.appendChild(probe);

  let intercepted = false;
  const onCopy = (event: ClipboardEvent) => {
    if (!event.clipboardData) {
      return;
    }
    event.preventDefault();
    event.clipboardData.setData('text/plain', plainText);
    event.clipboardData.setData('text/html', html);
    intercepted = true;
  };

  const previouslyFocused =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  document.addEventListener('copy', onCopy, { once: true });
  try {
    probe.focus({ preventScroll: true });
    probe.select();
    const ok = document.execCommand('copy');
    return ok && intercepted;
  } catch {
    return false;
  } finally {
    document.removeEventListener('copy', onCopy);
    probe.remove();
    if (previouslyFocused && previouslyFocused.isConnected) {
      previouslyFocused.focus({ preventScroll: true });
    }
  }
}

export async function copyRichTextToClipboard(
  plainText: string,
  html: string,
): Promise<boolean> {
  if (!plainText) {
    return false;
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    } catch {
      // Blocked by iframe/browser policy — fall through to copy-event execCommand fallback
    }
  }

  if (tryExecCommandRichCopy(plainText, html)) {
    return true;
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(plainText);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}
