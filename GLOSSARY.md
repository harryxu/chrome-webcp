# WebCP

A Chrome extension for functional copying of selected content on web pages.

## Language

**Selection**:
The active DOM range(s) currently highlighted by the user on a web page.
_Avoid_: Highlight, chosen text

**Link**:
An `<a>` hyperlink element that intersects the **Selection** (excluding plain-text URLs not wrapped in an anchor element).
_Avoid_: URL, hyperlink, anchor

**Copy Action**:
A registered functional copy operation triggered by the user on a **Selection**.
_Avoid_: Command, handler, feature

**Plain Text Copy**:
Writing only `text/plain` content derived from the **Selection** to the clipboard, stripping rich-text formatting while preserving line breaks.
_Avoid_: Raw copy, unformatted copy
