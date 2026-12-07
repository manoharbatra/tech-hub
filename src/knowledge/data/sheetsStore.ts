import type { KnowledgeCategory, KnowledgeResource, KnowledgeSnapshot, KnowledgeSubcategory } from "../types";
import type { KnowledgeStore } from "./store";

/**
 * Google Sheets persistence through the Apps Script web app in /apps-script/Code.gs.
 *
 * GET  <url>           -> { ok, categories, subcategories, resources }
 * POST <url> {action, payload} -> { ok } or { ok: false, error }
 *
 * POSTs use Content-Type text/plain so the browser sends a "simple" request:
 * Apps Script cannot answer a CORS preflight.
 */

const POLL_MS = 30_000;

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: unknown) => (v === "" || v === null || v === undefined || isNaN(Number(v)) ? undefined : Number(v));

/* Rows come from a spreadsheet anyone can edit: coerce every field. */
const toCategory = (x: Record<string, unknown>): KnowledgeCategory => ({
  id: str(x.id),
  name: str(x.name) || "Untitled",
  description: str(x.description),
  order: num(x.order),
});
const toSub = (x: Record<string, unknown>): KnowledgeSubcategory => ({
  id: str(x.id),
  categoryId: str(x.categoryId),
  name: str(x.name) || "Untitled",
  order: num(x.order),
});
const toResource = (x: Record<string, unknown>): KnowledgeResource => ({
  id: str(x.id),
  categoryId: str(x.categoryId),
  subcategoryId: str(x.subcategoryId),
  title: str(x.title),
  owner: str(x.owner),
  content: str(x.content),
  createdAt: str(x.createdAt),
  updatedAt: str(x.updatedAt) || str(x.createdAt),
  order: num(x.order),
});

async function parse(res: Response): Promise<Record<string, unknown>> {
  if (!res.ok) throw new Error(`Google Sheets request failed (${res.status}).`);
  let data: Record<string, unknown>;
  try {
    data = await res.json();
  } catch {
    throw new Error("Google Sheets returned an unexpected response. Check the Apps Script deployment URL ends in /exec.");
  }
  if (!data.ok) throw new Error(str(data.error) || "Google Sheets request failed.");
  return data;
}

export function createSheetsStore(apiUrl: string): KnowledgeStore {
  let snap: KnowledgeSnapshot = { categories: [], subcategories: [], resources: [] };
  const listeners = new Set<(s: KnowledgeSnapshot) => void>();
  const emit = () => listeners.forEach((l) => l(snap));
  /* Writes in flight; a poll that started before a write finished is ignored. */
  let writes = 0;
  let generation = 0;

  const load = async () => {
    const gen = generation;
    const d = await parse(await fetch(apiUrl, { method: "GET" }));
    if (writes > 0 || gen !== generation) return; // a newer local change wins
    const list = (k: string) => (Array.isArray(d[k]) ? (d[k] as Record<string, unknown>[]) : []);
    snap = {
      categories: list("categories").map(toCategory).filter((c) => c.id),
      subcategories: list("subcategories").map(toSub).filter((s) => s.id),
      resources: list("resources").map(toResource).filter((r) => r.id),
    };
    emit();
  };

  /** Sends one action, then applies it locally so the UI updates without waiting for a re-read. */
  const call = async (action: string, payload: unknown, apply: (s: KnowledgeSnapshot) => KnowledgeSnapshot) => {
    writes++;
    try {
      await parse(
        await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action, payload }),
        }),
      );
      generation++;
      snap = apply(snap);
      emit();
    } finally {
      writes--;
    }
  };

  const upsertAll = <T extends { id: string }>(list: T[], items: T[]) => {
    const byId = new Map(items.map((x) => [x.id, x]));
    const kept = list.map((x) => byId.get(x.id) ?? x);
    return [...kept, ...items.filter((x) => !list.some((y) => y.id === x.id))];
  };

  return {
    mode: "sheets",
    subscribe(next, error) {
      listeners.add(next);
      let stopped = false;
      let loaded = false;
      const refresh = () =>
        load()
          .then(() => {
            loaded = true;
          })
          .catch((e: Error) => {
            if (!stopped) error(new Error(loaded ? `Can't reach Google Sheets right now: showing the last loaded data. (${e.message})` : e.message));
          });
      refresh();
      const timer = window.setInterval(() => document.visibilityState === "visible" && refresh(), POLL_MS);
      const onFocus = () => refresh();
      window.addEventListener("focus", onFocus);
      return () => {
        stopped = true;
        listeners.delete(next);
        window.clearInterval(timer);
        window.removeEventListener("focus", onFocus);
      };
    },
    saveCategory: (c) => call("saveCategory", c, (s) => ({ ...s, categories: upsertAll(s.categories, [c]) })),
    deleteCategory: (id) => call("deleteCategory", { id }, (s) => ({ ...s, categories: s.categories.filter((c) => c.id !== id) })),
    saveSubcategory: (x) => call("saveSubcategory", x, (s) => ({ ...s, subcategories: upsertAll(s.subcategories, [x]) })),
    deleteSubcategory: (id) => call("deleteSubcategory", { id }, (s) => ({ ...s, subcategories: s.subcategories.filter((x) => x.id !== id) })),
    saveResource: (r) => call("saveResources", { list: [r] }, (s) => ({ ...s, resources: upsertAll(s.resources, [r]) })),
    deleteResource: (id) => call("deleteResources", { ids: [id] }, (s) => ({ ...s, resources: s.resources.filter((r) => r.id !== id) })),
    saveResources: (list) => call("saveResources", { list }, (s) => ({ ...s, resources: upsertAll(s.resources, list) })),
    deleteResources: (ids) => call("deleteResources", { ids }, (s) => ({ ...s, resources: s.resources.filter((r) => !ids.includes(r.id)) })),
    saveTaxonomy: (categories, subcategories) =>
      call("saveTaxonomy", { categories, subcategories }, (s) => ({
        ...s,
        categories: upsertAll(s.categories, categories),
        subcategories: upsertAll(s.subcategories, subcategories),
      })),
  };
}
