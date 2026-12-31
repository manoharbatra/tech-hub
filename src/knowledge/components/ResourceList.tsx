import { useEffect, useRef, useState, type DragEvent } from "react";
import type { KnowledgeResource } from "../types";
import { ResourceCard } from "./ResourceCard";

interface Props {
  resources: KnowledgeResource[];
  view: "list" | "grid";
  protocols: readonly string[];
  locationOf?: (r: KnowledgeResource) => string | undefined;
  shareUrlFor: (r: KnowledgeResource) => string;
  highlightedResourceId: string | null;
  /** When set, cards show a drag handle and can be reordered. */
  onReorder?: (orderedIds: string[], moved: KnowledgeResource, position: number) => void;
}

const move = (ids: string[], from: number, to: number) => {
  const next = [...ids];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};

export function ResourceList({ resources, view, protocols, locationOf, shareUrlFor, highlightedResourceId, onReorder }: Props) {
  /* Order shown while dragging; null when not dragging. */
  const [preview, setPreview] = useState<string[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  /* Only the card whose handle is pressed is draggable, so text in cards stays selectable. */
  const [armedId, setArmedId] = useState<string | null>(null);
  const dropped = useRef(false);

  useEffect(() => {
    const disarm = () => setArmedId(null);
    window.addEventListener("pointerup", disarm);
    return () => window.removeEventListener("pointerup", disarm);
  }, []);

  const byId = new Map(resources.map((r) => [r.id, r]));
  const ids = preview ?? resources.map((r) => r.id);
  const shown = ids.map((id) => byId.get(id)).filter((r): r is KnowledgeResource => !!r);

  const commit = (next: string[], movedId: string) => {
    const changed = next.some((id, i) => id !== resources[i]?.id);
    if (changed && onReorder) onReorder(next, byId.get(movedId)!, next.indexOf(movedId) + 1);
  };

  const dragProps = (r: KnowledgeResource) =>
    onReorder
      ? {
          draggable: armedId === r.id,
          onDragStart: (e: DragEvent<HTMLElement>) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", r.title);
            dropped.current = false;
            setDragId(r.id);
            setPreview(resources.map((x) => x.id));
          },
          onDragOver: (e: DragEvent<HTMLElement>) => {
            if (!dragId) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (r.id === dragId || !preview) return;
            const from = preview.indexOf(dragId);
            const to = preview.indexOf(r.id);
            // Move only once the pointer passes the target's midpoint, so cards don't flicker.
            const box = e.currentTarget.getBoundingClientRect();
            const sameRow = view === "grid" && Math.abs(box.top - (e.currentTarget.parentElement?.children[from]?.getBoundingClientRect().top ?? -1)) < 4;
            const past = sameRow
              ? to > from ? e.clientX > box.left + box.width / 2 : e.clientX < box.left + box.width / 2
              : to > from ? e.clientY > box.top + box.height / 2 : e.clientY < box.top + box.height / 2;
            if (past) setPreview(move(preview, from, to));
          },
          onDrop: (e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            if (preview && dragId) {
              dropped.current = true;
              commit(preview, dragId);
            }
          },
          onDragEnd: () => {
            // Dropped outside the list: put everything back.
            if (!dropped.current) setPreview(null);
            setDragId(null);
            setArmedId(null);
          },
        }
      : {};

  // Clear the preview once the saved order arrives (or the list changes).
  useEffect(() => {
    if (!dragId) setPreview(null);
  }, [resources, dragId]);

  const handleFor = (r: KnowledgeResource, index: number) =>
    onReorder
      ? {
          index,
          total: shown.length,
          onPointerDown: () => setArmedId(r.id),
          onMoveBy: (delta: number) => {
            const to = index + delta;
            if (to < 0 || to >= shown.length) return;
            commit(move(shown.map((x) => x.id), index, to), r.id);
          },
        }
      : undefined;

  return (
    <div className={`rlist rlist-${view}`}>
      {shown.map((r, i) => (
        <ResourceCard
          key={r.id}
          resource={r}
          location={locationOf?.(r)}
          protocols={protocols}
          shareUrl={shareUrlFor(r)}
          highlighted={r.id === highlightedResourceId}
          dragging={r.id === dragId}
          drag={dragProps(r)}
          handle={handleFor(r, i)}
        />
      ))}
    </div>
  );
}
