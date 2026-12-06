import { COPY_ACTIONS, getCopyAction } from '../core/actions';
import type { RunnerResponse } from '../content/runner';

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
  options: { frameId?: number; allFrames?: boolean; onlyIfSelected?: boolean } = {},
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
    func: (id: string, onlyIfSelected: boolean) => {
      const fn = (globalThis as Record<string, unknown>).__webcpExecute as
        | ((actionId: string, onlyIfSelected: boolean) => Promise<RunnerResponse>)
        | undefined;
      return fn ? fn(id, onlyIfSelected) : { ok: false, message: 'Runner unavailable' };
    },
    args: [actionId, Boolean(options.onlyIfSelected)],
  });

  return results
    .map((entry) => entry.result as RunnerResponse | undefined)
    .filter((res): res is RunnerResponse => Boolean(res));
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

chrome.commands.onCommand.addListener(async (command) => {
  const action = getCopyAction(command);
  if (!action) {
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (typeof tab?.id !== 'number') {
    return;
  }

  try {
    const responses = await injectAndRun(tab.id, action.id, {
      allFrames: true,
      onlyIfSelected: true,
    });

    const allSkipped = responses.length > 0 && responses.every((r) => r.skipped);
    if (allSkipped) {
      await injectAndRun(tab.id, action.id, {
        allFrames: false,
        onlyIfSelected: false,
      });
    }
  } catch {
    showBadgeFallback(tab.id, '!', '#ef4444');
  }
});
