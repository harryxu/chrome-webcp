import { beforeEach, describe, expect, it } from 'vitest';
import { COPY_ACTIONS, getCopyAction } from '../core/actions';

const BASE_URI = 'https://example.com/';

describe('COPY_ACTIONS registry', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.getSelection()!.removeAllRanges();
  });

  it('exposes copy-links and copy-plain-text actions', () => {
    expect(COPY_ACTIONS.map((a) => a.id)).toEqual(['copy-links', 'copy-plain-text']);
    expect(getCopyAction('copy-links')?.title).toBe('Copy All Links');
    expect(getCopyAction('copy-plain-text')?.title).toBe('Copy as Plain Text');
    expect(getCopyAction('unknown')).toBeUndefined();
  });

  it('copy-links returns error message on empty selection', () => {
    const action = getCopyAction('copy-links')!;
    expect(action.execute(window.getSelection()!, BASE_URI)).toEqual({
      ok: false,
      message: 'Please select some text first',
    });
  });

  it('copy-links formats singular and plural messages', () => {
    document.body.innerHTML = '<div id="d"><a href="https://one.com">One</a></div>';
    const d = document.getElementById('d')!;
    const selection = window.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(d);
    selection.addRange(range);

    const action = getCopyAction('copy-links')!;
    expect(action.execute(selection, BASE_URI)).toEqual({
      ok: true,
      text: 'https://one.com/',
      message: 'Copied 1 link',
    });

    document.body.innerHTML =
      '<div id="d"><a href="https://one.com">One</a> <a href="https://two.com">Two</a></div>';
    const d2 = document.getElementById('d')!;
    selection.removeAllRanges();
    const range2 = document.createRange();
    range2.selectNodeContents(d2);
    selection.addRange(range2);

    expect(action.execute(selection, BASE_URI)).toEqual({
      ok: true,
      text: 'https://one.com/\nhttps://two.com/',
      message: 'Copied 2 links',
    });
  });

  it('copy-links reports when selection has no links', () => {
    document.body.innerHTML = '<p id="p">Just plain text</p>';
    const p = document.getElementById('p')!;
    const selection = window.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(p);
    selection.addRange(range);

    const action = getCopyAction('copy-links')!;
    expect(action.execute(selection, BASE_URI)).toEqual({
      ok: false,
      message: 'No links found in selection',
    });
  });

  it('copy-plain-text returns trimmed text and success message', () => {
    document.body.innerHTML = '<p id="p">  <b>Bold</b> text  </p>';
    const p = document.getElementById('p')!;
    const selection = window.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(p);
    selection.addRange(range);

    const action = getCopyAction('copy-plain-text')!;
    expect(action.execute(selection, BASE_URI)).toEqual({
      ok: true,
      text: 'Bold text',
      message: 'Copied as plain text',
    });
  });
});
