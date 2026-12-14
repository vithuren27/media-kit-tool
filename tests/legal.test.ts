import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fillPlaceholders, renderLegal, stripComments } from "../src/legal";
import type { SiteConfig } from "../src/config";
import defaults from "../site.config.json";

const read = (name: string) => readFileSync(new URL(`../legal/${name}.md`, import.meta.url), "utf8");
const PAGES = ["terms", "privacy"];

function complete(): SiteConfig {
  return {
    site_url: "https://contracts.example.com",
    operator: {
      legal_name: "Example Media Inc.", trade_name: "Creator Contract Builder", address: "1 Main St, Toronto, ON M5V 1A1",
      email: "hello@example.com", phone: "+1 416 555 0100", privacy_officer: "Jordan Smith, Privacy Officer", governing_province: "Ontario",
    },
    hosting: { provider: "Cloudflare, Inc. (Cloudflare Pages)", email_provider: "Example Mail Ltd." },
    checkout: {
      provider_name: "Stripe", currency: "USD",
      products: { single: { label: "Single contract", price: 19, url: "https://buy.stripe.com/1" }, five_pack: { label: "Five-pack", price: 49, url: "https://buy.stripe.com/5" } },
      license_public_key: { kty: "EC" }, revoked_license_ids: [],
    },
    legal: { terms_effective_date: "January 1, 2027", privacy_effective_date: "January 1, 2027", refund_days: 14, reviewed_by_lawyer: true },
  };
}

describe("legal pages", () => {
  it("only use settings that exist", () => {
    for (const page of PAGES) {
      const filled = fillPlaceholders(stripComments(read(page)), complete());
      expect(filled, page).not.toMatch(/\[____/);
      expect(filled, page).not.toMatch(/\{\{|\}\}/);
    }
  });

  it("state the prices, refund window and seller", () => {
    const html = renderLegal(read("terms"), complete());
    expect(html).toContain("A Single contract (USD $19) gives you 1 contract credit.");
    expect(html).toContain("A Five-pack (USD $49) gives you 5 contract credits.");
    expect(html).toContain("within 14 days of purchase");
    expect(html).toContain("Example Media Inc., operating as Creator Contract Builder");
    expect(html).toContain("laws of Ontario");
  });

  it("name the privacy officer and the regulators", () => {
    const html = renderLegal(read("privacy"), complete());
    expect(html).toContain("Jordan Smith, Privacy Officer");
    expect(html).toContain('href="https://www.priv.gc.ca"');
    expect(html).toContain('href="https://www.cai.gouv.qc.ca"');
    expect(html).toContain("Example Mail Ltd.");
  });

  it("show blanks for missing settings in the repository's default config", () => {
    const html = renderLegal(read("terms"), defaults as unknown as SiteConfig);
    expect(html).toContain('<mark class="blank" title="Not filled in yet">operator.legal_name</mark>');
    expect(html).toContain('<mark class="blank" title="Not filled in yet">legal.terms_effective_date</mark>');
  });

  it("carry a review banner until a lawyer has reviewed them", () => {
    const c = complete();
    expect(renderLegal(read("privacy"), c)).not.toContain("review-banner");
    c.legal.reviewed_by_lawyer = false;
    expect(renderLegal(read("privacy"), c)).toContain("Draft pending legal review");
  });

  it("drop the notes for the reviewing lawyer", () => {
    for (const page of PAGES) {
      const html = renderLegal(read(page), complete());
      expect(html).not.toMatch(/<!--|Lawyer review|Business decision/);
    }
  });

  it("escape config values", () => {
    const c = complete();
    c.operator.legal_name = 'Smith & <Sons> "Media"';
    const md = renderLegal(read("terms"), c);
    expect(md).toContain("Smith &amp; &lt;Sons&gt; &quot;Media&quot;");
    expect(md).not.toContain("<Sons>");
    expect(fillPlaceholders("<title>{{operator.legal_name}}</title>", c, { html: true })).toBe("<title>Smith &amp; &lt;Sons&gt; &quot;Media&quot;</title>");
  });

  it("never turn unsafe link targets into links", () => {
    const html = renderLegal("[click](javascript:alert(1)) and [ok](https://example.com) and [mail](mailto:a@b.c)", complete());
    expect(html).not.toContain('href="javascript');
    expect(html).toContain('<a href="https://example.com" rel="noopener noreferrer" target="_blank">ok</a>');
    expect(html).toContain('<a href="mailto:a@b.c">mail</a>');
  });
});
