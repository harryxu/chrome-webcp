/**
 * Extracts plain text from the active selection, preserving line breaks
 * while normalizing CRLF and trimming leading/trailing whitespace.
 */
export function extractPlainTextFromSelection(selection: Selection): string {
  if (selection.rangeCount === 0 || selection.isCollapsed) {
    return '';
  }

  return selection.toString().replace(/\r\n/g, '\n').trim();
}
