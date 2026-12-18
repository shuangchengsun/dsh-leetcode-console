/**
 * LeetCode's translated statement is HTML authored by a third party. Render it
 * through a small allowlist: no scripts, event handlers, inline styles, frames
 * or forms survive. Links open outside the app; images are loaded lazily.
 */

const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'SPAN', 'BR', 'HR',
  'STRONG', 'B', 'EM', 'I', 'U', 'S', 'DEL', 'INS', 'SUP', 'SUB', 'KBD', 'SAMP', 'VAR',
  'BLOCKQUOTE', 'PRE', 'CODE',
  'UL', 'OL', 'LI',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD',
  'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'DETAILS', 'SUMMARY',
  'DL', 'DT', 'DD',
])

const DROPPED_TAGS = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLE', 'TEMPLATE',
  'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'OPTION', 'LINK', 'META', 'BASE',
  'SVG', 'MATH', 'NOSCRIPT', 'AUDIO', 'VIDEO', 'SOURCE', 'TRACK', 'CANVAS', 'DIALOG',
])

function normalizeUrl(raw: string | null): string | null {
  if (raw === null) return null
  const value = raw.trim()
  if (value === '') return null
  if (value.startsWith('//')) return `https:${value}`
  if (value.startsWith('/')) return `https://leetcode.cn${value}`
  try {
    const url = new URL(value, 'https://leetcode.cn')
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    return null
  }
  return null
}

function sanitizeAttributes(element: Element, tag: string): void {
  for (const attribute of Array.from(element.attributes)) {
    const name = attribute.name.toLowerCase()
    let keep = name === 'title'
    if (tag === 'A' && name === 'href') keep = true
    if (tag === 'IMG' && (name === 'src' || name === 'alt' || name === 'width' || name === 'height')) keep = true
    if (!keep) element.removeAttribute(attribute.name)
  }

  if (tag === 'A') {
    const href = normalizeUrl(element.getAttribute('href'))
    if (href === null) element.removeAttribute('href')
    else {
      element.setAttribute('href', href)
      element.setAttribute('target', '_blank')
      element.setAttribute('rel', 'noopener noreferrer nofollow')
    }
  }

  if (tag === 'IMG') {
    const src = normalizeUrl(element.getAttribute('src'))
    if (src === null) {
      element.remove()
      return
    }
    element.setAttribute('src', src)
    element.setAttribute('loading', 'lazy')
    element.setAttribute('referrerpolicy', 'no-referrer')
    element.setAttribute('decoding', 'async')
  }
}

function sanitizeChildren(parent: Node): void {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === 8) {
      parent.removeChild(child)
      continue
    }
    if (child.nodeType !== 1) continue
    const element = child as Element
    const tag = element.tagName.toUpperCase()
    if (DROPPED_TAGS.has(tag)) {
      parent.removeChild(element)
      continue
    }
    sanitizeChildren(element)
    if (!ALLOWED_TAGS.has(tag)) {
      // Unknown formatting wrappers are unwrapped, not thrown away.
      while (element.firstChild !== null) parent.insertBefore(element.firstChild, element)
      parent.removeChild(element)
      continue
    }
    sanitizeAttributes(element, tag)
  }
}

export function sanitizeLeetcodeHtml(html: string): string {
  if (typeof html !== 'string' || html.trim() === '') return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  sanitizeChildren(doc.body)
  return doc.body.innerHTML
}
