const HOST_ID = 'webcp-toast-host';
const AUTO_DISMISS_MS = 2200;

let hideTimer: number | undefined;

function getOrCreateRoot(): ShadowRoot | null {
  const container = document.documentElement ?? document.body;
  if (!container) {
    return null;
  }

  let host = document.getElementById(HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    host.style.all = 'initial';
    container.appendChild(host);
  }

  return host.shadowRoot ?? host.attachShadow({ mode: 'open' });
}

export function showToast(message: string, variant: 'success' | 'error'): void {
  const shadow = getOrCreateRoot();
  if (!shadow) {
    return;
  }

  if (hideTimer !== undefined) {
    window.clearTimeout(hideTimer);
  }

  const accent = variant === 'success' ? '#22c55e' : '#ef4444';
  shadow.innerHTML = `
    <style>
      .toast {
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 14px;
        border-radius: 8px;
        background: rgba(24, 24, 27, 0.94);
        color: #fafafa;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        font-weight: 500;
        line-height: 1.4;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
        border: 1px solid rgba(255, 255, 255, 0.1);
        pointer-events: none;
        opacity: 1;
        transition: opacity 180ms ease;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 9999px;
        background: ${accent};
        flex-shrink: 0;
      }
      .toast.hiding {
        opacity: 0;
      }
    </style>
    <div class="toast" role="status" aria-live="polite">
      <span class="dot"></span>
      <span></span>
    </div>
  `;

  const textSpan = shadow.querySelector('.toast span:last-child');
  if (textSpan) {
    textSpan.textContent = message;
  }

  hideTimer = window.setTimeout(() => {
    const toastEl = shadow.querySelector('.toast');
    toastEl?.classList.add('hiding');
    window.setTimeout(() => {
      shadow.innerHTML = '';
    }, 200);
  }, AUTO_DISMISS_MS);
}
