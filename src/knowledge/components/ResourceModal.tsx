import { useId, useState, type FormEvent } from "react";
import type { KnowledgeCategory, KnowledgeResource, KnowledgeSubcategory } from "../types";
import { LinkifiedContent } from "./LinkifiedContent";
import { Modal } from "./Modal";

export interface ResourceDraft {
  id?: string;
  categoryId: string;
  subcategoryId: string;
  title: string;
  owner: string;
  content: string;
}

interface Props {
  /** Undefined for a new resource. */
  resource?: KnowledgeResource;
  defaults: { categoryId: string; subcategoryId: string };
  categories: KnowledgeCategory[];
  subcategories: KnowledgeSubcategory[];
  protocols: readonly string[];
  onSave: (draft: ResourceDraft) => Promise<void>;
  onClose: () => void;
}

type Errors = Partial<Record<"categoryId" | "subcategoryId" | "title" | "content", string>>;

/** Add / Edit Resource dialog: Category, Subcategory, Title and one Content field. */
export function ResourceModal({ resource, defaults, categories, subcategories, protocols, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<ResourceDraft>(() =>
    resource
      ? { id: resource.id, categoryId: resource.categoryId, subcategoryId: resource.subcategoryId, title: resource.title, owner: resource.owner ?? "", content: resource.content }
      : { categoryId: defaults.categoryId, subcategoryId: defaults.subcategoryId, title: "", owner: "", content: "" },
  );
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const uid = useId();
  const editing = !!resource;
  const subs = subcategories.filter((s) => s.categoryId === draft.categoryId);

  const set = <K extends keyof ResourceDraft>(k: K, v: ResourceDraft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    if (errors[k as keyof Errors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!categories.some((c) => c.id === draft.categoryId)) e.categoryId = "Choose a category.";
    if (!subs.some((s) => s.id === draft.subcategoryId))
      e.subcategoryId = subs.length ? "Choose a subcategory." : "This category has no subcategories yet. Add one first.";
    if (!draft.title.trim()) e.title = "Enter a title.";
    if (!draft.content.trim()) e.content = "Enter some content.";
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (saving) return;
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await onSave(draft);
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save the resource.");
      setSaving(false);
    }
  };

  const field = (k: keyof Errors) => ({
    id: `${uid}-${k}`,
    "aria-invalid": !!errors[k] || undefined,
    "aria-describedby": errors[k] ? `${uid}-${k}-err` : undefined,
  });
  const err = (k: keyof Errors) =>
    errors[k] && (
      <span className="field-error" id={`${uid}-${k}-err`}>
        {errors[k]}
      </span>
    );

  return (
    <Modal
      title={editing ? "Edit Resource" : "Add Resource"}
      onClose={saving ? () => {} : onClose}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form={`${uid}-form`} className="pri" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save Changes" : "Add Resource"}
          </button>
        </>
      }
    >
      <form id={`${uid}-form`} className="rform" onSubmit={submit} noValidate>
        <div className="rform-row">
          <label htmlFor={`${uid}-categoryId`}>
            <span>Category <abbr title="required">*</abbr></span>
            <select
              {...field("categoryId")}
              value={draft.categoryId}
              onChange={(e) => {
                const cat = e.target.value;
                const firstSub = subcategories.find((s) => s.categoryId === cat)?.id ?? "";
                setDraft((d) => ({ ...d, categoryId: cat, subcategoryId: firstSub }));
                setErrors((x) => ({ ...x, categoryId: undefined, subcategoryId: undefined }));
              }}
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {err("categoryId")}
          </label>
          <label htmlFor={`${uid}-subcategoryId`}>
            <span>Subcategory <abbr title="required">*</abbr></span>
            <select {...field("subcategoryId")} value={draft.subcategoryId} onChange={(e) => set("subcategoryId", e.target.value)} disabled={!draft.categoryId}>
              <option value="">{draft.categoryId ? "Select a subcategory" : "Choose a category first"}</option>
              {subs.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {err("subcategoryId")}
          </label>
        </div>
        <div className="rform-row rform-title">
          <label htmlFor={`${uid}-title`}>
            <span>Title <abbr title="required">*</abbr></span>
            <input {...field("title")} value={draft.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. React Performance Optimization" maxLength={200} />
            {err("title")}
          </label>
          <label htmlFor={`${uid}-owner`}>
            <span>Owner</span>
            <input id={`${uid}-owner`} value={draft.owner} onChange={(e) => set("owner", e.target.value)} placeholder="Who maintains this" maxLength={80} />
          </label>
        </div>
        <label htmlFor={`${uid}-content`}>
          <span>Content <abbr title="required">*</abbr></span>
          <textarea
            {...field("content")}
            value={draft.content}
            onChange={(e) => set("content", e.target.value)}
            rows={12}
            placeholder={"Write notes, explanations and links together.\n\nUseful links:\n- Official Guide – https://react.dev/learn"}
          />
          <span className="hint">Web addresses starting with https:// become clickable links automatically.</span>
          {err("content")}
        </label>
        {draft.content.trim() && (
          <section className="preview" aria-label="Content preview">
            <p className="preview-label">Preview</p>
            <LinkifiedContent content={draft.content} protocols={protocols} />
          </section>
        )}
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
      </form>
    </Modal>
  );
}
