import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { assemble } from "../src/documents";
import { parseBlocks, renderPdf, sanitize } from "../src/pdf";
import { toHtml } from "../src/preview";
import { fullDeal } from "./fixtures";

describe("pdf", () => {
  it("renders a multi-page PDF", async () => {
    const bytes = await renderPdf(assemble(fullDeal()), { title: "Brand Deal Agreement", version: "v0.1.0" });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBeGreaterThan(4);
    expect(doc.getTitle()).toBe("Brand Deal Agreement");
  });
  it("renders French accents and a draft", async () => {
    const bytes = await renderPdf(assemble(fullDeal({ creator_region: "QC", language: "fr_then_en" })), { title: "Entente", version: "v0.1.0" });
    expect(bytes.length).toBeGreaterThan(1000);
  });
  it("sanitizes characters the standard fonts cannot draw", () => {
    expect(sanitize("é « » – “x” ≥ 😀")).toBe("é « » – “x” >= ?");
  });
  it("parses tables and headings", () => {
    const b = parseBlocks("# T\n\n## H\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\ntext\nmore");
    expect(b.map((x) => x.kind)).toEqual(["h1", "h2", "table", "p"]);
  });
  it("preview escapes HTML in user input", () => {
    const a = assemble(fullDeal({ brand_legal_name: '<img src=x onerror="alert(1)">' }));
    const html = toHtml(a.docs[0].markdown);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });
});
