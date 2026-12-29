const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'DIV',
  'SPAN',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'STRIKE',
  'DEL',
  'SUB',
  'SUP',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'A',
  'IMG',
  'TABLE',
  'THEAD',
  'TBODY',
  'TFOOT',
  'TR',
  'TH',
  'TD',
  'HR',
  'PRE',
  'CODE',
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  A: new Set(['href', 'title', 'target', 'rel']),
  IMG: new Set(['src', 'alt', 'width', 'height']),
  TD: new Set(['colspan', 'rowspan', 'align']),
  TH: new Set(['colspan', 'rowspan', 'align']),
};

function isSafeUrl(url: string, allowDataImage = false): boolean {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mailto:')) {
    return true;
  }
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return true;
  }
  if (allowDataImage && trimmed.startsWith('data:image/')) {
    return !trimmed.startsWith('data:image/svg+xml');
  }
  return false;
}

export function sanitizeHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const cleanNode = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        continue;
      }

      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();

        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
          el.remove();
          continue;
        }

        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap unknown tags while preserving inner text/safe elements
          cleanNode(el);
          const parent = el.parentNode;
          if (parent) {
            while (el.firstChild) {
              parent.insertBefore(el.firstChild, el);
            }
            el.remove();
          }
          continue;
        }

        const allowed = ALLOWED_ATTRS[tag];
        const attrs = Array.from(el.attributes);
        for (const attr of attrs) {
          const name = attr.name.toLowerCase();

          // Keep safe text-align style only
          if (name === 'style') {
            const match = attr.value.match(/text-align\s*:\s*(left|right|center|justify)/i);
            if (match) {
              el.setAttribute('style', `text-align: ${match[1].toLowerCase()}`);
            } else {
              el.removeAttribute('style');
            }
            continue;
          }

          if (name === 'dir') {
            const dirVal = attr.value.toLowerCase();
            if (dirVal === 'rtl' || dirVal === 'ltr') {
              el.setAttribute('dir', dirVal);
            } else {
              el.removeAttribute('dir');
            }
            continue;
          }

          if (!allowed || !allowed.has(name)) {
            el.removeAttribute(attr.name);
            continue;
          }

          if (tag === 'A' && name === 'href' && !isSafeUrl(attr.value, false)) {
            el.removeAttribute('href');
          }
          if (tag === 'IMG' && name === 'src' && !isSafeUrl(attr.value, true)) {
            el.remove();
            break;
          }
        }

        if (tag === 'A' && el.hasAttribute('href')) {
          el.setAttribute('rel', 'noopener noreferrer');
          el.setAttribute('target', '_blank');
        }

        cleanNode(el);
      }
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}
