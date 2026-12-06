import { beforeEach, describe, expect, it } from 'vitest';
import { extractLinksFromSelection } from '../core/extract-links';

const BASE_URI = 'https://example.com/docs/intro';

function selectNodes(startNode: Node, startOffset: number, endNode: Node, endOffset: number): Selection {
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  selection.addRange(range);
  return selection;
}

describe('extractLinksFromSelection', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    window.getSelection()!.removeAllRanges();
  });

  it('returns empty array when nothing is selected', () => {
    const selection = window.getSelection()!;
    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([]);
  });

  it('returns empty array when selection is collapsed', () => {
    document.body.innerHTML = '<p id="p"><a href="https://a.com">Link</a></p>';
    const text = document.querySelector('a')!.firstChild!;
    const selection = selectNodes(text, 1, text, 1);
    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([]);
  });

  it('extracts intersecting <a> links and resolves relative URLs', () => {
    document.body.innerHTML = `
      <div id="c">
        <a id="a1" href="https://external.dev/path">External</a>
        <span> and </span>
        <a id="a2" href="/guide">Relative Root</a>
        <span> and </span>
        <a id="a3" href="next.html">Relative Sibling</a>
      </div>
    `;
    const container = document.getElementById('c')!;
    const selection = selectNodes(container, 0, container, container.childNodes.length);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([
      'https://external.dev/path',
      'https://example.com/guide',
      'https://example.com/docs/next.html',
    ]);
  });

  it('deduplicates URLs while preserving first-seen order', () => {
    document.body.innerHTML = `
      <div id="c">
        <a href="https://a.com">First</a>
        <a href="https://b.com">Second</a>
        <a href="https://a.com">Duplicate</a>
      </div>
    `;
    const container = document.getElementById('c')!;
    const selection = selectNodes(container, 0, container, container.childNodes.length);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([
      'https://a.com/',
      'https://b.com/',
    ]);
  });

  it('filters empty and javascript: hrefs while keeping mailto: and tel:', () => {
    document.body.innerHTML = `
      <div id="c">
        <a>No href</a>
        <a href="">Empty href</a>
        <a href="javascript:void(0)">JS link</a>
        <a href="JAVASCRIPT:alert(1)">Upper JS link</a>
        <a href="mailto:hi@example.com">Email</a>
        <a href="tel:+1234567890">Phone</a>
      </div>
    `;
    const container = document.getElementById('c')!;
    const selection = selectNodes(container, 0, container, container.childNodes.length);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([
      'mailto:hi@example.com',
      'tel:+1234567890',
    ]);
  });

  it('ignores plain-text URLs that are not inside <a> elements', () => {
    document.body.innerHTML = `
      <p id="p">Visit https://plain-text-url.com or <a href="https://real-link.com">click here</a>.</p>
    `;
    const p = document.getElementById('p')!;
    const selection = selectNodes(p, 0, p, p.childNodes.length);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual(['https://real-link.com/']);
  });

  it('extracts link when selection is partially inside a single <a> element', () => {
    document.body.innerHTML = `<p><a href="https://partial.example.com">Click this link</a></p>`;
    const text = document.querySelector('a')!.firstChild!;
    const selection = selectNodes(text, 2, text, 8);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual(['https://partial.example.com/']);
  });

  it('excludes <a> elements outside the selection range', () => {
    document.body.innerHTML = `
      <div id="c">
        <a id="before" href="https://before.com">Before</a>
        <span id="mid">middle text</span>
        <a id="after" href="https://after.com">After</a>
      </div>
    `;
    const mid = document.getElementById('mid')!.firstChild!;
    const selection = selectNodes(mid, 0, mid, 6);

    expect(extractLinksFromSelection(selection, BASE_URI)).toEqual([]);
  });
});
