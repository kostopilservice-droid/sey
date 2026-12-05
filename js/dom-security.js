export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url, fallback = '#') {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return escapeHtml(trimmed);
  }
  return fallback;
}

export function sanitizeRichHtml(dirtyHtml) {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';
  const template = document.createElement('template');
  template.innerHTML = dirtyHtml;

  const allowedTags = new Set([
    'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S',
    'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE',
    'CODE', 'PRE', 'A', 'IMG', 'SPAN', 'DIV', 'HR'
  ]);
  const allowedAttrs = {
    A: new Set(['href', 'target', 'rel']),
    IMG: new Set(['src', 'alt', 'loading']),
    SPAN: new Set(['class']),
    DIV: new Set(['class']),
    P: new Set(['class']),
    H2: new Set(['class']),
    H3: new Set(['class']),
    UL: new Set(['class']),
    OL: new Set(['class']),
    LI: new Set(['class']),
    BLOCKQUOTE: new Set(['class']),
    CODE: new Set(['class']),
    PRE: new Set(['class'])
  };

  const walk = (node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName.toUpperCase();
        if (!allowedTags.has(tag)) {
          const text = document.createTextNode(child.textContent || '');
          child.replaceWith(text);
          continue;
        }

        for (const attr of Array.from(child.attributes)) {
          const attrName = attr.name.toLowerCase();
          const isAllowed = allowedAttrs[tag]?.has(attrName);
          if (!isAllowed || attrName.startsWith('on')) {
            child.removeAttribute(attr.name);
            continue;
          }

          if (attrName === 'href' || attrName === 'src') {
            const clean = safeUrl(attr.value, '');
            if (!clean) {
              child.removeAttribute(attr.name);
            } else {
              child.setAttribute(attr.name, attr.value.trim());
            }
          }
        }

        if (tag === 'A' && child.getAttribute('target') === '_blank') {
          child.setAttribute('rel', 'noopener noreferrer');
        }
        if (tag === 'IMG' && !child.getAttribute('loading')) {
          child.setAttribute('loading', 'lazy');
        }

        walk(child);
      }
    }
  };

  walk(template.content);
  return template.innerHTML;
}

if (typeof window !== 'undefined') {
  window.escapeHtml = escapeHtml;
  window.safeUrl = safeUrl;
  window.sanitizeRichHtml = sanitizeRichHtml;
}
