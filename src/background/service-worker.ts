import { COPY_ACTIONS, getCopyAction } from '../core/actions';
import type { ExecuteOptions, RunnerResponse } from '../content/runner';

const ROOT_MENU_ID = 'webcp-root';
const BADGE_CLEAR_MS = 2500;

function showBadgeFallback(tabId: number, text: string, color: string): void {
  void chrome.action.setBadgeBackgroundColor({ tabId, color });
  void chrome.action.setBadgeText({ tabId, text });
  setTimeout(() => {
    void chrome.action.setBadgeText({ tabId, text: '' });
  }, BADGE_CLEAR_MS);
}

async function injectAndRun(
  tabId: number,
  actionId: string,
  options: { frameId?: number; allFrames?: boolean } & ExecuteOptions = {},
): Promise<RunnerResponse[]> {
  const target: chrome.scripting.InjectionTarget =
    typeof options.frameId === 'number'
      ? { tabId, frameIds: [options.frameId] }
      : { tabId, allFrames: Boolean(options.allFrames) };

  await chrome.scripting.executeScript({
    target,
    files: ['runner.js'],
  });

  const results = await chrome.scripting.executeScript({
    target,
    func: (id: string, execOptions: ExecuteOptions) => {
      const fn = (globalThis as Record<string, unknown>).__webcpExecute as
        | ((actionId: string, opts: ExecuteOptions) => Promise<RunnerResponse>)
        | undefined;
      return fn ? fn(id, execOptions) : { ok: false, message: 'Runner unavailable' };
    },
    args: [
      actionId,
      {
        onlyIfSelected: Boolean(options.onlyIfSelected),
        skipClipboard: Boolean(options.skipClipboard),
      },
    ],
  });

  return results
    .map((entry) => entry.result as RunnerResponse | undefined)
    .filter((res): res is RunnerResponse => Boolean(res));
}

async function showToastInActiveTab(
  message: string,
  variant: 'success' | 'error',
): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (typeof tab?.id !== 'number') {
    return;
  }

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: false },
      files: ['runner.js'],
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: false },
      func: (msg: string, v: 'success' | 'error') => {
        const fn = (globalThis as Record<string, unknown>).__webcpShowToast as
          | ((message: string, variant: 'success' | 'error') => void)
          | undefined;
        fn?.(msg, v);
      },
      args: [message, variant],
    });
  } catch {
    showBadgeFallback(tab.id, variant === 'success' ? 'OK' : '!', variant === 'success' ? '#22c55e' : '#ef4444');
  }
}

function registerContextMenus(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: ROOT_MENU_ID,
      title: 'WebCP',
      contexts: ['selection'],
    });

    for (const action of COPY_ACTIONS) {
      chrome.contextMenus.create({
        id: action.id,
        parentId: ROOT_MENU_ID,
        title: action.title,
        contexts: ['selection'],
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenus();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const action = getCopyAction(String(info.menuItemId));
  if (!action || typeof tab?.id !== 'number') {
    return;
  }

  try {
    await injectAndRun(tab.id, action.id, {
      frameId: typeof info.frameId === 'number' ? info.frameId : undefined,
      onlyIfSelected: false,
    });
  } catch {
    showBadgeFallback(tab.id, '!', '#ef4444');
  }
});

async function executeInActiveTab(
  actionId: string,
  skipClipboard = false,
): Promise<RunnerResponse> {
  const action = getCopyAction(actionId);
  if (!action) {
    return { ok: false, message: `Unknown action: ${actionId}` };
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (typeof tab?.id !== 'number') {
    return { ok: false, message: 'No active tab' };
  }

  try {
    const responses = await injectAndRun(tab.id, action.id, {
      allFrames: true,
      onlyIfSelected: true,
      skipClipboard,
    });

    const activeResponse = responses.find((r) => !r.skipped);
    if (activeResponse) {
      return activeResponse;
    }

    const fallbackResponses = await injectAndRun(tab.id, action.id, {
      allFrames: false,
      onlyIfSelected: false,
      skipClipboard,
    });
    return fallbackResponses[0] ?? { ok: false, message: 'Please select some text first' };
  } catch {
    showBadgeFallback(tab.id, '!', '#ef4444');
    return { ok: false, message: 'Unsupported page' };
  }
}

chrome.commands.onCommand.addListener((command) => {
  void executeInActiveTab(command, false);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'extract-action' && typeof message.actionId === 'string') {
    void executeInActiveTab(message.actionId, true).then(sendResponse);
    return true;
  }

  if (
    message?.type === 'show-toast' &&
    typeof message.message === 'string' &&
    (message.variant === 'success' || message.variant === 'error')
  ) {
    void showToastInActiveTab(message.message, message.variant).finally(() =>
      sendResponse({ ok: true }),
    );
    return true;
  }

  return false;
});
