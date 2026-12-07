import { useCallback, useEffect, useRef, useState } from "react";
import { connectStore, newId, starterSnapshot, type KnowledgeStore, type StoreMode } from "../data";
import type { KnowledgeCategory, KnowledgeResource, KnowledgeSnapshot, KnowledgeSubcategory } from "../types";

export type LoadState = "loading" | "ready" | "error";

/** What happens to resources inside a category/subcategory being deleted. */
export type DeletePolicy = { kind: "move"; categoryId: string; subcategoryId: string } | { kind: "delete" };

const EMPTY: KnowledgeSnapshot = { categories: [], subcategories: [], resources: [] };

const byOrder = <T extends { order?: number; name: string }>(a: T, b: T) =>
  (a.order ?? 1e9) - (b.order ?? 1e9) || a.name.localeCompare(b.name);

export function useKnowledgeRepository() {
  const storeRef = useRef<KnowledgeStore | null>(null);
  const [mode, setMode] = useState<StoreMode | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState<string>("");
  const [snap, setSnap] = useState<KnowledgeSnapshot>(EMPTY);
  const snapRef = useRef(snap);
  snapRef.current = snap;

  // Connect and subscribe once.
  useEffect(() => {
    let off: (() => void) | undefined;
    let cancelled = false;
    connectStore().then((store) => {
      if (cancelled) return;
      storeRef.current = store;
      setMode(store.mode);
      off = store.subscribe(
        (s) => {
          setSnap({
            categories: [...s.categories].sort(byOrder),
            subcategories: [...s.subcategories].sort(byOrder),
            resources: s.resources,
          });
          setState("ready");
          setError("");
        },
        (e) => {
          setError(e.message);
          setState((prev) => (prev === "loading" ? "error" : prev));
        },
      );
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, []);

  const store = () => {
    if (!storeRef.current) throw new Error("The repository is still connecting.");
    return storeRef.current;
  };

  const saveResource = useCallback(
    async (input: Pick<KnowledgeResource, "categoryId" | "subcategoryId" | "title" | "owner" | "content"> & { id?: string }) => {
      const now = new Date().toISOString();
      const existing = input.id ? snapRef.current.resources.find((r) => r.id === input.id) : undefined;
      const resource: KnowledgeResource = {
        id: existing?.id ?? newId(),
        categoryId: input.categoryId,
        subcategoryId: input.subcategoryId,
        title: input.title.trim(),
        owner: input.owner.trim(),
        content: input.content,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        // Keep its position unless it moved to another subcategory.
        order: existing && existing.subcategoryId === input.subcategoryId ? existing.order : undefined,
      };
      await store().saveResource(resource);
      return resource;
    },
    [],
  );

  const deleteResource = useCallback((id: string) => store().deleteResource(id), []);

  /** Saves a new drag-and-drop order for one subcategory; writes only resources whose position changed. */
  const reorderResources = useCallback(async (orderedIds: string[]) => {
    const byId = new Map(snapRef.current.resources.map((r) => [r.id, r]));
    const changed = orderedIds.flatMap((id, index) => {
      const r = byId.get(id);
      return r && r.order !== index ? [{ ...r, order: index }] : [];
    });
    if (changed.length) await store().saveResources(changed);
  }, []);

  const saveCategory = useCallback(async (input: { id?: string; name: string; description?: string }) => {
    const cats = snapRef.current.categories;
    const existing = input.id ? cats.find((c) => c.id === input.id) : undefined;
    const category: KnowledgeCategory = {
      id: existing?.id ?? newId(),
      name: input.name.trim(),
      description: (input.description ?? existing?.description ?? "").trim(),
      order: existing?.order ?? cats.reduce((m, c) => Math.max(m, c.order ?? 0), -1) + 1,
    };
    await store().saveCategory(category);
    return category;
  }, []);

  const saveSubcategory = useCallback(async (input: { id?: string; categoryId: string; name: string }) => {
    const subs = snapRef.current.subcategories;
    const existing = input.id ? subs.find((s) => s.id === input.id) : undefined;
    const sub: KnowledgeSubcategory = {
      id: existing?.id ?? newId(),
      categoryId: input.categoryId,
      name: input.name.trim(),
      order:
        existing?.order ??
        subs.filter((s) => s.categoryId === input.categoryId).reduce((m, s) => Math.max(m, s.order ?? 0), -1) + 1,
    };
    await store().saveSubcategory(sub);
    return sub;
  }, []);

  /** Moves or deletes the given resources in one batch. */
  const applyPolicy = async (resources: KnowledgeResource[], policy: DeletePolicy) => {
    if (!resources.length) return;
    if (policy.kind === "delete") return store().deleteResources(resources.map((r) => r.id));
    const now = new Date().toISOString();
    await store().saveResources(
      resources.map((r) => ({ ...r, categoryId: policy.categoryId, subcategoryId: policy.subcategoryId, updatedAt: now, order: undefined })),
    );
  };

  const deleteSubcategory = useCallback(async (id: string, policy: DeletePolicy) => {
    const affected = snapRef.current.resources.filter((r) => r.subcategoryId === id);
    await applyPolicy(affected, policy);
    await store().deleteSubcategory(id);
  }, []);

  const deleteCategory = useCallback(async (id: string, policy: DeletePolicy) => {
    const { resources, subcategories } = snapRef.current;
    await applyPolicy(resources.filter((r) => r.categoryId === id), policy);
    for (const sub of subcategories.filter((x) => x.categoryId === id)) await store().deleteSubcategory(sub.id);
    await store().deleteCategory(id);
  }, []);

  /** Writes the starter categories into an empty shared repository. */
  const addStarterCategories = useCallback(async () => {
    const starter = starterSnapshot();
    await store().saveTaxonomy(starter.categories, starter.subcategories);
  }, []);

  return {
    mode,
    state,
    error,
    ...snap,
    saveResource,
    deleteResource,
    reorderResources,
    saveCategory,
    saveSubcategory,
    deleteCategory,
    deleteSubcategory,
    addStarterCategories,
  };
}

export type KnowledgeRepository = ReturnType<typeof useKnowledgeRepository>;
