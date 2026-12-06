const BLOCKED_PROTOCOLS = new Set(['javascript:']);

function resolveHref(rawHref: string | null, baseURI: string): string | null {
  const trimmed = rawHref?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed, baseURI);
    if (BLOCKED_PROTOCOLS.has(url.protocol.toLowerCase())) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function getClosestAnchor(node: Node): HTMLAnchorElement | null {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return element ? (element.closest('a') as HTMLAnchorElement | null) : null;
}

function collectAnchorsFromRange(range: Range): HTMLAnchorElement[] {
  const anchors: HTMLAnchorElement[] = [];
  const seenNodes = new Set<HTMLAnchorElement>();

  const addIfUnique = (anchor: HTMLAnchorElement) => {
    if (!seenNodes.has(anchor)) {
      seenNodes.add(anchor);
      anchors.push(anchor);
    }
  };

  // Handle selections contained entirely within a single <a> element.
  const ancestorAnchor = getClosestAnchor(range.commonAncestorContainer);
  if (ancestorAnchor) {
    addIfUnique(ancestorAnchor);
    return anchors;
  }

  const root =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as Element)
      : range.commonAncestorContainer.parentElement;

  if (!root) {
    return anchors;
  }

  for (const anchor of root.querySelectorAll('a')) {
    if (range.intersectsNode(anchor)) {
      addIfUnique(anchor as HTMLAnchorElement);
    }
  }

  return anchors;
}

/**
 * Extracts unique, resolved URLs from <a> elements intersecting the selection,
 * preserving first-seen document order and filtering empty or javascript: hrefs.
 */
export function extractLinksFromSelection(selection: Selection, baseURI: string): string[] {
  if (selection.rangeCount === 0 || selection.isCollapsed) {
    return [];
  }

  const seenUrls = new Set<string>();
  const result: string[] = [];

  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i);
    if (range.collapsed) {
      continue;
    }

    for (const anchor of collectAnchorsFromRange(range)) {
      const resolved = resolveHref(anchor.getAttribute('href'), baseURI);
      if (resolved && !seenUrls.has(resolved)) {
        seenUrls.add(resolved);
        result.push(resolved);
      }
    }
  }

  return result;
}
