import { createLocalStore } from "./localStore";
import { createSharedStore, type RuntimeDb } from "./sharedStore";
import { createSheetsStore } from "./sheetsStore";
import { SHEETS_API_URL } from "../../config";
import type { KnowledgeStore } from "./store";

export type { KnowledgeStore, StoreMode } from "./store";
export { newId } from "./store";
export { starterSnapshot } from "./starter";

/**
 * Picks where data lives:
 * 1. Google Sheets, when VITE_SHEETS_API_URL is set (the Vercel deployment);
 * 2. the claude.ai artifact runtime's shared db, when the page runs there;
 * 3. otherwise this browser only.
 */
export async function connectStore(): Promise<KnowledgeStore> {
  if (SHEETS_API_URL) return createSheetsStore(SHEETS_API_URL);
  const runtime = typeof window !== "undefined" ? window.claude : undefined;
  if (runtime?.use) {
    try {
      const db = (await Promise.race([
        runtime.use("db"),
        new Promise((r) => setTimeout(() => r(null), 10_000)),
      ])) as RuntimeDb | null;
      if (db) return createSharedStore(db);
    } catch {
      /* fall back */
    }
  }
  return createLocalStore();
}
