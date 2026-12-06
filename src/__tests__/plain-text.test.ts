import { beforeEach, describe, expect, it } from 'vitest';
import { extractPlainTextFromSelection } from '../core/plain-text';

describe('extractPlainTextFromSelection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.getSelection()!.removeAllRanges();
  });

  it('returns empty string when nothing is selected', () => {
    expect(extractPlainTextFromSelection(window.getSelection()!)).toBe('');
  });

  it('returns trimmed plain text and normalizes CRLF', () => {
    const fakeSelection = {
      rangeCount: 1,
      isCollapsed: false,
      toString: () => '  Line one\r\nLine two  \n',
    } as unknown as Selection;

    expect(extractPlainTextFromSelection(fakeSelection)).toBe('Line one\nLine two');
  });

  it('extracts text from DOM selection without HTML tags', () => {
    document.body.innerHTML = '<div id="d"><strong>Hello</strong> <em>world</em></div>';
    const div = document.getElementById('d')!;
    const selection = window.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(div);
    selection.addRange(range);

    expect(extractPlainTextFromSelection(selection)).toBe('Hello world');
  });
});
