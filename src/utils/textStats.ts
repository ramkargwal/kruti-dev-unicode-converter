export interface TextStats {
  readonly words: number;
  readonly chars: number;
  readonly charsNoSpaces: number;
  readonly lines: number;
}

function isWhitespaceCode(code: number): boolean {
  return (
    code === 32 || // space
    code === 9 || // \t
    code === 10 || // \n
    code === 13 || // \r
    code === 12 || // \f
    code === 11 || // \v
    code === 160 || // NBSP
    code === 0x200b // zero-width space
  );
}

/**
 * Computes word, character (with and without spaces), and line counts
 * in a single O(n) pass with zero intermediate array allocations.
 */
export function computeTextStats(text: string): TextStats {
  if (!text) {
    return { words: 0, chars: 0, charsNoSpaces: 0, lines: 0 };
  }

  let words = 0;
  let chars = 0;
  let charsNoSpaces = 0;
  let lines = 1;
  let inWord = false;

  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);

    if (code === 13) {
      // Treat CRLF as a single line break and standalone CR as a line break
      if (i + 1 < text.length && text.charCodeAt(i + 1) === 10) {
        continue;
      }
      lines++;
      chars++;
      inWord = false;
      continue;
    }

    chars++;

    if (code === 10) {
      lines++;
      inWord = false;
      continue;
    }

    if (isWhitespaceCode(code)) {
      inWord = false;
    } else {
      charsNoSpaces++;
      if (!inWord) {
        words++;
        inWord = true;
      }
    }
  }

  return { words, chars, charsNoSpaces, lines };
}
