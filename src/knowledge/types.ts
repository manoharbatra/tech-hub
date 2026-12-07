export interface KnowledgeResource {
  id: string;
  categoryId: string;
  subcategoryId: string;
  title: string;
  /** Free-text owner / contact name; optional. */
  owner: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  /** Position within its subcategory, set by drag and drop. Unset = not yet arranged. */
  order?: number;
}

export interface KnowledgeCategory {
  id: string;
  name: string;
  description?: string;
  order?: number;
}

export interface KnowledgeSubcategory {
  id: string;
  categoryId: string;
  name: string;
  order?: number;
}

export interface KnowledgeSnapshot {
  categories: KnowledgeCategory[];
  subcategories: KnowledgeSubcategory[];
  resources: KnowledgeResource[];
}

/** "manual" is the drag-and-drop order, offered only inside a subcategory. */
export type SortKey = "manual" | "newest" | "oldest" | "title" | "updated";
