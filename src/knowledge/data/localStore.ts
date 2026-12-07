import type { KnowledgeSnapshot } from "../types";
import type { KnowledgeStore } from "./store";
import { starterSnapshot } from "./starter";

const KEY = "mbm-knowledge-repository";

function read(): KnowledgeSnapshot {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<KnowledgeSnapshot>;
      return { categories: d.categories ?? [], subcategories: d.subcategories ?? [], resources: (d.resources ?? []).map((r) => ({ ...r, owner: r.owner ?? "" })) };
    }
  } catch {
    /* fall through to starter data */
  }
  return starterSnapshot();
}

/**
 * Browser-only fallback used when the shared store is not available.
 * Data stays in this browser; the UI says so.
 */
export function createLocalStore(): KnowledgeStore {
  let snap = read();
  const listeners = new Set<(s: KnowledgeSnapshot) => void>();
  const emit = () => listeners.forEach((l) => l(snap));

  const write = async (next: KnowledgeSnapshot) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      throw new Error("Browser storage is unavailable or full.");
    }
    snap = next;
    emit();
  };

  const upsert = <T extends { id: string }>(list: T[], item: T) =>
    list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

  // Keep other tabs of this browser in step.
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key === KEY) {
        snap = read();
        emit();
      }
    });
  }

  return {
    mode: "local",
    subscribe(next) {
      listeners.add(next);
      next(snap);
      return () => listeners.delete(next);
    },
    saveCategory: (c) => write({ ...snap, categories: upsert(snap.categories, c) }),
    deleteCategory: (id) => write({ ...snap, categories: snap.categories.filter((c) => c.id !== id) }),
    saveSubcategory: (s) => write({ ...snap, subcategories: upsert(snap.subcategories, s) }),
    deleteSubcategory: (id) => write({ ...snap, subcategories: snap.subcategories.filter((s) => s.id !== id) }),
    saveResource: (r) => write({ ...snap, resources: upsert(snap.resources, r) }),
    deleteResource: (id) => write({ ...snap, resources: snap.resources.filter((r) => r.id !== id) }),
    saveResources: (list) => write({ ...snap, resources: list.reduce((acc, r) => upsert(acc, r), snap.resources) }),
    saveTaxonomy: (cats, subs) =>
      write({
        ...snap,
        categories: cats.reduce((acc, c) => upsert(acc, c), snap.categories),
        subcategories: subs.reduce((acc, s) => upsert(acc, s), snap.subcategories),
      }),
    deleteResources: (ids) => write({ ...snap, resources: snap.resources.filter((r) => !ids.includes(r.id)) }),
  };
}
