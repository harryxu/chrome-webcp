import { getCopyAction } from '../core/actions';
import { writePlainTextToClipboard } from './clipboard';
import { showToast } from './toast';

export interface RunnerResponse {
  ok: boolean;
  skipped?: boolean;
  message: string;
}

async function executeAction(actionId: string, onlyIfSelected = false): Promise<RunnerResponse> {
  const action = getCopyAction(actionId);
  if (!action) {
    return { ok: false, message: `Unknown action: ${actionId}` };
  }

  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    if (onlyIfSelected) {
      return { ok: false, skipped: true, message: '' };
    }
    const message = 'Please select some text first';
    showToast(message, 'error');
    return { ok: false, message };
  }

  const result = action.execute(selection, document.baseURI);
  if (!result.ok || result.text === undefined) {
    showToast(result.message, 'error');
    return { ok: false, message: result.message };
  }

  const copied = await writePlainTextToClipboard(result.text);
  if (!copied) {
    const message = 'Failed to write to clipboard';
    showToast(message, 'error');
    return { ok: false, message };
  }

  showToast(result.message, 'success');
  return { ok: true, message: result.message };
}

(globalThis as Record<string, unknown>).__webcpExecute = executeAction;
