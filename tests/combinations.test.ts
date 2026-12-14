import { describe, expect, it } from "vitest";
import { assemble } from "../src/documents";
import { lowerFirst } from "../src/render";
import { ambassadorDeal, collabDeal, fullDeal } from "./fixtures";
import type { FormData } from "../src/schema";

const minor = { creator_is_minor: true, guardian_name: "Pat", guardian_relationship: "parent", guardian_email: "p@example.com" };
const loanOut = { creator_type: "loan_out", loanout_company_name: "Co Inc.", loanout_jurisdiction: "Ontario", loanout_signatory_title: "President" };

describe("every combination renders cleanly", () => {
  const docTypes = ["brand_deal", "gifting_release", "nda"];
  const toggles: Record<string, unknown[]> = {
    whitelisting: [true, false],
    exclusivity: [true, false],
    brief_attached: [true, false],
    payment_structure: ["deposit_balance", "on_completion", "upfront"],
    ownership: ["creator_licence", "brand_assignment"],
    dispute_method: ["courts", "mediation_then_courts", "arbitration", "mediation_then_arbitration"],
    morals_clause: ["mutual", "brand_only", "none"],
  };
  const people = [{}, minor, loanOut, { ...minor, ...loanOut }];
  let count = 0;
  for (const document_type of docTypes) {
    for (const p of people) {
      for (const [key, values] of Object.entries(toggles)) {
        for (const v of values) {
          it(`${document_type} ${key}=${String(v)} ${Object.keys(p).length ? "+people" : ""} #${count++}`, () => {
            const a = assemble(fullDeal({ document_type, usage_channels: ["repost_organic"], nda_purpose: "x", posting_required: true, ...p, [key]: v }));
            const t = a.docs.map((d) => d.markdown).join("\n");
            expect(t).not.toMatch(/\{\{|\}\}/);
            expect(a.blanks).toEqual([]);
            expect(t).not.toMatch(/\bundefined\b|\bnull\b|NaN/);
          });
        }
      }
    }
  }
});

describe("ambassador and collaboration agreements render with every party setup", () => {
  const collaboratorMinor = { collaborator_is_minor: true, collaborator_guardian_name: "Sam Chen" };
  const toggles: Record<string, unknown[]> = {
    dispute_method: ["courts", "mediation_then_courts", "arbitration", "mediation_then_arbitration"],
    morals_clause: ["mutual", "brand_only", "none"],
    language: ["en", "fr_then_en"],
  };
  const cases: [string, (o: FormData) => FormData, FormData[]][] = [
    ["ambassador", ambassadorDeal, [{}, minor, loanOut, { ...minor, ...loanOut }]],
    ["collab", collabDeal, [{}, minor, loanOut, collaboratorMinor, { ...minor, ...collaboratorMinor }]],
  ];
  let count = 0;
  for (const [name, fixture, people] of cases) {
    for (const p of people) {
      for (const [key, values] of Object.entries(toggles)) {
        for (const v of values) {
          it(`${name} ${key}=${String(v)} ${Object.keys(p).length ? "+people" : ""} #${count++}`, () => {
            const a = assemble(fixture({ ...p, [key]: v as FormData[string] }));
            const t = a.docs.map((d) => d.markdown).join("\n");
            expect(t).not.toMatch(/\{\{|\}\}/);
            expect(a.blanks).toEqual([]);
            expect(t).not.toMatch(/\bundefined\b|\bnull\b|NaN/);
          });
        }
      }
    }
  }
});

describe("lowerFirst", () => {
  it("keeps acronyms", () => {
    expect(lowerFirst("Bank transfer")).toBe("bank transfer");
    expect(lowerFirst("TV / broadcast")).toBe("TV / broadcast");
  });
});
