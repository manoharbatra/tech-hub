/**
 * Safe URL detection for user-entered content.
 *
 * The parser splits text into plain-text and URL segments. It never produces
 * markup: callers render segments as React text nodes and <a> elements, so
 * user content is never injected as HTML.
 */

export type ContentSegment =
  | { type: "text"; value: string }
  | { type: "url"; value: string; href: string };

export const DEFAULT_PROTOCOLS: readonly string[] = ["http:", "https:"];

// A candidate starts with http:// or https:// at a word boundary and runs to
// the next whitespace or character that cannot appear unescaped in a URL.
const CANDIDATE = /\bhttps?:\/\/[^\s<>"'`{}|\\^]+/gi;

// Punctuation that usually ends a sentence rather than the URL.
const TRAILING = /[.,;:!?*'"]+$/;

function trimTrailing(raw: string): string {
  let url = raw;
  for (;;) {
    const before = url;
    url = url.replace(TRAILING, "");
    // Drop a closing bracket only when it is unbalanced, so
    // "(see https://x.dev/a)" loses ")" but https://en.wikipedia.org/wiki/A_(b) keeps it.
    for (const [open, close] of [["(", ")"], ["[", "]"]] as const) {
      if (url.endsWith(close)) {
        const opens = url.split(open).length - 1;
        const closes = url.split(close).length - 1;
        if (closes > opens) url = url.slice(0, -1);
      }
    }
    if (url === before) return url;
  }
}

/** Returns a normalised href when `candidate` is a valid URL with an allowed protocol. */
export function toSafeHref(candidate: string, protocols: readonly string[] = DEFAULT_PROTOCOLS): string | null {
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }
  if (!protocols.includes(parsed.protocol.toLowerCase())) return null;
  const host = parsed.hostname;
  if (!host) return null;
  // Require a dotted host name (or localhost / an IP) so "https://foo" typos stay text.
  if (host !== "localhost" && !host.includes(".") && !host.startsWith("[")) return null;
  return parsed.href;
}

/**
 * Splits `content` into text and URL segments, preserving every character in
 * order: joining the segment values always gives back the original string.
 */
export function parseTextWithUrls(content: string, protocols: readonly string[] = DEFAULT_PROTOCOLS): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let text = "";
  let last = 0;
  for (const match of content.matchAll(CANDIDATE)) {
    const start = match.index ?? 0;
    const url = trimTrailing(match[0]);
    const href = url ? toSafeHref(url, protocols) : null;
    if (!href) continue;
    text += content.slice(last, start);
    if (text) segments.push({ type: "text", value: text });
    text = "";
    segments.push({ type: "url", value: url, href });
    last = start + url.length;
  }
  text += content.slice(last);
  if (text) segments.push({ type: "text", value: text });
  return segments;
}
