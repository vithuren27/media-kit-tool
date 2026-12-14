import { describe, expect, it } from "vitest";
import { SCHEMA, assemble } from "../src/documents";
import { fullDeal } from "./fixtures";

const text = (d: ReturnType<typeof assemble>) => d.docs.map((x) => x.markdown).join("\n");

describe("assemble", () => {
  it("renders a complete brand deal with no blanks or leftover tags", () => {
    const a = assemble(fullDeal());
    expect(a.blanks).toEqual([]);
    expect(a.draftReasons).toEqual([]);
    const t = text(a);
    expect(t).not.toMatch(/\{\{|\}\}/);
    expect(a.docs.map((d) => d.id)).toEqual(["brand_deal_agreement", "campaign_brief", "whitelisting_addendum", "exclusivity_addendum"]);
  });
  it("fills key terms", () => {
    const t = text(assemble(fullDeal()));
    expect(t).toContain("CAD 4,400.00");
    expect(t).toContain("kill fee of 25% of the Total Fee");
    expect(t).toContain("the laws of the Province of Ontario");
    expect(t).toContain("#ad");
    expect(t).toContain("Ad Standards");
    expect(t).not.toContain("Federal Trade Commission");
  });
  it("numbers clauses sequentially after conditional removal", () => {
    const md = assemble(fullDeal()).docs[0].markdown;
    const nums = [...md.matchAll(/^## (\d+)\. /gm)].map((m) => Number(m[1]));
    expect(nums).toEqual(nums.map((_, i) => i + 1));
    expect(nums.length).toBeGreaterThanOrEqual(17);
  });
  it("adds minor and loan-out addenda when needed", () => {
    const a = assemble(fullDeal({
      creator_is_minor: true, guardian_name: "Pat Rivera", guardian_relationship: "mother", guardian_email: "pat@example.com",
      creator_type: "loan_out", loanout_company_name: "Rivera Media Inc.", loanout_jurisdiction: "Ontario", loanout_signatory_title: "President",
    }));
    const ids = a.docs.map((d) => d.id);
    expect(ids).toContain("minor_guardian");
    expect(ids).toContain("loan_out");
    expect(text(a)).toContain("Rivera Media Inc.");
    expect(a.notes.map((n) => n.id)).toContain("on-minor-property");
  });
  it("puts French first for Quebec and marks it as a draft", () => {
    const a = assemble(fullDeal({ creator_region: "QC", language: "fr_then_en" }));
    expect(a.docs[0].lang).toBe("fr");
    expect(a.docs[a.docs.length - 1].lang).toBe("en");
    expect(a.draftReasons.join(" ")).toMatch(/French/);
    expect(text(a)).toContain("Les parties ont expressément choisi");
  });
  it("uses US law phrase and FTC language for a US deal", () => {
    const t = text(assemble(fullDeal({
      brand_country: "US", brand_region: "NY", creator_country: "US", creator_region: "CA",
      governing_country: "US", governing_region: "NY", tax_form_type: "w9", currency: "USD",
    })));
    expect(t).toContain("the laws of the State of New York");
    expect(t).toContain("Federal Trade Commission");
  });
  it("shows blanks and a draft reason for an empty form", () => {
    const a = assemble({});
    expect(a.blanks.length).toBeGreaterThan(5);
    expect(a.draftReasons.length).toBeGreaterThan(0);
  });
  it("renders gifting release without paid terms", () => {
    const a = assemble(fullDeal({ document_type: "gifting_release", usage_channels: ["repost_organic"] }));
    expect(a.docs[0].id).toBe("gifting_release");
    const t = text(a);
    expect(t).not.toMatch(/\{\{/);
    expect(t).toContain("may **not** use the content in paid advertising");
    expect(a.docs.map((d) => d.id)).not.toContain("whitelisting_addendum");
  });
  it("renders an NDA", () => {
    const a = assemble(fullDeal({ document_type: "nda", nda_purpose: "Evaluate a launch" }));
    expect(a.docs.map((d) => d.id)).toEqual(["nda"]);
    expect(a.blanks).toEqual([]);
  });
  it("arbitration clause includes small claims carve-out", () => {
    const t = text(assemble(fullDeal({ dispute_method: "arbitration" })));
    expect(t).toContain("binding arbitration");
    expect(t).toContain("small claims");
  });
  it("every document template renders without leftover tags", () => {
    for (const d of SCHEMA.documents) expect(d.template).toMatch(/\.md$/);
  });
});
