import { describe, expect, it } from "vitest";
import { SCHEMA } from "../src/documents";
import { derive, evaluate, prepare, validate, visibleData } from "../src/logic";
import { fullDeal } from "./fixtures";

const ids = (issues: { ruleId: string }[]) => issues.map((i) => i.ruleId);

describe("schema", () => {
  it("every condition ref resolves", () => {
    const refs = JSON.stringify(SCHEMA).match(/"ref":\s*"(\w+)"/g) ?? [];
    for (const r of refs) {
      const name = r.split('"')[3];
      expect(SCHEMA.conditions[name], name).toBeDefined();
    }
  });
  it("field ids are unique", () => {
    const all = SCHEMA.sections.flatMap((s) => s.fields.map((f) => f.id));
    expect(new Set(all).size).toBe(all.length);
  });
  it("never collects SIN/SSN", () => {
    const text = JSON.stringify(SCHEMA.sections).toLowerCase();
    expect(text).not.toMatch(/"id":\s*"[^"]*(sin|ssn|itin|bank)[^"]*"/);
  });
  it("kill fee fields have no default", () => {
    const f = SCHEMA.sections.flatMap((s) => s.fields).filter((f) => f.id.startsWith("kill_fee"));
    expect(f).toHaveLength(2);
    for (const x of f) expect(x.default).toBeUndefined();
  });
});

describe("conditions", () => {
  const ev = (c: object, d: object) => evaluate(c as never, d as never, SCHEMA);
  it("supports eq/ne/in/includes/compare", () => {
    expect(ev({ field: "a", eq: 1 }, { a: 1 })).toBe(true);
    expect(ev({ field: "a", ne: 1 }, { a: 1 })).toBe(false);
    expect(ev({ field: "a", in: ["x", "y"] }, { a: "y" })).toBe(true);
    expect(ev({ field: "a", includes: "x" }, { a: ["x"] })).toBe(true);
    expect(ev({ field: "a", gte: 5 }, { a: "5" })).toBe(true);
    expect(ev({ field: "a", lt_field: "b" }, { a: "2026-01-01", b: "2026-02-01" })).toBe(true);
    expect(ev({ field: "a", empty: true }, {})).toBe(true);
    expect(ev({ not: { field: "a", present: true } }, { a: "" })).toBe(true);
  });
  it("detects Quebec adhesion contracts", () => {
    const qc = fullDeal({ creator_region: "QC" });
    expect(ev({ ref: "quebec_adhesion" }, qc)).toBe(true);
    expect(ev({ ref: "quebec_adhesion" }, { ...qc, contract_negotiated: true })).toBe(false);
    expect(ev({ ref: "quebec_party" }, fullDeal())).toBe(false);
  });
});

describe("visibility", () => {
  it("drops hidden fields so stale answers never reach documents", () => {
    const d = visibleData(SCHEMA, fullDeal({ document_type: "gifting_release" }));
    expect(d.whitelisting).toBeUndefined();
    expect(d.base_fee).toBeUndefined();
    expect(d.exclusivity_category).toBeUndefined();
  });
  it("hides chained fields when the parent is hidden", () => {
    const d = visibleData(SCHEMA, fullDeal({ whitelisting: false, whitelisting_new_copy: true, whitelisting_copy_approval: 2 }));
    expect(d.whitelisting_copy_approval).toBeUndefined();
  });
  it("shows guardian fields only for minors", () => {
    expect(validate(SCHEMA, fullDeal()).some((i) => i.ruleId === "field:guardian_name")).toBe(false);
    expect(validate(SCHEMA, fullDeal({ creator_is_minor: true })).some((i) => i.ruleId === "field:guardian_name")).toBe(true);
  });
});

describe("derived values", () => {
  it("totals fees and splits deposit", () => {
    const d = derive(fullDeal());
    expect(d._total_fee).toBe(4400);
    expect(d._deposit_amount).toBe(2200);
    expect(d._balance_amount).toBe(2200);
    expect(d._age_of_majority).toBe(18);
  });
  it("uses 19 as age of majority in BC", () => {
    expect(derive(fullDeal({ creator_region: "BC" }))._age_of_majority).toBe(19);
  });
});

describe("validation", () => {
  it("full deal has no errors", () => {
    const errors = validate(SCHEMA, fullDeal()).filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
  });
  it("requires an explicit kill fee", () => {
    expect(ids(validate(SCHEMA, fullDeal({ kill_fee_pre_pct: undefined })))).toContain("field:kill_fee_pre_pct");
  });
  it("blocks English-only Quebec adhesion contracts", () => {
    expect(ids(validate(SCHEMA, fullDeal({ creator_region: "QC" })))).toContain("quebec-french-first");
    expect(ids(validate(SCHEMA, fullDeal({ creator_region: "QC", language: "fr_then_en" })))).not.toContain("quebec-french-first");
    expect(ids(validate(SCHEMA, fullDeal({ creator_region: "QC", contract_negotiated: true })))).not.toContain("quebec-french-first");
  });
  it("catches date order and late deliverables", () => {
    const i = ids(validate(SCHEMA, fullDeal({ campaign_end: "2026-03-15" })));
    expect(i).toContain("deliverable-after-campaign");
    expect(ids(validate(SCHEMA, fullDeal({ campaign_end: "2026-03-01" })))).toContain("dates-order");
  });
  it("warns on Reg 105 for Canadian brand paying US creator", () => {
    const i = ids(validate(SCHEMA, fullDeal({ creator_country: "US", creator_region: "NY", tax_form_type: "w9" })));
    expect(i).toContain("reg105");
  });
  it("flags wrong tax form for US brand paying non-US creator", () => {
    const i = ids(validate(SCHEMA, fullDeal({ brand_country: "US", brand_region: "CA", tax_form_type: "ca_none" })));
    expect(i).toContain("tax-form-nonus");
  });
  it("blocks paid channels in a gifting release", () => {
    expect(ids(validate(SCHEMA, fullDeal({ document_type: "gifting_release" })))).toContain("gifting-no-paid");
  });
  it("requires a deliverable row with valid sub-fields", () => {
    const i = ids(validate(SCHEMA, fullDeal({ deliverables: [{ platform: "tiktok" }] })));
    expect(i).toContain("field:deliverables[0].format");
  });
  it("prepare applies defaults", () => {
    expect(prepare(SCHEMA, {}).payment_terms_days).toBe(30);
  });
});
