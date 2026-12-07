import { useEffect, useState } from "react";
import { useKnowledgeRepository } from "./knowledge/hooks/useKnowledgeRepository";
import { KnowledgeRepositoryPage, type Selection } from "./knowledge/KnowledgeRepositoryPage";

/* The selection lives in the URL hash (#/knowledge/<category>/<subcategory>) so views can be linked. */
function readHash(): Selection {
  const [, page, c, s] = window.location.hash.split("/");
  if (page !== "knowledge") return { categoryId: null, subcategoryId: null };
  return { categoryId: c ? decodeURIComponent(c) : null, subcategoryId: s ? decodeURIComponent(s) : null };
}
function writeHash(s: Selection) {
  const parts = ["knowledge", s.categoryId, s.categoryId && s.subcategoryId].filter((x): x is string => !!x);
  const hash = "#/" + parts.map(encodeURIComponent).join("/");
  if (window.location.hash !== hash) history.replaceState(null, "", hash);
}

export function App() {
  const repo = useKnowledgeRepository();
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<Selection>(readHash);

  useEffect(() => writeHash(selection), [selection]);
  useEffect(() => {
    const on = () => setSelection(readHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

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
          <a className="brand" href="#/knowledge" onClick={() => setSelection({ categoryId: null, subcategoryId: null })}>
            <i>TB</i>Tech Hub
          </a>
        </div>
        <div className={`savebar ${status.cls}`} role="status" aria-live="polite">
          <div className="wrap">{status.text}</div>
        </div>
      </header>
      <main className="wrap">
        <KnowledgeRepositoryPage repo={repo} query={query} onQuery={setQuery} selection={selection} onSelect={setSelection} />
      </main>
    </>
  );
}
