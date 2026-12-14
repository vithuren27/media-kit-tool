import { describe, expect, it } from "vitest";
import { SCHEMA, assemble, assembleInvoice, type Assembly } from "../src/documents";
import { addDays, prepare, termEnd, validate, withDefaults } from "../src/logic";
import { computeInvoice } from "../src/invoice";
import { quote, defaultRateCard } from "../src/pricing";
import { INVOICE, ambassadorDeal, collabDeal, fullDeal } from "./fixtures";
import type { FormData } from "../src/schema";

const text = (a: Pick<Assembly, "docs">) => a.docs.map((d) => d.markdown).join("\n");
const ruleIds = (issues: { ruleId: string }[]) => issues.map((i) => i.ruleId);

function clean(t: string) {
  expect(t).not.toMatch(/\{\{|\}\}/);
  expect(t).not.toMatch(/\bundefined\b|\bnull\b|NaN|\[object Object\]/);
  expect(t).not.toMatch(/[-]/);
}

describe("date helpers", () => {
  it("adds days across months and years in UTC", () => {
    expect(addDays("2026-03-25", 30)).toBe("2026-04-24");
    expect(addDays("2026-12-20", 15)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("ends a term the day before the same date N months later", () => {
    expect(termEnd("2026-03-01", 6)).toBe("2026-08-31");
    expect(termEnd("2026-01-15", 12)).toBe("2027-01-14");
    // No February 31st: a one-month term from January 31 covers all of February.
    expect(termEnd("2026-01-31", 1)).toBe("2026-02-28");
  });
});

describe("ambassador agreement", () => {
  const a = assemble(ambassadorDeal());
  const t = text(a);

  it("renders completely", () => {
    expect(a.blanks).toEqual([]);
    expect(a.draftReasons).toEqual([]);
    clean(t);
    expect(a.docs.map((d) => d.id)).toEqual(["ambassador_agreement", "campaign_brief", "whitelisting_addendum", "exclusivity_addendum"]);
    expect(t).toContain("# Ambassador Agreement");
  });

  it("totals the retainer over the term plus one-time fees", () => {
    const d = prepare(SCHEMA, ambassadorDeal());
    expect(d._retainer_total).toBe(15000);
    expect(d._total_fee).toBe(16400);
    expect(d._term_end).toBe("2026-08-31");
    expect(t).toContain("CAD 16,400.00");
    expect(t).toContain("August 31, 2026");
  });

  it("uses a monthly deliverables table without go-live dates", () => {
    expect(t).toContain("| # | Platform | Format | Qty per month | Stays live | Notes |");
    expect(t).not.toContain("Go-live / delivery");
  });

  it("refers to the ambassador agreement in its addenda", () => {
    const addenda = a.docs.filter((d) => d.id.endsWith("_addendum")).map((d) => d.markdown).join("\n");
    expect(addenda).toContain("Ambassador Agreement");
    expect(addenda).not.toContain("Brand Deal Agreement");
  });

  it("flags performance targets and commission for review", () => {
    expect(ruleIds(a.issues)).toEqual(expect.arrayContaining(["ambassador-kpis", "ambassador-commission-review"]));
  });

  it("drops optional clauses that are switched off", () => {
    const plain = text(assemble(ambassadorDeal({
      ambassador_appearance_days: undefined, ambassador_commission_pct: undefined, ambassador_bonus: undefined,
      ambassador_kpis: undefined, ambassador_convenience_termination: "none", ambassador_renewal: "mutual",
    })));
    clean(plain);
    expect(plain).not.toMatch(/## \d+\. Appearances/);
    expect(plain).not.toMatch(/commission of/);
    expect(t).toMatch(/## \d+\. Appearances/);
    expect(t).toContain("a commission of 10%");
  });

  it("renders with every renewal, termination, timing and reporting option", () => {
    for (const ambassador_renewal of ["mutual", "auto", "option"]) {
      for (const ambassador_convenience_termination of ["mutual", "brand_only", "none"]) {
        for (const ambassador_payment_timing of ["in_advance", "in_arrears"]) {
          for (const ambassador_reporting of ["monthly", "end", "none"]) {
            const x = assemble(ambassadorDeal({ ambassador_renewal, ambassador_convenience_termination, ambassador_payment_timing, ambassador_reporting }));
            expect(x.blanks).toEqual([]);
            clean(text(x));
          }
        }
      }
    }
  });

  it("suggests a monthly retainer from the rate card", () => {
    const card = { ...defaultRateCard(SCHEMA.pricing_rules), currency: "CAD", rates: [
      { platform: "instagram", format: "short_video", rate: 800 },
      { platform: "instagram", format: "story", rate: 150 },
    ] };
    const q = quote(SCHEMA, card, prepare(SCHEMA, ambassadorDeal()));
    expect(q.retainer_monthly).toBe(2 * 800 + 4 * 150);
    expect(q.base_fee).toBe(6 * (2 * 800 + 4 * 150));
  });
});

describe("creator collaboration agreement", () => {
  const a = assemble(collabDeal());
  const t = text(a);

  it("renders completely, without brand-deal documents", () => {
    expect(a.blanks).toEqual([]);
    clean(t);
    expect(a.docs.map((d) => d.id)).toEqual(["collab_agreement"]);
    expect(t).toContain("# Creator Collaboration Agreement");
    expect(t).toContain("Jamie Chen");
    expect(t).not.toContain("Maple Oat Foods Inc. (the \"**Brand**\")");
  });

  it("states the split both ways", () => {
    expect(t).toContain("60% to the Lead Creator and 40% to the Collaborator");
  });

  it("shows who posts each deliverable", () => {
    expect(t).toContain("| # | Platform | Format | Qty | Go-live | Posted by | Notes |");
    expect(t).toMatch(/\| Collaborator \|/);
  });

  it("warns about the sponsor agreement, partnership risk and tax", () => {
    expect(ruleIds(a.issues)).toEqual(expect.arrayContaining(["collab-sponsor", "collab-split-partnership", "collab-tax"]));
  });

  it("hides brand-only fields from validation", () => {
    const issues = validate(SCHEMA, collabDeal({ brand_legal_name: undefined, base_fee: undefined, payment_structure: undefined }));
    expect(issues.filter((i) => i.severity === "error")).toEqual([]);
  });

  it("renders every money, cost and ownership model", () => {
    const models: FormData[] = [
      { collab_money_model: "none", collab_sponsored: false },
      { collab_money_model: "split", collab_split_scope: "all_project_revenue" },
      { collab_money_model: "flat_fee", collab_fee: 750 },
    ];
    for (const m of models) {
      for (const collab_expense_split of ["own", "equal", "lead"]) {
        for (const collab_ownership of ["each_owns", "lead_owns"]) {
          for (const collab_takedown of [true, false]) {
            const x = assemble(collabDeal({ ...m, collab_expense_split, collab_ownership, collab_takedown }));
            expect(x.blanks).toEqual([]);
            clean(text(x));
          }
        }
      }
    }
  });

  it("asks for the collaborator's guardian when the collaborator is a minor", () => {
    const x = assemble(collabDeal({ collaborator_is_minor: true }));
    expect(x.blanks.length).toBeGreaterThan(0);
    const y = assemble(collabDeal({ collaborator_is_minor: true, collaborator_guardian_name: "Sam Chen" }));
    expect(y.blanks).toEqual([]);
    expect(text(y)).toContain("Sam Chen, the Collaborator's parent or guardian");
  });

  it("puts the French placeholder first for Quebec", () => {
    const x = assemble(collabDeal({ language: "fr_then_en", collaborator_region: "QC" }));
    expect(x.docs[0].lang).toBe("fr");
    expect(x.draftReasons).toContain("French text is pending counsel.");
  });

  it("has no pricing or invoice", () => {
    expect(assembleInvoice(collabDeal()).available).toBe(false);
  });
});

describe("invoice", () => {
  const deal = (o: FormData = {}) => fullDeal({ ...INVOICE, ...o });
  const calc = (o: FormData = {}) => computeInvoice(prepare(SCHEMA, deal(o)));

  it("charges Ontario HST on the full fee", () => {
    const c = calc();
    expect(c.subtotal).toBe(4400);
    expect(c.taxes).toEqual([{ label: "HST (13%)", amount: 572 }]);
    expect(c.total).toBe(4972);
  });

  it("uses the brand's province", () => {
    expect(calc({ brand_region: "BC" }).taxes).toEqual([{ label: "GST (5%)", amount: 220 }]);
    expect(calc({ brand_region: "NS" }).taxes).toEqual([{ label: "HST (14%)", amount: 616 }]);
    const qc = calc({ brand_region: "QC" });
    expect(qc.taxes).toEqual([{ label: "GST (5%)", amount: 220 }, { label: "QST (9.975%)", amount: 438.9 }]);
    expect(qc.total).toBe(5058.9);
  });

  it("zero-rates a brand outside Canada", () => {
    const c = calc({ brand_country: "US", brand_region: "NY" });
    expect(c.taxes).toEqual([{ label: "GST/HST (0%, zero-rated)", amount: 0 }]);
    expect(c.total).toBe(4400);
    expect(c.notes.join(" ")).toMatch(/zero-rated/);
  });

  it("splits deposit and balance", () => {
    expect(calc({ invoice_for: "deposit" }).subtotal).toBe(2200);
    expect(calc({ invoice_for: "balance", deposit_pct: 30 }).subtotal).toBe(3080);
  });

  it("does not tax reimbursed expenses", () => {
    const c = calc({ invoice_expenses: 100 });
    expect(c.subtotal).toBe(4500);
    expect(c.taxes[0].amount).toBe(572);
    expect(c.total).toBe(5072);
  });

  it("supports a custom tax and a custom line", () => {
    const c = calc({ invoice_tax_mode: "custom", invoice_tax_label: "Sales tax", invoice_tax_rate: 8, invoice_for: "custom", invoice_custom_description: "Extra revision round", invoice_custom_amount: 250 });
    expect(c.lines).toEqual([{ description: "Extra revision round", amount: 250, taxable: true }]);
    expect(c.taxes).toEqual([{ label: "Sales tax (8%)", amount: 20 }]);
    expect(c.total).toBe(270);
  });

  it("bills one ambassador month, optionally with the one-time fees", () => {
    const amb = (o: FormData) => computeInvoice(prepare(SCHEMA, ambassadorDeal({ ...INVOICE, invoice_for: "retainer_month", invoice_period: "March 2026", ...o })));
    expect(amb({}).subtotal).toBe(2500);
    expect(amb({ invoice_include_one_time: true }).subtotal).toBe(3900);
    expect(amb({}).lines[0].description).toBe("Monthly retainer: March 2026");
  });

  it("renders a complete invoice document", () => {
    const inv = assembleInvoice(deal());
    expect(inv.available).toBe(true);
    expect(inv.blanks).toEqual([]);
    const t = text(inv);
    clean(t);
    expect(t).toContain("2026-007");
    expect(t).toContain("April 24, 2026");
    expect(t).toContain("4,972.00");
    expect(t).toContain("123456789RT0001");
    expect(inv.docs[0].title).toBe("Invoice 2026-007");
  });

  it("validates only invoice fields and rules", () => {
    const issues = validate(SCHEMA, deal({ invoice_number: undefined }), "invoice");
    expect(issues.some((i) => i.fields.includes("invoice_number"))).toBe(true);
    expect(issues.some((i) => i.fields.includes("brand_legal_name"))).toBe(false);
    // Contract checks ignore the invoice section.
    expect(validate(SCHEMA, deal({ invoice_number: undefined })).some((i) => i.fields.includes("invoice_number"))).toBe(false);
  });

  it("warns when tax is charged without a registration number", () => {
    const issues = validate(SCHEMA, deal({ sales_tax_registered: false, sales_tax_number: undefined }), "invoice");
    expect(ruleIds(issues)).toContain("invoice-tax-unregistered");
  });

  it("is not offered for gifting releases or NDAs", () => {
    expect(assembleInvoice(fullDeal({ document_type: "gifting_release" })).available).toBe(false);
    expect(assembleInvoice(fullDeal({ document_type: "nda", nda_purpose: "x" })).available).toBe(false);
  });
});

describe("older saved answers", () => {
  it("fill in repeater defaults added later", () => {
    const d = withDefaults(SCHEMA, collabDeal({ deliverables: [{ platform: "instagram", format: "reel", quantity: 1 }] }));
    expect((d.deliverables as Record<string, unknown>[])[0].posted_by).toBe("both");
    expect((d.deliverables as Record<string, unknown>[])[0].live_days).toBe(30);
  });
});
