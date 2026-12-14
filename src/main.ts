import "./styles.css";
import type { Field, FormData, Issue, Value } from "./schema";
import { evaluate, fieldVisible, prepare, sectionVisible, withDefaults } from "./logic";
import { COUNTRY_NAMES, findRegion, regionOptions } from "./jurisdictions";
import { SCHEMA, assemble, type Assembly } from "./documents";
import { toHtml } from "./preview";
import { download, readFile, store } from "./storage";
import { quote } from "./pricing";
import { loadRateCard, mountRateCard } from "./ratecard-ui";

const schema = SCHEMA;
let data: FormData = withDefaults(schema, store.loadAnswers() ?? { agreement_date: today() });
const touched = new Set<string>();
let lastAssembly: Assembly | null = null;

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const form = $<HTMLFormElement>("#form");

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

// ---------- options ----------

function optionsFor(f: Field, row?: Record<string, unknown>): { value: string; label: string }[] {
  if (f.options) return f.options;
  if (f.options_from === "countries") return Object.entries(COUNTRY_NAMES).map(([value, label]) => ({ value, label }));
  if (f.options_from?.startsWith("regions:")) {
    const src = f.options_from.slice("regions:".length);
    return regionOptions((row ?? data)[src] as string);
  }
  return [];
}

function fillSelect(sel: HTMLSelectElement, f: Field, value: unknown, row?: Record<string, unknown>) {
  sel.replaceChildren();
  sel.append(el("option", { value: "" }, "Choose…"));
  for (const o of optionsFor(f, row)) sel.append(el("option", { value: o.value }, o.label));
  sel.value = typeof value === "string" ? value : "";
}

// ---------- controls ----------

function parseInput(f: Field, raw: string): Value {
  if (f.type === "number" || f.type === "money") return raw === "" ? undefined : Number(raw);
  return raw === "" ? undefined : raw;
}

function control(f: Field, value: unknown, onChange: (v: Value) => void, idPrefix: string, row?: Record<string, unknown>): HTMLElement {
  const id = `${idPrefix}${f.id}`;
  switch (f.type) {
    case "textarea": {
      const t = el("textarea", { id, rows: "3" });
      if (f.placeholder) t.placeholder = f.placeholder;
      t.value = typeof value === "string" ? value : "";
      t.addEventListener("input", () => onChange(parseInput(f, t.value)));
      return t;
    }
    case "select": {
      const s = el("select", { id });
      fillSelect(s, f, value, row);
      s.addEventListener("change", () => onChange(parseInput(f, s.value)));
      return s;
    }
    case "boolean": {
      const wrap = el("div", { class: "yesno", role: "radiogroup", id });
      for (const [label, v] of [["Yes", true], ["No", false]] as const) {
        const r = el("input", { type: "radio", name: id, value: String(v) });
        r.checked = value === v;
        r.addEventListener("change", () => onChange(v));
        const l = el("label");
        l.append(r, document.createTextNode(` ${label}`));
        wrap.append(l);
      }
      return wrap;
    }
    case "multiselect": {
      const wrap = el("div", { class: "checks", id });
      const current = new Set(Array.isArray(value) ? (value as string[]) : []);
      for (const o of optionsFor(f)) {
        const c = el("input", { type: "checkbox", value: o.value });
        c.checked = current.has(o.value);
        c.addEventListener("change", () => {
          const vals = [...wrap.querySelectorAll<HTMLInputElement>("input:checked")].map((x) => x.value);
          onChange(vals.length ? vals : undefined);
        });
        const l = el("label");
        l.append(c, document.createTextNode(` ${o.label}`));
        wrap.append(l);
      }
      return wrap;
    }
    default: {
      const type = f.type === "money" ? "number" : f.type;
      const i = el("input", { id, type });
      if (f.type === "money") i.step = "0.01";
      if (f.type === "number") i.step = "any";
      if (f.min !== undefined) i.min = String(f.min);
      if (f.max !== undefined) i.max = String(f.max);
      if (f.placeholder) i.placeholder = f.placeholder;
      i.value = value === undefined || value === null ? "" : String(value);
      i.addEventListener("input", () => onChange(parseInput(f, i.value)));
      return i;
    }
  }
}

function setValue(id: string, v: Value) {
  if (v === undefined) delete data[id];
  else data[id] = v;
  touched.add(id);
  // A country change invalidates the region chosen under it.
  for (const s of schema.sections) {
    for (const f of s.fields) {
      if (f.options_from === `regions:${id}`) {
        const regionSel = document.getElementById(`f_${f.id}`) as HTMLSelectElement | null;
        if (data[f.id] && !findRegion(v as string, data[f.id] as string)) delete data[f.id];
        if (regionSel) fillSelect(regionSel, f, data[f.id]);
      }
    }
  }
  scheduleRefresh();
}

// ---------- repeater ----------

function repeater(f: Field): HTMLElement {
  const wrap = el("div", { class: "repeater", id: `f_${f.id}` });
  const rows = () => (Array.isArray(data[f.id]) ? (data[f.id] as Record<string, unknown>[]) : []);
  const draw = () => {
    wrap.replaceChildren();
    rows().forEach((row, i) => {
      const r = el("div", { class: "rep-row" });
      for (const sub of f.item_fields ?? []) {
        const cell = el("div", { class: `rep-cell rep-${sub.id}` });
        const lab = el("label", { for: `f_${f.id}_${i}_${sub.id}` }, sub.label);
        cell.append(lab, control(sub, row[sub.id], (v) => {
          const list = rows().map((x) => ({ ...x }));
          if (v === undefined) delete list[i][sub.id];
          else list[i][sub.id] = v;
          data[f.id] = list as Value;
          touched.add(f.id);
          scheduleRefresh();
        }, `f_${f.id}_${i}_`, row));
        r.append(cell);
      }
      const del = el("button", { type: "button", class: "small danger", "aria-label": `Remove deliverable ${i + 1}` }, "Remove");
      del.addEventListener("click", () => {
        data[f.id] = rows().filter((_, j) => j !== i) as Value;
        draw();
        scheduleRefresh();
      });
      r.append(del);
      wrap.append(r);
    });
    const add = el("button", { type: "button", class: "small" }, "+ Add deliverable");
    add.addEventListener("click", () => {
      const blank: Record<string, unknown> = {};
      for (const sub of f.item_fields ?? []) if (sub.default !== undefined) blank[sub.id] = sub.default;
      data[f.id] = [...rows(), blank] as Value;
      draw();
      scheduleRefresh();
    });
    wrap.append(add);
  };
  draw();
  return wrap;
}

// ---------- form ----------

function buildForm() {
  form.replaceChildren();
  for (const s of schema.sections) {
    const fs = el("fieldset", { "data-section": s.id });
    fs.append(el("legend", {}, s.title));
    if (s.description) fs.append(el("p", { class: "section-desc" }, s.description));
    for (const f of s.fields) {
      const w = el("div", { class: `field type-${f.type}`, "data-field": f.id });
      const lab = el("label", { for: `f_${f.id}`, class: "field-label" }, f.label);
      if (f.required) lab.append(el("span", { class: "req", "aria-hidden": "true" }, " *"));
      w.append(lab);
      w.append(f.type === "repeater" ? repeater(f) : control(f, data[f.id], (v) => setValue(f.id, v), "f_"));
      if (f.help) w.append(el("p", { class: "help" }, f.help));
      w.append(el("p", { class: "dyn-help help" }));
      w.append(el("p", { class: "err", role: "alert" }));
      fs.append(w);
    }
    form.append(fs);
  }
}

// ---------- refresh ----------

let timer: number | undefined;
function scheduleRefresh() {
  window.clearTimeout(timer);
  timer = window.setTimeout(refresh, 120);
}

function refresh() {
  store.saveAnswers(data);
  const withDef = withDefaults(schema, data);
  for (const s of schema.sections) {
    const fs = form.querySelector<HTMLElement>(`[data-section="${s.id}"]`)!;
    fs.hidden = !sectionVisible(s, withDef, schema);
    for (const f of s.fields) {
      const w = fs.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!;
      w.hidden = !fieldVisible(f, withDef, schema);
    }
  }
  const region = findRegion(withDef.creator_country as string, withDef.creator_region as string);
  const ageHelp = form.querySelector<HTMLElement>('[data-field="creator_is_minor"] .dyn-help');
  if (ageHelp) ageHelp.textContent = region ? `Age of majority in ${region.name.replace(/^the /, "")}: ${region.ageOfMajority} (verify).` : "";

  lastAssembly = assemble(data);
  showIssues(lastAssembly.issues);
  showNotes(lastAssembly);
  showQuote();
  $("#preview").innerHTML = lastAssembly.docs.map((d) => `<article class="doc lang-${d.lang}">${toHtml(d.markdown)}</article>`).join("");
}

function showIssues(issues: Issue[]) {
  form.querySelectorAll<HTMLElement>(".field").forEach((w) => {
    w.classList.remove("invalid");
    w.querySelector(".err")!.textContent = "";
  });
  for (const i of issues) {
    if (!i.ruleId.startsWith("field:")) continue;
    const id = i.fields[0].split("[")[0];
    if (!touched.has(id)) continue;
    const w = form.querySelector<HTMLElement>(`[data-field="${id}"]`);
    if (w && !w.hidden) {
      w.classList.add("invalid");
      w.querySelector(".err")!.textContent = i.message;
    }
  }
  const box = $("#status");
  box.replaceChildren(el("h2", {}, "Checks"));
  const a = lastAssembly!;
  const errors = issues.filter((i) => i.severity === "error");
  const summary = el("p", { class: a.draftReasons.length ? "badge draft" : "badge ready" },
    a.draftReasons.length ? `Draft: ${a.draftReasons.join(" ")}` : "Ready to export. Still have a lawyer review it.");
  box.append(summary);
  const list = el("ul", { class: "issues" });
  const order = { error: 0, warning: 1, info: 2 } as const;
  const crossRules = issues.filter((i) => !i.ruleId.startsWith("field:"));
  const fieldErrors = errors.filter((i) => i.ruleId.startsWith("field:"));
  for (const i of [...crossRules].sort((x, y) => order[x.severity] - order[y.severity])) {
    list.append(el("li", { class: i.severity }, i.message));
  }
  if (fieldErrors.length) {
    const li = el("li", { class: "error" }, `${fieldErrors.length} required or invalid field(s): `);
    li.append(el("span", { class: "muted" }, fieldErrors.slice(0, 6).map((i) => i.message.replace(/ is required\.$/, "")).join("; ") + (fieldErrors.length > 6 ? "…" : "")));
    list.append(li);
  }
  box.append(list);
}

function showNotes(a: Assembly) {
  const box = $("#notes");
  box.replaceChildren(el("h2", {}, "Jurisdiction notes"));
  if (!a.notes.length) {
    box.append(el("p", { class: "muted" }, "No province- or state-specific notes for the selected places. (State coverage is partial.)"));
    return;
  }
  const ul = el("ul", { class: "notes" });
  for (const n of a.notes) {
    const li = el("li", {}, n.text);
    if (n.verify) li.append(el("span", { class: "verify" }, " Verify"));
    ul.append(li);
  }
  box.append(ul);
}

function showQuote() {
  const box = $("#quote");
  box.replaceChildren(el("h2", {}, "Pricing calculator"));
  const prepared = prepare(schema, data);
  if (!evaluate({ ref: "is_paid_deal" }, prepared, schema)) {
    box.append(el("p", { class: "muted" }, "Pricing applies to paid brand deals."));
    return;
  }
  const card = loadRateCard(schema);
  if (!card.rates.length) {
    box.append(el("p", { class: "muted" }, "Add your rates on the Private rate card tab to get a suggested fee. Rates never appear in the contract unless you apply them."));
    return;
  }
  const q = quote(schema, card, prepared);
  const t = el("table", { class: "quote" });
  for (const l of q.lines) {
    const tr = el("tr");
    tr.append(el("td", {}, l.label), el("td", { class: "num" }, l.amount.toFixed(2)));
    if (l.detail) tr.title = l.detail;
    t.append(tr);
  }
  const tot = el("tr", { class: "total" });
  tot.append(el("td", {}, `Suggested total (${q.currency})`), el("td", { class: "num" }, q.total.toFixed(2)));
  t.append(tot);
  box.append(t);
  if (q.missing_rates.length) box.append(el("p", { class: "warn" }, `No rate for: ${q.missing_rates.join(", ")}.`));
  if (q.currency !== (prepared.currency ?? q.currency)) box.append(el("p", { class: "warn" }, `Rate card is in ${q.currency}; the deal is in ${prepared.currency}. Convert before applying.`));
  box.append(el("p", { class: "help" }, q.notice));
  const apply = el("button", { type: "button", class: "small" }, "Apply to fee fields");
  apply.addEventListener("click", () => {
    data.base_fee = q.base_fee;
    data.usage_fee = q.usage_fee || undefined;
    if (prepared.exclusivity === true) data.exclusivity_fee = q.exclusivity_fee || undefined;
    for (const id of ["base_fee", "usage_fee", "exclusivity_fee"]) {
      const i = document.getElementById(`f_${id}`) as HTMLInputElement | null;
      if (i) i.value = data[id] === undefined ? "" : String(data[id]);
    }
    scheduleRefresh();
  });
  box.append(apply);
}

// ---------- actions ----------

function slug(s: unknown): string {
  return String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "draft";
}

$("#download").addEventListener("click", async () => {
  for (const s of schema.sections) for (const f of s.fields) touched.add(f.id);
  refresh();
  const a = lastAssembly!;
  if (a.draftReasons.length && !confirm(`This will export a watermarked DRAFT:\n\n- ${a.draftReasons.join("\n- ")}\n\nContinue?`)) return;
  const btn = $<HTMLButtonElement>("#download");
  btn.disabled = true;
  try {
    const { renderPdf } = await import("./pdf");
    const bytes = await renderPdf(a, { title: a.docs[0]?.title ?? "Contract", version: `v${schema.schema_version}` });
    download(`${slug(data.document_type)}-${slug(data.brand_trade_name || data.brand_legal_name)}-${data.agreement_date ?? today()}.pdf`, bytes as BlobPart, "application/pdf");
  } catch (e) {
    alert(`Could not build the PDF: ${(e as Error).message}`);
  } finally {
    btn.disabled = false;
  }
});

$("#save").addEventListener("click", () => {
  download(`answers-${slug(data.brand_legal_name)}.json`, JSON.stringify({ format: "ai-media-kit/answers", schema_version: schema.schema_version, data }, null, 2), "application/json");
});

$<HTMLInputElement>("#load").addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await readFile(file));
    if (parsed?.format !== "ai-media-kit/answers" || typeof parsed.data !== "object") throw new Error("Not an answers file from this app.");
    data = withDefaults(schema, parsed.data as FormData);
    buildForm();
    refresh();
  } catch (err) {
    alert((err as Error).message);
  }
});

$("#clear").addEventListener("click", () => {
  if (!confirm("Clear every answer on this device? Your rate card is kept.")) return;
  store.clearAnswers();
  data = withDefaults(schema, { agreement_date: today() });
  touched.clear();
  buildForm();
  refresh();
});

// ---------- tabs ----------

document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    document.querySelectorAll<HTMLElement>(".tabpanel").forEach((p) => (p.hidden = p.id !== b.dataset.tab));
    if (b.dataset.tab === "builder") refresh();
  }),
);

buildForm();
mountRateCard($("#ratecard"), schema, () => scheduleRefresh());
refresh();
