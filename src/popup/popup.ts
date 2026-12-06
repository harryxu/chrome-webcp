import { COPY_ACTIONS } from '../core/actions';
import { writePlainTextToClipboard } from '../content/clipboard';
import type { RunnerResponse } from '../content/runner';

async function getShortcutMap(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  try {
    const commands = await chrome.commands.getAll();
    for (const cmd of commands) {
      if (cmd.name && cmd.shortcut) {
        map.set(cmd.name, cmd.shortcut);
      }
    }
  } catch {
    // Ignore if commands API is unavailable.
  }
  return map;
}

async function renderMenu(): Promise<void> {
  const menu = document.getElementById('menu');
  if (!menu) {
    return;
  }

  const shortcuts = await getShortcutMap();

  for (const action of COPY_ACTIONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'item';
    button.setAttribute('role', 'menuitem');

    const label = document.createElement('span');
    label.textContent = action.title;
    button.appendChild(label);

    const shortcutText = shortcuts.get(action.id);
    if (shortcutText) {
      const shortcut = document.createElement('span');
      shortcut.className = 'shortcut';
      shortcut.textContent = shortcutText;
      button.appendChild(shortcut);
    }

    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const result = (await chrome.runtime.sendMessage({
          type: 'extract-action',
          actionId: action.id,
        })) as RunnerResponse | undefined;

        if (result?.ok && result.text !== undefined) {
          const copied = await writePlainTextToClipboard(result.text);
          await chrome.runtime.sendMessage({
            type: 'show-toast',
            message: copied ? result.message : 'Failed to write to clipboard',
            variant: copied ? 'success' : 'error',
          });
        }
      } finally {
        window.close();
      }
    });

    menu.appendChild(button);
  }
}

void renderMenu();
