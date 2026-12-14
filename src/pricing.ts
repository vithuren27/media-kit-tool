import type { FormData, PricingRules, Schema } from "./schema";
import { evaluate, money } from "./logic";

/**
 * Private rate card. Lives only in the browser (localStorage) and in files the
 * creator exports. It is never printed in a contract unless the creator copies
 * a number into the fee fields.
 */
export interface RateCard {
  version: 1;
  currency: string;
  rates: RateLine[];
  /** Per-brand adjustments, e.g. +15% for a large brand, -10% for a long-term partner. */
  brand_adjustments: BrandAdjustment[];
  /** Overrides for the schema's add-on defaults, by add-on id. */
  addon_pcts: Record<string, number>;
  duration_multipliers: Record<string, number>;
  /** Exclusivity has no benchmark: creator-defined % of base per 30 days of exclusivity. */
  exclusivity_pct_per_30_days: number;
  rush_pct: number;
}

export interface RateLine {
  platform: string;
  format: string;
  rate: number;
}

export interface BrandAdjustment {
  brand: string;
  pct: number;
  note?: string;
}

export interface QuoteLine {
  label: string;
  amount: number;
  detail?: string;
}

export interface Quote {
  currency: string;
  lines: QuoteLine[];
  /** Brand deal: content fee. Ambassador: content value over the whole term. */
  base_fee: number;
  /** Ambassador only: suggested monthly retainer. */
  retainer_monthly?: number;
  usage_fee: number;
  exclusivity_fee: number;
  total: number;
  missing_rates: string[];
  notice: string;
}

export function defaultRateCard(rules: PricingRules): RateCard {
  const addon_pcts: Record<string, number> = {};
  for (const a of rules.addons) addon_pcts[a.id] = a.pct_default;
  const duration_multipliers: Record<string, number> = {};
  for (const [k, v] of Object.entries(rules.duration_multipliers)) if (typeof v === "number") duration_multipliers[k] = v;
  return {
    version: 1,
    currency: "CAD",
    rates: [],
    brand_adjustments: [],
    addon_pcts,
    duration_multipliers,
    exclusivity_pct_per_30_days: 0,
    rush_pct: rules.rush_pct_default,
  };
}

export function findRate(card: RateCard, platform: string, format: string): number | undefined {
  return card.rates.find((r) => r.platform === platform && r.format === format)?.rate;
}

export function brandAdjustment(card: RateCard, brand: string | undefined): BrandAdjustment | undefined {
  if (!brand) return undefined;
  const key = brand.trim().toLowerCase();
  return card.brand_adjustments.find((b) => b.brand.trim().toLowerCase() === key);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function quote(schema: Schema, card: RateCard, data: FormData, opts: { rush?: boolean } = {}): Quote {
  const lines: QuoteLine[] = [];
  const missing: string[] = [];
  const deliverables = (Array.isArray(data.deliverables) ? data.deliverables : []) as Record<string, unknown>[];

  const items = schema.sections.flatMap((s) => s.fields).find((f) => f.id === "deliverables")?.item_fields ?? [];
  const label = (sub: string, v: string) => items.find((f) => f.id === sub)?.options?.find((o) => o.value === v)?.label ?? v;

  let content = 0;
  for (const d of deliverables) {
    const platform = String(d.platform ?? "");
    const format = String(d.format ?? "");
    const qty = money(d.quantity) || 1;
    const rate = findRate(card, platform, format);
    if (rate === undefined) {
      missing.push(`${platform || "?"} / ${format || "?"}`);
      continue;
    }
    content += rate * qty;
    lines.push({ label: `${qty} × ${label("platform", platform)} ${label("format", format).toLowerCase()}`, amount: round2(rate * qty), detail: `${rate} each` });
  }

  const adj = brandAdjustment(card, (data.brand_trade_name || data.brand_legal_name) as string | undefined);
  if (adj && adj.pct !== 0) {
    const amt = (content * adj.pct) / 100;
    lines.push({ label: `Brand adjustment (${adj.pct > 0 ? "+" : ""}${adj.pct}%)`, amount: round2(amt), detail: adj.note });
    content += amt;
  }
  if (opts.rush && card.rush_pct) {
    const amt = (content * card.rush_pct) / 100;
    lines.push({ label: `Rush (${card.rush_pct}%)`, amount: round2(amt) });
    content += amt;
  }
  // Ambassador: the rate card prices one month; add-ons are priced on the whole term.
  const months = data.document_type === "ambassador" ? Math.max(1, Math.floor(money(data.ambassador_term_months))) : 1;
  const monthly = round2(content);
  if (months > 1) lines.push({ label: `× ${months} months`, amount: round2(monthly * (months - 1)), detail: `${monthly.toFixed(2)} per month` });
  const base = round2(content * months);

  // Usage add-ons. Perpetual is a flat premium; other paid add-ons scale with licence length.
  const durationKey = String(data.usage_duration ?? "");
  const mult = durationKey === "perpetual" ? 1 : card.duration_multipliers[durationKey] ?? 1;
  let usage = 0;
  for (const a of schema.pricing_rules.addons) {
    if (!evaluate(a.applies_if, data, schema)) continue;
    const pct = card.addon_pcts[a.id] ?? a.pct_default;
    const scale = a.id === "perpetual" ? 1 : mult;
    const amt = (base * pct * scale) / 100;
    usage += amt;
    lines.push({
      label: `${a.label} (${pct}%${scale !== 1 ? ` × ${scale} for ${durationKey}` : ""})`,
      amount: round2(amt),
      detail: a.note ?? `Benchmark ${a.pct_min}-${a.pct_max}%`,
    });
  }

  let excl = 0;
  if (data.exclusivity === true && card.exclusivity_pct_per_30_days > 0) {
    const days = money(data.exclusivity_pre_days) + money(data.exclusivity_post_days);
    const periods = Math.max(1, Math.ceil(days / 30));
    excl = (base * card.exclusivity_pct_per_30_days * periods) / 100;
    lines.push({ label: `Exclusivity (${card.exclusivity_pct_per_30_days}% × ${periods} × 30 days)`, amount: round2(excl) });
  }

  return {
    currency: card.currency,
    lines,
    base_fee: base,
    retainer_monthly: data.document_type === "ambassador" ? monthly : undefined,
    usage_fee: round2(usage),
    exclusivity_fee: round2(excl),
    total: round2(base + usage + excl),
    missing_rates: missing,
    notice: schema.pricing_rules.notice,
  };
}

export function parseRateCard(json: string): RateCard {
  const c = JSON.parse(json) as Partial<RateCard>;
  if (c.version !== 1 || !Array.isArray(c.rates)) throw new Error("Not a rate card file (version 1).");
  for (const r of c.rates) {
    if (typeof r.platform !== "string" || typeof r.format !== "string" || typeof r.rate !== "number" || r.rate < 0) {
      throw new Error("Rate card has an invalid rate line.");
    }
  }
  return {
    version: 1,
    currency: c.currency ?? "CAD",
    rates: c.rates,
    brand_adjustments: Array.isArray(c.brand_adjustments) ? c.brand_adjustments : [],
    addon_pcts: c.addon_pcts ?? {},
    duration_multipliers: c.duration_multipliers ?? {},
    exclusivity_pct_per_30_days: c.exclusivity_pct_per_30_days ?? 0,
    rush_pct: c.rush_pct ?? 0,
  };
}
