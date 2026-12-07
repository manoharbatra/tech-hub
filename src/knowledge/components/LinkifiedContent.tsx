import { Fragment, useMemo } from "react";
import { DEFAULT_PROTOCOLS, parseTextWithUrls } from "../linkify";

interface Props {
  content: string;
  /** Protocols that may become links; defaults to http: and https:. */
  protocols?: readonly string[];
  className?: string;
}

/**
 * Renders user content with every valid web URL as a link. Text is rendered
 * as React text nodes (never as HTML); line breaks and spacing are preserved
 * with `white-space: pre-wrap` in CSS.
 */
export function LinkifiedContent({ content, protocols = DEFAULT_PROTOCOLS, className = "" }: Props) {
  const segments = useMemo(() => parseTextWithUrls(content, protocols), [content, protocols]);
  return (
    <div className={`linkified ${className}`.trim()}>
      {segments.map((s, i) =>
        s.type === "url" ? (
          <a key={i} href={s.href} target="_blank" rel="noopener noreferrer">
            {s.value}
          </a>
        ) : (
          <Fragment key={i}>{s.value}</Fragment>
        ),
      )}
    </div>
  );
}
