import type { KnowledgeCategory, KnowledgeResource, KnowledgeSnapshot, KnowledgeSubcategory } from "../types";

/**
 * "sheets": Google Sheets via Apps Script, shared by every visitor.
 * "shared": the claude.ai artifact runtime's shared db.
 * "local": this browser only.
 */
export type StoreMode = "sheets" | "shared" | "local";

/**
 * Data access for the repository. UI components never talk to storage
 * directly; they go through this interface.
 */
export interface KnowledgeStore {
  readonly mode: StoreMode;
  /** Delivers the full snapshot now and after every change. Returns an unsubscribe. */
  subscribe(next: (snap: KnowledgeSnapshot) => void, error: (e: Error) => void): () => void;
  saveCategory(c: KnowledgeCategory): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  saveSubcategory(s: KnowledgeSubcategory): Promise<void>;
  deleteSubcategory(id: string): Promise<void>;
  saveResource(r: KnowledgeResource): Promise<void>;
  deleteResource(id: string): Promise<void>;
  /** Several resources in one operation (reordering, moving). */
  saveResources(list: KnowledgeResource[]): Promise<void>;
  deleteResources(ids: string[]): Promise<void>;
  /** Adds many categories and subcategories at once (the starter set). */
  saveTaxonomy(categories: KnowledgeCategory[], subcategories: KnowledgeSubcategory[]): Promise<void>;
}

export const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
