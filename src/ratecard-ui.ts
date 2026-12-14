import type { Schema } from "./schema";
import { defaultRateCard, parseRateCard, type RateCard } from "./pricing";
import { download, readFile, store } from "./storage";

export function loadRateCard(schema: Schema): RateCard {
  const raw = store.loadRateCard();
  const base = defaultRateCard(schema.pricing_rules);
  if (!raw) return base;
  try {
    const c = parseRateCard(raw);
    return {
      ...c,
      addon_pcts: { ...base.addon_pcts, ...c.addon_pcts },
      duration_multipliers: { ...base.duration_multipliers, ...c.duration_multipliers },
    };
  } catch {
    return base;
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function numInput(value: number, onChange: (n: number) => void, attrs: Record<string, string> = {}): HTMLInputElement {
  const i = el("input", { type: "number", step: "any", ...attrs });
  i.value = String(value);
  i.addEventListener("input", () => {
    const n = Number(i.value);
    if (i.value !== "" && Number.isFinite(n)) onChange(n);
  });
  return i;
}

export function mountRateCard(root: HTMLElement, schema: Schema, onChange: () => void) {
  let card = loadRateCard(schema);
  const deliverables = schema.sections.flatMap((s) => s.fields).find((f) => f.id === "deliverables")!;
  const platforms = deliverables.item_fields!.find((f) => f.id === "platform")!.options!;
  const formats = deliverables.item_fields!.find((f) => f.id === "format")!.options!;

  const save = () => {
    store.saveRateCard(JSON.stringify(card));
    onChange();
  };

  const draw = () => {
    root.replaceChildren();
    const wrap = el("div", { class: "ratecard" });
    wrap.append(
      el("h2", {}, "Private rate card"),
      el("p", { class: "help" }, "Your rates stay in this browser. They are kept apart from your public media kit, so you can adjust pricing brand by brand. Export a copy to back it up."),
    );

    // Currency
    const cur = el("div", { class: "row" });
    const curSel = el("select", { "aria-label": "Rate card currency" });
    for (const c of ["CAD", "USD", "EUR", "GBP"]) curSel.append(el("option", { value: c }, c));
    curSel.value = card.currency;
    curSel.addEventListener("change", () => { card.currency = curSel.value; save(); });
    cur.append(el("label", {}, "Currency "), curSel);
    wrap.append(cur);

    // Base rates
    wrap.append(el("h3", {}, "Base rates (content creation, organic use)"));
    const rt = el("table", { class: "grid" });
    rt.append(Object.assign(el("tr"), { innerHTML: "<th>Platform</th><th>Format</th><th>Rate</th><th></th>" }));
    card.rates.forEach((r, i) => {
      const tr = el("tr");
      const p = el("select");
      for (const o of platforms) p.append(el("option", { value: o.value }, o.label));
      p.value = r.platform;
      p.addEventListener("change", () => { r.platform = p.value; save(); });
      const f = el("select");
      for (const o of formats) f.append(el("option", { value: o.value }, o.label));
      f.value = r.format;
      f.addEventListener("change", () => { r.format = f.value; save(); });
      const del = el("button", { type: "button", class: "small danger" }, "Remove");
      del.addEventListener("click", () => { card.rates.splice(i, 1); save(); draw(); });
      const cells = [p, f, numInput(r.rate, (n) => { r.rate = Math.max(0, n); save(); }, { min: "0", "aria-label": "Rate" }), del];
      for (const c of cells) { const td = el("td"); td.append(c); tr.append(td); }
      rt.append(tr);
    });
    wrap.append(rt);
    const addRate = el("button", { type: "button", class: "small" }, "+ Add rate");
    addRate.addEventListener("click", () => { card.rates.push({ platform: platforms[0].value, format: formats[0].value, rate: 0 }); save(); draw(); });
    wrap.append(addRate);

    // Brand adjustments
    wrap.append(el("h3", {}, "Brand-by-brand adjustments"), el("p", { class: "help" }, "Matched to the brand name in the contract form (trade name first, then legal name). Use a negative % for discounts."));
    const bt = el("table", { class: "grid" });
    bt.append(Object.assign(el("tr"), { innerHTML: "<th>Brand</th><th>Adjustment %</th><th>Private note</th><th></th>" }));
    card.brand_adjustments.forEach((b, i) => {
      const tr = el("tr");
      const name = el("input", { type: "text", "aria-label": "Brand" });
      name.value = b.brand;
      name.addEventListener("input", () => { b.brand = name.value; save(); });
      const note = el("input", { type: "text", "aria-label": "Note" });
      note.value = b.note ?? "";
      note.addEventListener("input", () => { b.note = note.value; save(); });
      const del = el("button", { type: "button", class: "small danger" }, "Remove");
      del.addEventListener("click", () => { card.brand_adjustments.splice(i, 1); save(); draw(); });
      for (const c of [name, numInput(b.pct, (n) => { b.pct = n; save(); }, { "aria-label": "Adjustment percent" }), note, del]) { const td = el("td"); td.append(c); tr.append(td); }
      bt.append(tr);
    });
    wrap.append(bt);
    const addBrand = el("button", { type: "button", class: "small" }, "+ Add brand");
    addBrand.addEventListener("click", () => { card.brand_adjustments.push({ brand: "", pct: 0 }); save(); draw(); });
    wrap.append(addBrand);

    // Usage add-ons
    wrap.append(el("h3", {}, "Usage pricing schedule"), el("p", { class: "help" }, `${schema.pricing_rules.notice} Source: ${schema.pricing_rules.source}`));
    const at = el("table", { class: "grid" });
    at.append(Object.assign(el("tr"), { innerHTML: "<th>Add-on (% of base)</th><th>Benchmark</th><th>Your %</th>" }));
    for (const a of schema.pricing_rules.addons) {
      const tr = el("tr");
      tr.append(el("td", {}, a.label), el("td", {}, a.note ?? `${a.pct_min}-${a.pct_max}%`));
      const td = el("td");
      td.append(numInput(card.addon_pcts[a.id] ?? a.pct_default, (n) => { card.addon_pcts[a.id] = n; save(); }, { min: "0", "aria-label": `${a.label} percent` }));
      tr.append(td);
      at.append(tr);
    }
    wrap.append(at);

    wrap.append(el("h3", {}, "Licence length multipliers (applied to paid add-ons)"));
    const dt = el("table", { class: "grid" });
    for (const [k, v] of Object.entries(card.duration_multipliers)) {
      if (k === "perpetual") continue;
      const tr = el("tr");
      tr.append(el("td", {}, k));
      const td = el("td");
      td.append(numInput(v, (n) => { card.duration_multipliers[k] = n; save(); }, { min: "0", "aria-label": `${k} multiplier` }));
      tr.append(td);
      dt.append(tr);
    }
    wrap.append(dt);

    const other = el("div", { class: "row" });
    other.append(
      el("label", {}, "Exclusivity, % of base per 30 days "),
      numInput(card.exclusivity_pct_per_30_days, (n) => { card.exclusivity_pct_per_30_days = n; save(); }, { min: "0" }),
      el("label", {}, " Rush, % of base "),
      numInput(card.rush_pct, (n) => { card.rush_pct = n; save(); }, { min: "0" }),
    );
    wrap.append(other, el("p", { class: "help" }, "No public benchmark for exclusivity. Set your own."));

    // Import / export
    const io = el("div", { class: "actions" });
    const exp = el("button", { type: "button" }, "Export rate card");
    exp.addEventListener("click", () => download("rate-card.json", JSON.stringify(card, null, 2), "application/json"));
    const impLabel = el("label", { class: "filebtn" }, "Import rate card");
    const imp = el("input", { type: "file", accept: "application/json" });
    imp.addEventListener("change", async () => {
      const file = imp.files?.[0];
      imp.value = "";
      if (!file) return;
      try {
        card = parseRateCard(await readFile(file));
        save();
        draw();
      } catch (e) {
        alert((e as Error).message);
      }
    });
    impLabel.append(imp);
    io.append(exp, impLabel);
    wrap.append(io);
    root.append(wrap);
  };
  draw();
}
