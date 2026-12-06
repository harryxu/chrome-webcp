# On-Demand Script Injection via activeTab

We use `activeTab`, `scripting`, and `contextMenus` permissions with `chrome.scripting.executeScript` to inject execution code on demand when the user triggers a Copy Action, rather than declaring persistent `<all_urls>` content scripts. This avoids idle memory/CPU overhead across tabs and prevents broad host-permission install warnings, at the cost of requiring a programmatic injection step per invocation and falling back to extension icon badges on restricted pages (`chrome://`, Chrome Web Store, PDF viewer).
