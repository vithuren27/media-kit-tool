import type { Partial, RenderContext } from "./render";
import { formatDate, formatValue } from "./render";
import { isEmpty } from "./logic";

const PLATFORM: Record<string, string> = {
  instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", x: "X",
  linkedin: "LinkedIn", pinterest: "Pinterest", snapchat: "Snapchat", twitch: "Twitch",
  blog: "Blog / newsletter", ugc_only: "UGC (not posted)",
};

function itemLabel(ctx: RenderContext, fieldId: string, sub: string, v: unknown): string {
  const f = ctx.fieldIndex.get(fieldId)?.item_fields?.find((x) => x.id === sub);
  return f?.options?.find((o) => o.value === v)?.label ?? String(v ?? "");
}

const deliverablesTable: Partial = (ctx) => {
  const rows = (Array.isArray(ctx.data.deliverables) ? ctx.data.deliverables : []) as Record<string, unknown>[];
  if (rows.length === 0) return "[____ Deliverables ____]";
  const lines = ["| # | Platform | Format | Qty | Go-live / delivery | Stays live | Notes |", "|---|---|---|---|---|---|---|"];
  rows.forEach((r, i) => {
    const platform = PLATFORM[String(r.platform)] ?? String(r.platform ?? "");
    const live = r.platform === "ugc_only" ? "n/a" : isEmpty(r.live_days) ? "" : `${r.live_days} days`;
    lines.push(
      `| ${i + 1} | ${platform} | ${itemLabel(ctx, "deliverables", "format", r.format)} | ${r.quantity ?? 1} | ${r.due_date ? formatDate(String(r.due_date)) : ""} | ${live} | ${r.notes ?? ""} |`,
    );
  });
  return lines.join("\n");
};

const feeTable: Partial = (ctx) => {
  const v = (id: string) => formatValue(ctx, id);
  const lines = ["| Item | Amount |", "|---|---|", `| Content creation (base fee) | ${v("base_fee")} |`];
  if (!isEmpty(ctx.data.usage_fee)) lines.push(`| Usage and licensing | ${v("usage_fee")} |`);
  if (ctx.data.exclusivity === true && !isEmpty(ctx.data.exclusivity_fee)) lines.push(`| Exclusivity | ${v("exclusivity_fee")} |`);
  lines.push(`| **Total fee** | **${v("_total_fee")}** |`);
  return lines.join("\n");
};

const sigBlock = (party: string, lines: string[]) =>
  [`**${party}**`, "Signature: ______________________________", ...lines, "Date: ______________________________", ""].join("\n\n");

const signatures: Partial = (ctx) => {
  const v = (id: string) => formatValue(ctx, id);
  const out: string[] = ["## Signatures", ""];
  out.push(sigBlock(v("brand_legal_name"), [`Name: ${v("brand_signatory_name")}`, `Title: ${v("brand_signatory_title")}`]));
  if (ctx.data.creator_type === "loan_out") {
    out.push(sigBlock(v("loanout_company_name"), [`Name: ${v("creator_legal_name")}`, `Title: ${v("loanout_signatory_title")}`]));
  } else {
    out.push(sigBlock(`Creator: ${v("creator_legal_name")}`, []));
  }
  if (ctx.data.creator_is_minor === true) {
    out.push(sigBlock(`Parent or guardian of the Creator: ${v("guardian_name")}`, [`Relationship: ${v("guardian_relationship")}`]));
  }
  return out.join("\n");
};

const DURATION_TEXT: Record<string, string> = {
  "30d": "thirty (30) days", "90d": "ninety (90) days", "6m": "six (6) months",
  "12m": "twelve (12) months", "24m": "twenty-four (24) months", perpetual: "perpetuity",
};

const usageTerm: Partial = (ctx) => {
  const d = String(ctx.data.usage_duration ?? "");
  if (d === "perpetual") return "in perpetuity";
  return `for ${DURATION_TEXT[d] ?? "[____ Licence term ____]"}`;
};

const disputeClause: Partial = () =>
  [
    "{{#if mediation_first}}The parties will first try to resolve any dispute through good-faith negotiation for fifteen (15) days, then through mediation in {{venue_city}} with a mediator they agree on, each party bearing its own costs and sharing the mediator's fees equally.{{/if}}",
    "{{#if arbitration}}Any dispute not resolved by mediation will be finally resolved by binding arbitration before a single arbitrator seated in {{venue_city}}, under the arbitration legislation of {{governing_region}}.{{#if small_claims_carveout}} Either party may instead bring a claim within the monetary limit of small claims court.{{/if}} Either party may seek urgent injunctive relief from a court.{{else}}The courts located in or nearest to {{venue_city}} have exclusive jurisdiction, and each party submits to that jurisdiction.{{/if}}",
  ].join(" ");

export const PARTIALS: Record<string, Partial> = {
  deliverables_table: deliverablesTable,
  fee_table: feeTable,
  signatures,
  usage_term: usageTerm,
  dispute_clause: disputeClause,
};
