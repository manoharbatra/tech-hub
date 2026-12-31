import { useEffect, useMemo, useState } from "react";
import { CategoryManager, DeleteAreaDialog, NameDialog } from "./components/CategoryManager";
import { CategorySidebar } from "./components/CategorySidebar";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { QuickAccess } from "./components/QuickAccess";
import { ResourceList } from "./components/ResourceList";
import { ResourceModal } from "./components/ResourceModal";
import { ResourceSearch } from "./components/ResourceSearch";
import { SubcategoryNavigation } from "./components/SubcategoryNavigation";
import type { KnowledgeRepository } from "./hooks/useKnowledgeRepository";
import type { KnowledgeResource, KnowledgeSubcategory, SortKey } from "./types";

export interface Selection {
  categoryId: string | null;
  subcategoryId: string | null;
}

interface Props {
  repo: KnowledgeRepository;
  query: string;
  onQuery: (q: string) => void;
  selection: Selection;
  onSelect: (s: Selection) => void;
  sharedResourceId: string | null;
}

type Dialog =
  | { t: "resource"; resource?: KnowledgeResource }
  | { t: "deleteResource"; resource: KnowledgeResource }
  | { t: "addCategory" }
  | { t: "renameCategory"; id: string }
  | { t: "deleteCategory"; id: string }
  | { t: "manage"; id: string }
  | { t: "addSub"; categoryId: string }
  | { t: "renameSub"; sub: KnowledgeSubcategory }
  | { t: "deleteSub"; sub: KnowledgeSubcategory }
  | null;

// In the artifact runtime, links in shared content must be https.
const SHARED_PROTOCOLS = ["https:"] as const;
const LOCAL_PROTOCOLS = ["http:", "https:"] as const;

const SORTERS: Record<SortKey, (a: KnowledgeResource, b: KnowledgeResource) => number> = {
  // Arranged resources by their position; not-yet-arranged ones (new or moved in) first, newest on top.
  manual: (a, b) =>
    a.order === undefined && b.order === undefined
      ? b.createdAt.localeCompare(a.createdAt)
      : a.order === undefined
        ? -1
        : b.order === undefined
          ? 1
          : a.order - b.order,
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }),
};

export function KnowledgeRepositoryPage({ repo, query, onQuery, selection, onSelect, sharedResourceId }: Props) {
  const { categories, subcategories, resources } = repo;
  const [sort, setSort] = useState<SortKey>("newest");
  const [view, setView] = useState<"list" | "grid">("list");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState("");
  const close = () => setDialog(null);
  const protocols = repo.mode === "shared" ? SHARED_PROTOCOLS : LOCAL_PROTOCOLS;

  const category = categories.find((c) => c.id === selection.categoryId) ?? null;
  const subcategory = category ? subcategories.find((s) => s.id === selection.subcategoryId && s.categoryId === category.id) ?? null : null;
  const categorySubs = category ? subcategories.filter((s) => s.categoryId === category.id) : [];

  // Custom (drag-and-drop) order exists only inside a subcategory and is the default there.
  const subId = subcategory?.id ?? null;
  useEffect(() => {
    setSort((s) => (subId ? "manual" : s === "manual" ? "newest" : s));
  }, [subId]);
  const effectiveSort: SortKey = !subId && sort === "manual" ? "newest" : sort;
  const canDrag = !!subId && effectiveSort === "manual" && !query.trim();
  /* Order shown while a drag-and-drop save is in progress, so cards don't jump between writes. */
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const subName = useMemo(() => new Map(subcategories.map((s) => [s.id, s.name])), [subcategories]);

  const counts = useMemo(() => {
    const category = new Map<string, number>();
    const subcategory = new Map<string, number>();
    for (const r of resources) {
      category.set(r.categoryId, (category.get(r.categoryId) ?? 0) + 1);
      subcategory.set(r.subcategoryId, (subcategory.get(r.subcategoryId) ?? 0) + 1);
    }
    return { category, subcategory, total: resources.length };
  }, [resources]);

  const visible = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return resources
      .filter((r) => (!category || r.categoryId === category.id) && (!subcategory || r.subcategoryId === subcategory.id))
      .filter((r) => {
        if (!terms.length) return true;
        const hay = `${r.title}\n${r.content}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .sort(
        pendingOrder && effectiveSort === "manual"
          ? (a, b) => pendingOrder.indexOf(a.id) - pendingOrder.indexOf(b.id)
          : SORTERS[effectiveSort],
      );
  }, [resources, category, subcategory, query, effectiveSort, pendingOrder]);

  const reorder = async (ids: string[], moved: KnowledgeResource, position: number) => {
    setPendingOrder(ids);
    try {
      await repo.reorderResources(ids);
      notify(`Moved “${moved.title}” to position ${position}`);
    } catch (e) {
      notify(e instanceof Error ? `Could not save the new order: ${e.message}` : "Could not save the new order");
    } finally {
      setPendingOrder(null);
    }
  };

  const scopeLabel = subcategory ? subcategory.name : category ? category.name : "all resources";
  const locationOf = subcategory ? undefined : (r: KnowledgeResource) => `${catName.get(r.categoryId) ?? "Uncategorised"} › ${subName.get(r.subcategoryId) ?? "—"}`;
  const shareUrlFor = (resource: KnowledgeResource) => {
    const route = ["knowledge", resource.categoryId, resource.subcategoryId, resource.id]
      .map(encodeURIComponent)
      .join("/");
    return `${window.location.origin}${window.location.pathname}${window.location.search}#/${route}`;
  };

  useEffect(() => {
    if (repo.state !== "ready" || !sharedResourceId) return;
    document.getElementById(`resource-${sharedResourceId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [repo.state, sharedResourceId, resources]);

  const notify = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 3500);
  };

  const defaults = {
    categoryId: category?.id ?? "",
    subcategoryId: subcategory?.id ?? (category ? categorySubs[0]?.id ?? "" : ""),
  };

  /* ---------- render ---------- */

  if (repo.state === "loading") return <div className="state-msg" role="status">Loading the knowledge repository…</div>;
  if (repo.state === "error") return <div className="state-msg err" role="alert">{repo.error || "Could not load the knowledge repository."}</div>;

  return (
    <div className="kr">
      <aside className="kr-side">
        <CategorySidebar
          categories={categories}
          subcategories={subcategories}
          counts={counts}
          selectedCategoryId={category?.id ?? null}
          selectedSubcategoryId={subcategory?.id ?? null}
          onSelect={(categoryId, subcategoryId) => onSelect({ categoryId, subcategoryId })}
          onAddCategory={() => setDialog({ t: "addCategory" })}
        />
        <QuickAccess />
      </aside>

      <section className="kr-main" aria-labelledby="kr-h">
        <nav className="crumbs" aria-label="Breadcrumb">
          <ol>
            <li><button type="button" onClick={() => onSelect({ categoryId: null, subcategoryId: null })}>Knowledge Repository</button></li>
            {category && (
              <li>
                {subcategory ? (
                  <button type="button" onClick={() => onSelect({ categoryId: category.id, subcategoryId: null })}>{category.name}</button>
                ) : (
                  <span aria-current="page">{category.name}</span>
                )}
              </li>
            )}
            {subcategory && <li><span aria-current="page">{subcategory.name}</span></li>}
          </ol>
        </nav>

        <div className="kr-head">
          <div>
            <h1 id="kr-h">{subcategory ? subcategory.name : category ? category.name : "Knowledge Repository"}</h1>
            <p className="lede">
              {subcategory
                ? `${category!.name} resources on ${subcategory.name}.`
                : category
                  ? category.description || `Everything collected under ${category.name}.`
                  : "A shared notebook of learning resources: notes, explanations and links, organised by category."}
            </p>
          </div>
          {category && (
            <button type="button" className="sm" onClick={() => setDialog({ t: "manage", id: category.id })}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg>
              Manage category
            </button>
          )}
        </div>

        {category && (
          <SubcategoryNavigation
            subcategories={categorySubs}
            counts={counts.subcategory}
            categoryTotal={counts.category.get(category.id) ?? 0}
            selectedId={subcategory?.id ?? null}
            onSelect={(id) => onSelect({ categoryId: category.id, subcategoryId: id })}
            onAdd={() => setDialog({ t: "addSub", categoryId: category.id })}
          />
        )}

        <ResourceSearch
          query={query}
          onQuery={onQuery}
          sort={effectiveSort}
          onSort={setSort}
          allowManual={!!subId}
          view={view}
          onView={setView}
          onAdd={() => setDialog({ t: "resource" })}
          scopeLabel={scopeLabel}
        />

        {repo.error && <p className="banner warn" role="status">{repo.error}</p>}

        {categories.length === 0 ? (
          <div className="empty">
            <h2>No categories yet</h2>
            <p>Add a category to start collecting resources, or load the suggested starter set.</p>
            <div className="empty-actions">
              <button type="button" className="pri" onClick={async () => {
                try { await repo.addStarterCategories(); notify("Starter categories added"); } catch (e) { notify(e instanceof Error ? e.message : "Could not add categories"); }
              }}>Add starter categories</button>
              <button type="button" onClick={() => setDialog({ t: "addCategory" })}>Add Category</button>
            </div>
          </div>
        ) : visible.length === 0 ? (
          <div className="empty">
            {query ? (
              <>
                <h2>No resources match “{query}”</h2>
                <p>Search looks through titles and full content, including links, in {scopeLabel}.</p>
                <div className="empty-actions">
                  <button type="button" onClick={() => onQuery("")}>Clear search</button>
                  {(category || subcategory) && (
                    <button type="button" onClick={() => onSelect({ categoryId: null, subcategoryId: null })}>Search all categories</button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2>Nothing in {scopeLabel} yet</h2>
                <p>Add the first resource: a title plus any notes and links you want to keep.</p>
                <div className="empty-actions">
                  <button type="button" className="pri" onClick={() => setDialog({ t: "resource" })}>Add Resource</button>
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="result-count" role="status">
              {visible.length} resource{visible.length === 1 ? "" : "s"}
              {query && <> matching “{query}”</>}
              {subId && visible.length > 1 && (
                <span className="dnd-hint">
                  {canDrag
                    ? " · Drag the handle to reorder"
                    : query.trim()
                      ? " · Clear the search to reorder"
                      : " · Choose “Custom order” to reorder"}
                </span>
              )}
            </p>
            <ResourceList
              resources={visible}
              view={view}
              protocols={protocols}
              locationOf={locationOf}
              shareUrlFor={shareUrlFor}
              highlightedResourceId={sharedResourceId}
              onReorder={canDrag ? reorder : undefined}
            />
          </>
        )}
      </section>

      {toast && <div className="toast" role="status">{toast}</div>}

      {/* ---------- dialogs ---------- */}
      {dialog?.t === "resource" && (
        <ResourceModal
          resource={dialog.resource}
          defaults={defaults}
          categories={categories}
          subcategories={subcategories}
          protocols={protocols}
          onClose={close}
          onSave={async (d) => {
            await repo.saveResource(d);
            notify(d.id ? "Resource updated" : "Resource added");
          }}
        />
      )}
      {dialog?.t === "deleteResource" && (
        <ConfirmDialog
          title="Delete resource?"
          confirmLabel="Delete"
          danger
          onClose={close}
          onConfirm={async () => {
            await repo.deleteResource(dialog.resource.id);
            notify("Resource deleted");
          }}
        >
          <p>“{dialog.resource.title}” will be removed for everyone. This cannot be undone.</p>
        </ConfirmDialog>
      )}
      {dialog?.t === "addCategory" && (
        <NameDialog
          kind="category"
          takenNames={categories.map((c) => c.name)}
          onClose={close}
          onSave={async (v) => {
            const c = await repo.saveCategory(v);
            onSelect({ categoryId: c.id, subcategoryId: null });
            notify("Category added. Add a subcategory before adding resources.");
          }}
        />
      )}
      {dialog?.t === "renameCategory" && (() => {
        const c = categories.find((x) => x.id === dialog.id);
        return c ? (
          <NameDialog
            kind="category"
            initial={c}
            takenNames={categories.map((x) => x.name)}
            onClose={() => setDialog({ t: "manage", id: c.id })}
            onSave={async (v) => { await repo.saveCategory({ id: c.id, ...v }); }}
          />
        ) : null;
      })()}
      {dialog?.t === "deleteCategory" && (() => {
        const c = categories.find((x) => x.id === dialog.id);
        return c ? (
          <DeleteAreaDialog
            kind="category"
            name={c.name}
            affected={resources.filter((r) => r.categoryId === c.id)}
            excludedSubIds={new Set(subcategories.filter((s) => s.categoryId === c.id).map((s) => s.id))}
            categories={categories}
            subcategories={subcategories}
            onClose={close}
            onDelete={async (policy) => {
              await repo.deleteCategory(c.id, policy);
              onSelect({ categoryId: null, subcategoryId: null });
              notify(`Category “${c.name}” deleted`);
            }}
          />
        ) : null;
      })()}
      {dialog?.t === "manage" && (() => {
        const c = categories.find((x) => x.id === dialog.id);
        return c ? (
          <CategoryManager
            category={c}
            subcategories={subcategories.filter((s) => s.categoryId === c.id)}
            counts={counts.subcategory}
            onClose={close}
            onRenameCategory={() => setDialog({ t: "renameCategory", id: c.id })}
            onDeleteCategory={() => setDialog({ t: "deleteCategory", id: c.id })}
            onAddSubcategory={() => setDialog({ t: "addSub", categoryId: c.id })}
            onRenameSubcategory={(s) => setDialog({ t: "renameSub", sub: s })}
            onDeleteSubcategory={(s) => setDialog({ t: "deleteSub", sub: s })}
          />
        ) : null;
      })()}
      {dialog?.t === "addSub" && (
        <NameDialog
          kind="subcategory"
          parentName={catName.get(dialog.categoryId)}
          takenNames={subcategories.filter((s) => s.categoryId === dialog.categoryId).map((s) => s.name)}
          onClose={close}
          onSave={async (v) => {
            const s = await repo.saveSubcategory({ categoryId: dialog.categoryId, name: v.name });
            onSelect({ categoryId: dialog.categoryId, subcategoryId: s.id });
            notify("Subcategory added");
          }}
        />
      )}
      {dialog?.t === "renameSub" && (
        <NameDialog
          kind="subcategory"
          initial={dialog.sub}
          parentName={catName.get(dialog.sub.categoryId)}
          takenNames={subcategories.filter((s) => s.categoryId === dialog.sub.categoryId).map((s) => s.name)}
          onClose={() => setDialog({ t: "manage", id: dialog.sub.categoryId })}
          onSave={async (v) => { await repo.saveSubcategory({ ...dialog.sub, name: v.name }); }}
        />
      )}
      {dialog?.t === "deleteSub" && (
        <DeleteAreaDialog
          kind="subcategory"
          name={dialog.sub.name}
          affected={resources.filter((r) => r.subcategoryId === dialog.sub.id)}
          excludedSubIds={new Set([dialog.sub.id])}
          categories={categories}
          subcategories={subcategories}
          onClose={() => setDialog({ t: "manage", id: dialog.sub.categoryId })}
          onDelete={async (policy) => {
            await repo.deleteSubcategory(dialog.sub.id, policy);
            if (selection.subcategoryId === dialog.sub.id) onSelect({ categoryId: dialog.sub.categoryId, subcategoryId: null });
            notify(`Subcategory “${dialog.sub.name}” deleted`);
          }}
        />
      )}
    </div>
  );
}
