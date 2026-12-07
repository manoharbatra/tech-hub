import { useState, type FormEvent } from "react";
import type { DeletePolicy } from "../hooks/useKnowledgeRepository";
import type { KnowledgeCategory, KnowledgeResource, KnowledgeSubcategory } from "../types";
import { Modal } from "./Modal";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

/* ---------- Add / rename a category or subcategory ---------- */

interface NameDialogProps {
  kind: "category" | "subcategory";
  initial?: { name: string; description?: string };
  parentName?: string;
  takenNames: string[];
  onSave: (v: { name: string; description: string }) => Promise<void>;
  onClose: () => void;
}

export function NameDialog({ kind, initial, parentName, takenNames, onSave, onClose }: NameDialogProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const label = kind === "category" ? "Category" : "Subcategory";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const n = name.trim();
    if (!n) return setError(`Enter a ${kind} name.`);
    if (takenNames.some((t) => t.toLowerCase() === n.toLowerCase() && t.toLowerCase() !== initial?.name.toLowerCase()))
      return setError(`A ${kind} with this name already exists${parentName ? ` in ${parentName}` : ""}.`);
    setBusy(true);
    try {
      await onSave({ name: n, description });
      onClose();
    } catch (err) {
      setError(msg(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`${initial ? "Rename" : "Add"} ${label}`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="name-form" className="pri" disabled={busy}>
            {busy ? "Saving…" : initial ? "Save" : `Add ${label}`}
          </button>
        </>
      }
    >
      <form id="name-form" className="rform" onSubmit={submit} noValidate>
        {parentName && <p className="note">In category: <b>{parentName}</b></p>}
        <label>
          <span>{label} name <abbr title="required">*</abbr></span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError(""); }} maxLength={60} aria-invalid={!!error || undefined} />
        </label>
        {kind === "category" && (
          <label>
            <span>Short description</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} placeholder="Shown under the heading" />
          </label>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}

/* ---------- Delete a category or subcategory, never silently dropping resources ---------- */

interface DeleteDialogProps {
  kind: "category" | "subcategory";
  name: string;
  /** Resources inside the area being deleted. */
  affected: KnowledgeResource[];
  /** Subcategories inside the area being deleted (cannot be move targets). */
  excludedSubIds: Set<string>;
  categories: KnowledgeCategory[];
  subcategories: KnowledgeSubcategory[];
  onDelete: (policy: DeletePolicy) => Promise<void>;
  onClose: () => void;
}

export function DeleteAreaDialog({ kind, name, affected, excludedSubIds, categories, subcategories, onDelete, onClose }: DeleteDialogProps) {
  const targets = subcategories.filter((s) => !excludedSubIds.has(s.id));
  const [choice, setChoice] = useState<"move" | "delete">(targets.length ? "move" : "delete");
  const [target, setTarget] = useState(targets[0]?.id ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const n = affected.length;
  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "";

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      if (!n || choice === "delete") await onDelete({ kind: "delete" });
      else {
        const sub = targets.find((s) => s.id === target)!;
        await onDelete({ kind: "move", categoryId: sub.categoryId, subcategoryId: sub.id });
      }
      onClose();
    } catch (e) {
      setError(msg(e));
      setBusy(false);
    }
  };

  const blocked = busy || (n > 0 && ((choice === "move" && !target) || (choice === "delete" && !confirmed)));

  return (
    <Modal
      title={`Delete ${kind} “${name}”?`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn-danger" onClick={run} disabled={blocked}>
            {busy ? "Deleting…" : `Delete ${kind}`}
          </button>
        </>
      }
    >
      {n === 0 ? (
        <p>This {kind} has no resources{kind === "category" ? ". Its subcategories will be removed too" : ""}.</p>
      ) : (
        <fieldset className="policy">
          <legend>
            This {kind} contains <b>{n} resource{n === 1 ? "" : "s"}</b>. What should happen to {n === 1 ? "it" : "them"}?
          </legend>
          <label className="radio">
            <input type="radio" name="policy" checked={choice === "move"} onChange={() => setChoice("move")} disabled={!targets.length} />
            <span>Move {n === 1 ? "it" : "them"} to another subcategory</span>
          </label>
          {choice === "move" && (
            targets.length ? (
              <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Move resources to">
                {categories.map((c) => {
                  const subs = targets.filter((s) => s.categoryId === c.id);
                  return subs.length ? (
                    <optgroup key={c.id} label={c.name}>
                      {subs.map((s) => <option key={s.id} value={s.id}>{catName(s.categoryId)} › {s.name}</option>)}
                    </optgroup>
                  ) : null;
                })}
              </select>
            ) : (
              <p className="note">There is no other subcategory to move them to.</p>
            )
          )}
          <label className="radio">
            <input type="radio" name="policy" checked={choice === "delete"} onChange={() => setChoice("delete")} />
            <span>Delete {n === 1 ? "it" : "them"} permanently</span>
          </label>
          {choice === "delete" && (
            <label className="check">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              <span>I understand {n} resource{n === 1 ? "" : "s"} will be deleted for everyone.</span>
            </label>
          )}
        </fieldset>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  );
}

/* ---------- Manage one category and its subcategories ---------- */

interface ManagerProps {
  category: KnowledgeCategory;
  subcategories: KnowledgeSubcategory[];
  counts: Map<string, number>;
  onRenameCategory: () => void;
  onDeleteCategory: () => void;
  onAddSubcategory: () => void;
  onRenameSubcategory: (s: KnowledgeSubcategory) => void;
  onDeleteSubcategory: (s: KnowledgeSubcategory) => void;
  onClose: () => void;
}

export function CategoryManager(p: ManagerProps) {
  return (
    <Modal title={`Manage “${p.category.name}”`} onClose={p.onClose} footer={<button type="button" onClick={p.onClose}>Done</button>}>
      <div className="mgr-row mgr-cat">
        <div>
          <b>{p.category.name}</b>
          {p.category.description && <p className="note">{p.category.description}</p>}
        </div>
        <div className="mgr-actions">
          <button type="button" className="sm" onClick={p.onRenameCategory}>Rename</button>
          <button type="button" className="sm danger" onClick={p.onDeleteCategory}>Delete</button>
        </div>
      </div>
      <h3 className="mgr-h">Subcategories</h3>
      {p.subcategories.length === 0 && <p className="note">No subcategories yet. Resources need one.</p>}
      <ul className="mgr-list">
        {p.subcategories.map((s) => (
          <li key={s.id} className="mgr-row">
            <span>{s.name} <span className="count">{p.counts.get(s.id) ?? 0}</span></span>
            <div className="mgr-actions">
              <button type="button" className="sm" onClick={() => p.onRenameSubcategory(s)} aria-label={`Rename ${s.name}`}>Rename</button>
              <button type="button" className="sm danger" onClick={() => p.onDeleteSubcategory(s)} aria-label={`Delete ${s.name}`}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="sm" onClick={p.onAddSubcategory}>+ Add subcategory</button>
    </Modal>
  );
}
