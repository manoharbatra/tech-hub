import type { SortKey } from "../types";

interface Props {
  query: string;
  onQuery: (q: string) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
  view: "list" | "grid";
  onView: (v: "list" | "grid") => void;
  onAdd: () => void;
  scopeLabel: string;
  /** Offer "Custom order" (drag and drop); only inside a subcategory. */
  allowManual: boolean;
}

export function ResourceSearch({ query, onQuery, sort, onSort, view, onView, onAdd, scopeLabel, allowManual }: Props) {
  return (
    <div className="toolbar">
      <div className="search-box">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={`Search ${scopeLabel}…`}
          aria-label={`Search resources in ${scopeLabel}`}
        />
        {query && (
          <button type="button" className="clear" onClick={() => onQuery("")} aria-label="Clear search">×</button>
        )}
      </div>
      <label className="sort">
        <span className="vh">Sort by</span>
        <select value={sort} onChange={(e) => onSort(e.target.value as SortKey)}>
          {allowManual && <option value="manual">Custom order</option>}
          <option value="newest">Newest first</option>
          <option value="updated">Recently updated</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
      </label>
      <div className="seg" role="group" aria-label="Layout">
        <button type="button" aria-pressed={view === "list"} onClick={() => onView("list")} title="List view">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg><span className="vh">List view</span>
        </button>
        <button type="button" aria-pressed={view === "grid"} onClick={() => onView("grid")} title="Grid view">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" /><rect x="13" y="4" width="7" height="7" /><rect x="4" y="13" width="7" height="7" /><rect x="13" y="13" width="7" height="7" /></svg><span className="vh">Grid view</span>
        </button>
      </div>
      <button type="button" className="pri" onClick={onAdd}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Contribute a Resource
      </button>
    </div>
  );
}
