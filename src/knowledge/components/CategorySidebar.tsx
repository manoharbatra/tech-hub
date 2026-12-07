import type { KnowledgeCategory, KnowledgeSubcategory } from "../types";

interface Props {
  categories: KnowledgeCategory[];
  subcategories: KnowledgeSubcategory[];
  counts: { category: Map<string, number>; subcategory: Map<string, number>; total: number };
  selectedCategoryId: string | null;
  selectedSubcategoryId: string | null;
  onSelect: (categoryId: string | null, subcategoryId: string | null) => void;
  onAddCategory: () => void;
}

export function CategorySidebar({ categories, subcategories, counts, selectedCategoryId, selectedSubcategoryId, onSelect, onAddCategory }: Props) {
  return (
    <nav className="sidebar" aria-label="Categories">
      <p className="sidebar-title">Categories</p>
      <ul>
        <li>
          <button type="button" className="side-item" aria-current={!selectedCategoryId ? "page" : undefined} onClick={() => onSelect(null, null)}>
            <span>All resources</span>
            <span className="count">{counts.total}</span>
          </button>
        </li>
        {categories.map((c) => {
          const open = c.id === selectedCategoryId;
          const subs = subcategories.filter((s) => s.categoryId === c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                className="side-item"
                aria-current={open && !selectedSubcategoryId ? "page" : undefined}
                aria-expanded={open}
                onClick={() => onSelect(c.id, null)}
              >
                <span>{c.name}</span>
                <span className="count">{counts.category.get(c.id) ?? 0}</span>
              </button>
              {open && subs.length > 0 && (
                <ul className="side-subs">
                  {subs.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        className="side-item side-sub"
                        aria-current={s.id === selectedSubcategoryId ? "page" : undefined}
                        onClick={() => onSelect(c.id, s.id)}
                      >
                        <span>{s.name}</span>
                        <span className="count">{counts.subcategory.get(s.id) ?? 0}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="side-add" onClick={onAddCategory}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add Category
      </button>
    </nav>
  );
}
