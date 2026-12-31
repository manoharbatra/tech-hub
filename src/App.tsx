import { useEffect, useState } from "react";
import { useKnowledgeRepository } from "./knowledge/hooks/useKnowledgeRepository";
import { KnowledgeRepositoryPage, type Selection } from "./knowledge/KnowledgeRepositoryPage";

/* The hash keeps category/subcategory views and individual resources shareable. */
function readRoute(): { selection: Selection; resourceId: string | null } {
  const [, page, c, s, resourceId] = window.location.hash.split("/");
  if (page !== "knowledge") return { selection: { categoryId: null, subcategoryId: null }, resourceId: null };
  return {
    selection: { categoryId: c ? decodeURIComponent(c) : null, subcategoryId: s ? decodeURIComponent(s) : null },
    resourceId: resourceId ? decodeURIComponent(resourceId) : null,
  };
}
function writeHash(selection: Selection, resourceId: string | null) {
  const parts = [
    "knowledge",
    selection.categoryId,
    selection.categoryId && selection.subcategoryId,
    selection.categoryId && selection.subcategoryId && resourceId,
  ].filter((x): x is string => !!x);
  const hash = "#/" + parts.map(encodeURIComponent).join("/");
  if (window.location.hash !== hash) history.replaceState(null, "", hash);
}

export function App() {
  const repo = useKnowledgeRepository();
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState(readRoute);
  const { selection, resourceId } = route;

  useEffect(() => writeHash(selection, resourceId), [selection, resourceId]);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const onSelect = (next: Selection) => setRoute({ selection: next, resourceId: null });
  const onHome = () => onSelect({ categoryId: null, subcategoryId: null });

  const status =
    repo.mode === "sheets"
      ? { text: "Shared via Google Sheets: changes are saved for everyone", cls: "" }
      : repo.mode === "shared"
      ? { text: "Shared: changes are saved for everyone", cls: "" }
      : repo.mode === "local"
        ? { text: "Saved in this browser only: shared storage is not connected", cls: "warn" }
        : { text: "Connecting…", cls: "" };

  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="#/knowledge" onClick={onHome}>
            <i>TB</i>Tech Hub
          </a>
        </div>
        <div className={`savebar ${status.cls}`} role="status" aria-live="polite">
          <div className="wrap">{status.text}</div>
        </div>
      </header>
      <main className="wrap">
        <KnowledgeRepositoryPage
          repo={repo}
          query={query}
          onQuery={setQuery}
          selection={selection}
          onSelect={onSelect}
          sharedResourceId={resourceId}
        />
      </main>
    </>
  );
}
