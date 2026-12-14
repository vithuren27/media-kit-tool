import { describe, expect, it } from "vitest";
import { SCHEMA } from "../src/documents";
import { prepare } from "../src/logic";
import { defaultRateCard, parseRateCard, quote } from "../src/pricing";
import { fullDeal } from "./fixtures";

function card() {
  const c = defaultRateCard(SCHEMA.pricing_rules);
  c.rates = [
    { platform: "instagram", format: "short_video", rate: 1000 },
    { platform: "tiktok", format: "short_video", rate: 800 },
  ];
  return c;
}

describe("quote", () => {
  it("prices deliverables and benchmark add-ons", () => {
    const q = quote(SCHEMA, card(), prepare(SCHEMA, fullDeal()));
    expect(q.base_fee).toBe(2800);
    // paid 30% + whitelisting 75% at 90d (x1.0)
    expect(q.usage_fee).toBe(2940);
    expect(q.missing_rates).toEqual([]);
  });
  it("applies brand adjustments case-insensitively", () => {
    const c = card();
    c.brand_adjustments = [{ brand: "maple oat", pct: 10 }];
    expect(quote(SCHEMA, c, prepare(SCHEMA, fullDeal())).base_fee).toBe(3080);
  });
  it("perpetual is a flat premium not scaled by duration", () => {
    const q = quote(SCHEMA, card(), prepare(SCHEMA, fullDeal({ usage_duration: "perpetual", whitelisting: false, paid_amplification: false })));
    expect(q.usage_fee).toBe(2800);
  });
  it("reports missing rates", () => {
    const q = quote(SCHEMA, card(), prepare(SCHEMA, fullDeal({ deliverables: [{ platform: "youtube", format: "long_video", quantity: 1, due_date: "2026-03-20" }] })));
    expect(q.missing_rates).toEqual(["youtube / long_video"]);
  });
  it("prices exclusivity only when the creator sets a rate", () => {
    const c = card();
    expect(quote(SCHEMA, c, prepare(SCHEMA, fullDeal())).exclusivity_fee).toBe(0);
    c.exclusivity_pct_per_30_days = 10;
    expect(quote(SCHEMA, c, prepare(SCHEMA, fullDeal())).exclusivity_fee).toBe(280);
  });
  it("rejects malformed rate card files", () => {
    expect(() => parseRateCard('{"version":1,"rates":[{"platform":"x","format":"y","rate":-1}]}')).toThrow();
    expect(() => parseRateCard('{"rates":[]}')).toThrow();
    expect(parseRateCard(JSON.stringify(card())).rates).toHaveLength(2);
  });
});
