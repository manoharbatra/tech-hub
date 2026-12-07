import { useEffect, useRef, type HTMLAttributes } from "react";
import type { KnowledgeResource } from "../types";
import { LinkifiedContent } from "./LinkifiedContent";

interface Props {
  resource: KnowledgeResource;
  /** "Category › Subcategory", shown when the list spans several areas. */
  location?: string;
  protocols: readonly string[];
  onEdit: () => void;
  onDelete: () => void;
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
export function ResourceCard({ resource, location, protocols, onEdit, onDelete, drag, dragging, handle }: Props) {
  const handleRef = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef(false);
  // Keep keyboard focus on the handle after an arrow-key move re-renders the list.
  useEffect(() => {
    if (focusAfterMove.current) {
      focusAfterMove.current = false;
      handleRef.current?.focus();
    }
  });
  const edited = resource.updatedAt && resource.updatedAt !== resource.createdAt;
  const when = edited ? resource.updatedAt : resource.createdAt;
  return (
    <article
      className={`rcard${handle ? " rcard-dnd" : ""}${dragging ? " is-dragging" : ""}`}
      aria-labelledby={`r-${resource.id}`}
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
          <button type="button" className="sm" onClick={onEdit} aria-label={`Edit ${resource.title}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>Edit
          </button>
          <button type="button" className="sm danger" onClick={onDelete} aria-label={`Delete ${resource.title}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg>Delete
          </button>
        </div>
      </header>
      <LinkifiedContent content={resource.content} protocols={protocols} className="rcard-body" />
      {(when || resource.owner) && (
        <footer className="rcard-foot">
          {resource.owner && <span className="rcard-owner">Owner: <b>{resource.owner}</b></span>}
          {when && (
            <span>
              {edited ? "Updated" : "Added"} <time dateTime={when}>{fmt(when)}</time>
            </span>
          )}
        </footer>
      )}
    </article>
  );
}
