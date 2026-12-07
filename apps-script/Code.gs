/**
 * Tech Hub Knowledge Repository: Google Sheets backend.
 *
 * Tabs (created automatically by setup() or on first request):
 *   Categories     id | name | description | order
 *   Subcategories  id | categoryId | name | order
 *   Resources      id | categoryId | subcategoryId | title | owner | content | createdAt | updatedAt | order
 *
 * Deploy as a Web App: Execute as "Me", Who has access "Anyone".
 *   GET   -> { ok: true, categories, subcategories, resources }
 *   POST  -> { action, payload }  (body sent as text/plain JSON) -> { ok: true } or { ok: false, error }
 *
 * The repository is open by design: anyone with the site URL can add, edit and delete.
 */

/* ============================== CONSTANTS ============================= */

const SHEETS = {
  categories: { name: "Categories", headers: ["id", "name", "description", "order"] },
  subcategories: { name: "Subcategories", headers: ["id", "categoryId", "name", "order"] },
  resources: {
    name: "Resources",
    headers: ["id", "categoryId", "subcategoryId", "title", "owner", "content", "createdAt", "updatedAt", "order"],
  },
};

const LIMITS = { name: 60, description: 160, title: 200, owner: 80, content: 49000, batch: 500 };
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/;

/* ============================== ENTRY POINTS ============================= */

/** Run once from the editor to create the tabs and grant permissions. */
function setup() {
  Object.keys(SHEETS).forEach(function (k) {
    sheet_(SHEETS[k]);
  });
}

function doGet() {
  try {
    return json_({
      ok: true,
      categories: readAll_(SHEETS.categories),
      subcategories: readAll_(SHEETS.subcategories),
      resources: readAll_(SHEETS.resources),
    });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "Request body is not valid JSON." });
  }
  const handler = ACTIONS[body.action];
  if (!handler) return json_({ ok: false, error: "Unknown action: " + body.action });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: "The sheet is busy. Please try again." });
  try {
    handler(body.payload || {});
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ================================ ACTIONS ================================ */

const ACTIONS = {
  saveCategory: function (p) {
    upsert_(SHEETS.categories, [category_(p)]);
  },
  deleteCategory: function (p) {
    deleteIds_(SHEETS.categories, [id_(p.id)]);
  },
  saveSubcategory: function (p) {
    upsert_(SHEETS.subcategories, [subcategory_(p)]);
  },
  deleteSubcategory: function (p) {
    deleteIds_(SHEETS.subcategories, [id_(p.id)]);
  },
  saveResources: function (p) {
    upsert_(SHEETS.resources, list_(p.list).map(resource_));
  },
  deleteResources: function (p) {
    deleteIds_(SHEETS.resources, list_(p.ids).map(id_));
  },
  saveTaxonomy: function (p) {
    upsert_(SHEETS.categories, list_(p.categories).map(category_));
    upsert_(SHEETS.subcategories, list_(p.subcategories).map(subcategory_));
  },
};

/* =============================== VALIDATION =============================== */

function id_(v) {
  const s = String(v == null ? "" : v);
  if (!ID_RE.test(s)) throw new Error("Invalid id.");
  return s;
}

function text_(v, field, max, required) {
  const s = String(v == null ? "" : v);
  if (required && !s.trim()) throw new Error("Missing " + field + ".");
  if (s.length > max) throw new Error(field + " is too long (max " + max + " characters).");
  return s;
}

function order_(v) {
  return v === undefined || v === null || v === "" || isNaN(Number(v)) ? "" : Number(v);
}

function list_(v) {
  if (!Array.isArray(v)) throw new Error("Expected a list.");
  if (v.length > LIMITS.batch) throw new Error("Too many items in one request.");
  return v;
}

function category_(p) {
  return {
    id: id_(p.id),
    name: text_(p.name, "Category name", LIMITS.name, true),
    description: text_(p.description, "Description", LIMITS.description, false),
    order: order_(p.order),
  };
}

function subcategory_(p) {
  return {
    id: id_(p.id),
    categoryId: id_(p.categoryId),
    name: text_(p.name, "Subcategory name", LIMITS.name, true),
    order: order_(p.order),
  };
}

function resource_(p) {
  return {
    id: id_(p.id),
    categoryId: id_(p.categoryId),
    subcategoryId: id_(p.subcategoryId),
    title: text_(p.title, "Title", LIMITS.title, true),
    owner: text_(p.owner, "Owner", LIMITS.owner, false),
    content: text_(p.content, "Content", LIMITS.content, true),
    createdAt: text_(p.createdAt, "createdAt", 40, true),
    updatedAt: text_(p.updatedAt, "updatedAt", 40, true),
    order: order_(p.order),
  };
}

/* ================================ SHEET I/O ================================ */

function sheet_(def) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(def.name);
  if (!sh) {
    sh = ss.insertSheet(def.name);
    sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight("bold");
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Column positions by header name, so columns can be reordered in the sheet. */
function columns_(sh, def) {
  const header = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  const cols = {};
  def.headers.forEach(function (h) {
    let i = header.indexOf(h);
    if (i < 0) {
      // Missing column (e.g. added in a newer version): append it.
      i = header.length;
      header.push(h);
      sh.getRange(1, i + 1).setValue(h).setFontWeight("bold");
    }
    cols[h] = i;
  });
  return { cols: cols, width: header.length };
}

function readAll_(def) {
  const sh = sheet_(def);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const c = columns_(sh, def);
  const rows = sh.getRange(2, 1, last - 1, c.width).getValues();
  return rows
    .filter(function (r) {
      return String(r[c.cols.id]).trim() !== "";
    })
    .map(function (r) {
      const o = {};
      def.headers.forEach(function (h) {
        const v = r[c.cols[h]];
        o[h] = v instanceof Date ? v.toISOString() : v;
      });
      return o;
    });
}

/**
 * Text cells are written with a leading apostrophe so Sheets stores them as
 * plain text: content starting with = + - @ never becomes a formula, and
 * dates or numbers in text are never reformatted.
 */
function cell_(v) {
  if (typeof v === "number") return v;
  const s = String(v == null ? "" : v);
  return s === "" ? "" : "'" + s;
}

function upsert_(def, items) {
  if (!items.length) return;
  const sh = sheet_(def);
  const c = columns_(sh, def);
  const last = sh.getLastRow();
  const ids = last < 2 ? [] : sh.getRange(2, c.cols.id + 1, last - 1, 1).getValues().map(function (r) {
    return String(r[0]);
  });
  const toRow = function (item, existing) {
    const row = existing ? existing.slice() : new Array(c.width).fill("");
    def.headers.forEach(function (h) {
      row[c.cols[h]] = cell_(item[h]);
    });
    return row;
  };
  const appended = [];
  items.forEach(function (item) {
    const i = ids.indexOf(item.id);
    if (i >= 0) {
      const range = sh.getRange(i + 2, 1, 1, c.width);
      range.setValues([toRow(item, range.getValues()[0])]);
    } else {
      appended.push(toRow(item));
      ids.push(item.id);
    }
  });
  if (appended.length) sh.getRange(sh.getLastRow() + 1, 1, appended.length, c.width).setValues(appended);
}

function deleteIds_(def, ids) {
  if (!ids.length) return;
  const sh = sheet_(def);
  const c = columns_(sh, def);
  const last = sh.getLastRow();
  if (last < 2) return;
  const col = sh.getRange(2, c.cols.id + 1, last - 1, 1).getValues();
  // Delete from the bottom so row numbers stay valid.
  for (let i = col.length - 1; i >= 0; i--) {
    if (ids.indexOf(String(col[i][0])) >= 0) sh.deleteRow(i + 2);
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
