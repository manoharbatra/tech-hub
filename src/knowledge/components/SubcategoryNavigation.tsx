import type { KnowledgeSubcategory } from "../types";

interface Props {
  subcategories: KnowledgeSubcategory[];
  counts: Map<string, number>;
  categoryTotal: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAdd: () => void;
}

/** Subcategory chips for the selected category. */
export function SubcategoryNavigation({ subcategories, counts, categoryTotal, selectedId, onSelect, onAdd }: Props) {
  return (
    <div className="subnav" role="group" aria-label="Subcategories">
      <button type="button" className="chip" aria-pressed={!selectedId} onClick={() => onSelect(null)}>
        All <span className="chip-n">{categoryTotal}</span>
      </button>
      {subcategories.map((s) => (
        <button key={s.id} type="button" className="chip" aria-pressed={s.id === selectedId} onClick={() => onSelect(s.id)}>
          {s.name} <span className="chip-n">{counts.get(s.id) ?? 0}</span>
        </button>
      ))}
      <button type="button" className="chip chip-add" onClick={onAdd}>+ Subcategory</button>
    </div>
  );
}
