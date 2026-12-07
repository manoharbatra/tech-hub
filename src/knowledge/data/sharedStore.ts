import type { KnowledgeCategory, KnowledgeResource, KnowledgeSnapshot, KnowledgeSubcategory } from "../types";
import type { KnowledgeStore } from "./store";

/* Minimal typing of the artifact runtime's `db` capability (the same
   persistence the MB Mentors roadmap page uses). */
type DocSnap = { id: string; data(): Record<string, unknown> | undefined };
type QuerySnap = { docs: DocSnap[]; metadata: { fromCache: boolean } };
type DbErr = { code: string; message: string };
interface DocRef {
  set(d: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}
interface CollRef {
  doc(id: string): DocRef;
  onSnapshot(next: (s: QuerySnap) => void, err: (e: DbErr) => void): () => void;
}
export interface RuntimeDb {
  collection(path: string): CollRef;
}

declare global {
  interface Window {
    claude?: { use(name: string): Promise<unknown> };
  }
}

/** Shared collections: every visitor reads and writes the same documents. */
const C = { categories: "kr_categories", subcategories: "kr_subcategories", resources: "kr_resources" } as const;

const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : undefined);

/* Shared data is untrusted: coerce every field to the expected shape. */
const toCategory = (d: DocSnap): KnowledgeCategory => {
  const x = d.data() ?? {};
  return { id: d.id, name: str(x.name) || "Untitled", description: str(x.description), order: num(x.order) };
};
const toSub = (d: DocSnap): KnowledgeSubcategory => {
  const x = d.data() ?? {};
  return { id: d.id, categoryId: str(x.categoryId), name: str(x.name) || "Untitled", order: num(x.order) };
};
const toResource = (d: DocSnap): KnowledgeResource => {
  const x = d.data() ?? {};
  return {
    id: d.id,
    categoryId: str(x.categoryId),
    subcategoryId: str(x.subcategoryId),
    title: str(x.title),
    owner: str(x.owner),
    content: str(x.content),
    createdAt: str(x.createdAt),
    updatedAt: str(x.updatedAt) || str(x.createdAt),
    order: num(x.order),
  };
};

const body = <T extends { id: string }>(item: T): Record<string, unknown> => {
  const { id: _id, ...rest } = item;
  void _id;
  return JSON.parse(JSON.stringify(rest)) as Record<string, unknown>;
};

const LOAD_TIMEOUT_MS = 10_000;

export function createSharedStore(db: RuntimeDb): KnowledgeStore {
  const coll = (name: string) => db.collection(name);
  return {
    mode: "shared",
    subscribe(next, error) {
      const parts: Partial<KnowledgeSnapshot> = {};
      let done = false;
      const timer = setTimeout(() => {
        if (!done) error(new Error("The shared repository can't be reached yet. Showing what has loaded so far."));
      }, LOAD_TIMEOUT_MS);
      const push = () => {
        if (parts.categories && parts.subcategories && parts.resources) {
          next({ categories: parts.categories, subcategories: parts.subcategories, resources: parts.resources });
        }
      };
      const fail = (e: DbErr) => {
        done = true;
        clearTimeout(timer);
        error(new Error(e.code === "revoked" ? "The shared repository is no longer available in this view." : e.message || "Could not load the shared repository."));
      };
      const listen = <K extends keyof KnowledgeSnapshot>(key: K, name: string, map: (d: DocSnap) => KnowledgeSnapshot[K][number]) =>
        coll(name).onSnapshot((s) => {
          parts[key] = s.docs.map(map) as KnowledgeSnapshot[K];
          if (!s.metadata.fromCache && parts.categories && parts.subcategories && parts.resources) {
            done = true;
            clearTimeout(timer);
          }
          push();
        }, fail);
      const offs = [
        listen("categories", C.categories, toCategory),
        listen("subcategories", C.subcategories, toSub),
        listen("resources", C.resources, toResource),
      ];
      return () => {
        clearTimeout(timer);
        offs.forEach((off) => off());
      };
    },
    saveCategory: (c) => coll(C.categories).doc(c.id).set(body(c)),
    deleteCategory: (id) => coll(C.categories).doc(id).delete(),
    saveSubcategory: (s) => coll(C.subcategories).doc(s.id).set(body(s)),
    deleteSubcategory: (id) => coll(C.subcategories).doc(id).delete(),
    saveResource: (r) => coll(C.resources).doc(r.id).set(body(r)),
    deleteResource: (id) => coll(C.resources).doc(id).delete(),
    // One write at a time per document, as the runtime asks.
    async saveResources(list) {
      for (const r of list) await coll(C.resources).doc(r.id).set(body(r));
    },
    async saveTaxonomy(cats, subs) {
      for (const c of cats) await coll(C.categories).doc(c.id).set(body(c));
      for (const s of subs) await coll(C.subcategories).doc(s.id).set(body(s));
    },
    async deleteResources(ids) {
      for (const id of ids) await coll(C.resources).doc(id).delete();
    },
  };
}
