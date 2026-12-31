import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import type { KnowledgeResource } from "../types";
import { LinkifiedContent } from "./LinkifiedContent";

interface Props {
  resource: KnowledgeResource;
  /** "Category › Subcategory", shown when the list spans several areas. */
  location?: string;
  protocols: readonly string[];
  shareUrl: string;
  highlighted: boolean;
  /** Drag-and-drop handlers for the card (subcategory view only). */
  drag?: HTMLAttributes<HTMLElement> & { draggable?: boolean };
  dragging?: boolean;
  /** Present when the card can be reordered. */
  handle?: { index: number; total: number; onPointerDown: () => void; onMoveBy: (delta: number) => void };
}

const fmt = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

/** Expanded card: the title and the complete content, readable in place. */
export function ResourceCard({ resource, location, protocols, shareUrl, highlighted, drag, dragging, handle }: Props) {
  const handleRef = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef(false);
  const shareMenuRef = useRef<HTMLDetailsElement>(null);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const closeShareMenu = () => {
    if (shareMenuRef.current) shareMenuRef.current.open = false;
    setShareMenuOpen(false);
  };
  // Keep keyboard focus on the handle after an arrow-key move re-renders the list.
  useEffect(() => {
    if (focusAfterMove.current) {
      focusAfterMove.current = false;
      handleRef.current?.focus();
    }
  });
  useEffect(() => {
    if (!shareMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const menu = shareMenuRef.current;
      if (menu && event.target instanceof Node && !menu.contains(event.target)) closeShareMenu();
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [shareMenuOpen]);
  const edited = resource.updatedAt && resource.updatedAt !== resource.createdAt;
  const when = edited ? resource.updatedAt : resource.createdAt;
  const shareText = [resource.title, location].filter(Boolean).join(" · ");
  const whatsAppUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  return (
    <article
      id={`resource-${resource.id}`}
      className={`rcard${handle ? " rcard-dnd" : ""}${dragging ? " is-dragging" : ""}${highlighted ? " rcard-shared" : ""}`}
      aria-labelledby={`r-${resource.id}`}
      tabIndex={highlighted ? -1 : undefined}
      {...drag}
    >
      {handle && (
        <button
          ref={handleRef}
          type="button"
          className="drag-handle"
          aria-label={`Reorder ${resource.title}, position ${handle.index + 1} of ${handle.total}. Drag, or use the up and down arrow keys.`}
          title="Drag to reorder"
          onPointerDown={handle.onPointerDown}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              focusAfterMove.current = true;
              handle.onMoveBy(e.key === "ArrowUp" ? -1 : 1);
            }
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="9" cy="6" r="1.2" /><circle cx="15" cy="6" r="1.2" /><circle cx="9" cy="12" r="1.2" />
            <circle cx="15" cy="12" r="1.2" /><circle cx="9" cy="18" r="1.2" /><circle cx="15" cy="18" r="1.2" />
          </svg>
        </button>
      )}
      <header className="rcard-head">
        <div>
          {location && <p className="rcard-loc">{location}</p>}
          <h3 id={`r-${resource.id}`}>{resource.title}</h3>
        </div>
        <div className="rcard-actions">
          <details
            ref={shareMenuRef}
            className="share-menu"
            onToggle={(event) => {
              setShareMenuOpen(event.currentTarget.open);
              if (event.currentTarget.open) setShareStatus("");
            }}
          >
            <summary className="icon-btn share-trigger" aria-label={`Share ${resource.title}`} title="Share">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2" /><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /></svg>
            </summary>
            <div className="share-options">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    setShareStatus("Link copied");
                  } catch {
                    setShareStatus("Copy was blocked. Try WhatsApp, LinkedIn, or another sharing option.");
                  } finally {
                    closeShareMenu();
                  }
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>
                {shareStatus === "Link copied" ? "Link copied" : "Copy link"}
              </button>
              <a href={whatsAppUrl} target="_blank" rel="noopener noreferrer" onClick={closeShareMenu}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.6a8 8 0 0 1-11.9 7L4 20l1.3-4.1A8 8 0 1 1 20 11.6Z" /><path d="M9.1 8.5c.3-.5 1-.5 1.3-.1l1 1.3c.3.4.2.9-.1 1.2l-.5.5c.5 1 1.3 1.7 2.3 2.2l.5-.6c.3-.3.8-.4 1.2-.1l1.3.9c.4.3.4 1 0 1.3-.6.6-1.5.8-2.3.5-2.8-1-4.7-2.9-5.7-5.7-.3-.8-.1-1.7.5-2.3Z" /></svg>
                Share on WhatsApp
              </a>
              <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" onClick={closeShareMenu}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 10v6M8 8v.01M11.5 16v-3.1a2.1 2.1 0 0 1 4.2 0V16M11.5 11v5" /></svg>
                Share on LinkedIn
              </a>
              {typeof navigator.share === "function" && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const result = navigator.share({ title: resource.title, text: shareText, url: shareUrl });
                      closeShareMenu();
                      await result;
                    } catch (error) {
                      closeShareMenu();
                      if (!(error instanceof DOMException && error.name === "AbortError")) {
                        setShareStatus("Could not open the share sheet.");
                      }
                    }
                  }}
                >
                  More sharing options
                </button>
              )}
            </div>
          </details>
        </div>
      </header>
      {shareStatus && <p className="share-feedback" role="status">{shareStatus}</p>}
      <LinkifiedContent content={resource.content} protocols={protocols} className="rcard-body" />
      {when && (
        <footer className="rcard-foot">
          {edited ? "Updated" : "Added"} <time dateTime={when}>{fmt(when)}</time>
        </footer>
      )}
    </article>
  );
}
