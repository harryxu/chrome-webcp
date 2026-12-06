import { extractLinksFromSelection } from './extract-links';
import { extractPlainTextFromSelection } from './plain-text';
import type { CopyAction, CopyActionId } from './types';

export const COPY_ACTIONS: readonly CopyAction[] = [
  {
    id: 'copy-links',
    title: 'Copy All Links',
    execute(selection, baseURI) {
      if (selection.rangeCount === 0 || selection.isCollapsed) {
        return { ok: false, message: 'Please select some text first' };
      }

      const links = extractLinksFromSelection(selection, baseURI);
      if (links.length === 0) {
        return { ok: false, message: 'No links found in selection' };
      }

      const noun = links.length === 1 ? 'link' : 'links';
      return {
        ok: true,
        text: links.join('\n'),
        message: `Copied ${links.length} ${noun}`,
      };
    },
  },
  {
    id: 'copy-plain-text',
    title: 'Copy as Plain Text',
    execute(selection) {
      const text = extractPlainTextFromSelection(selection);
      if (!text) {
        return { ok: false, message: 'Please select some text first' };
      }

      return {
        ok: true,
        text,
        message: 'Copied as plain text',
      };
    },
  },
];

const ACTION_MAP = new Map<CopyActionId, CopyAction>(
  COPY_ACTIONS.map((action) => [action.id, action]),
);

export function getCopyAction(id: string): CopyAction | undefined {
  return ACTION_MAP.get(id as CopyActionId);
}
