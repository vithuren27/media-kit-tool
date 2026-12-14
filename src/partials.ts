import type { Partial, RenderContext } from "./render";
import { formatDate, formatMoney, formatValue, protect } from "./render";
import { isEmpty } from "./logic";
import { computeInvoice } from "./invoice";

const PLATFORM: Record<string, string> = {
  instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", facebook: "Facebook", x: "X",
  linkedin: "LinkedIn", pinterest: "Pinterest", snapchat: "Snapchat", twitch: "Twitch",
  blog: "Blog / newsletter", ugc_only: "UGC (not posted)",
};

/** User text placed in a table cell: no pipes or line breaks, and no template syntax. */
function cell(v: unknown): string {
  return protect(String(v ?? "").replace(/\|/g, "/").replace(/\s*\r?\n\s*/g, "; ").trim());
}

function itemLabel(ctx: RenderContext, sub: string, v: unknown): string {
  const f = ctx.fieldIndex.get("deliverables")?.item_fields?.find((x) => x.id === sub);
  return f?.options?.find((o) => o.value === v)?.label ?? String(v ?? "");
}

const deliverablesTable: Partial = (ctx) => {
  const rows = (Array.isArray(ctx.data.deliverables) ? ctx.data.deliverables : []) as Record<string, unknown>[];
  if (rows.length === 0) return "[____ Deliverables ____]";
  const type = ctx.data.document_type;
  const platform = (r: Record<string, unknown>) => cell(PLATFORM[String(r.platform)] ?? r.platform);
  const live = (r: Record<string, unknown>) => (r.platform === "ugc_only" ? "n/a" : isEmpty(r.live_days) ? "" : `${cell(r.live_days)} days`);
  const due = (r: Record<string, unknown>) => (r.due_date ? formatDate(String(r.due_date)) : "");
  const fmt = (r: Record<string, unknown>) => cell(itemLabel(ctx, "format", r.format));

  if (type === "ambassador") {
    const lines = ["| # | Platform | Format | Qty per month | Stays live | Notes |", "|---|---|---|---|---|---|"];
    rows.forEach((r, i) => lines.push(`| ${i + 1} | ${platform(r)} | ${fmt(r)} | ${cell(r.quantity ?? 1)} | ${live(r)} | ${cell(r.notes)} |`));
    return lines.join("\n");
  }
  if (type === "collab") {
    const lines = ["| # | Platform | Format | Qty | Go-live | Posted by | Notes |", "|---|---|---|---|---|---|---|"];
    rows.forEach((r, i) =>
      lines.push(`| ${i + 1} | ${platform(r)} | ${fmt(r)} | ${cell(r.quantity ?? 1)} | ${due(r)} | ${cell(itemLabel(ctx, "posted_by", r.posted_by))} | ${cell(r.notes)} |`),
    );
    return lines.join("\n");
  }
  const lines = ["| # | Platform | Format | Qty | Go-live / delivery | Stays live | Notes |", "|---|---|---|---|---|---|---|"];
  rows.forEach((r, i) => lines.push(`| ${i + 1} | ${platform(r)} | ${fmt(r)} | ${cell(r.quantity ?? 1)} | ${due(r)} | ${live(r)} | ${cell(r.notes)} |`));
  return lines.join("\n");
};

const feeTable: Partial = (ctx) => {
  const v = (id: string) => protect(formatValue(ctx, id));
  const lines = ["| Item | Amount |", "|---|---:|"];
  if (ctx.data.document_type === "ambassador") {
    lines.push(`| Monthly retainer × ${cell(ctx.data.ambassador_term_months)} months (${v("ambassador_retainer_monthly")} per month) | ${v("_retainer_total")} |`);
  } else {
    lines.push(`| Content creation (base fee) | ${v("base_fee")} |`);
  }
  if (!isEmpty(ctx.data.usage_fee)) lines.push(`| Usage and licensing | ${v("usage_fee")} |`);
  if (ctx.data.exclusivity === true && !isEmpty(ctx.data.exclusivity_fee)) lines.push(`| Exclusivity | ${v("exclusivity_fee")} |`);
  lines.push(`| **Total fee** | **${v("_total_fee")}** |`);
  return lines.join("\n");
};

const sigBlock = (party: string, lines: string[]) =>
  [`**${party}**`, "Signature: ______________________________", ...lines, "Date: ______________________________", ""].join("\n\n");

const signatures: Partial = (ctx) => {
  const v = (id: string) => protect(formatValue(ctx, id));
  const out: string[] = ["## Signatures", ""];
  const creatorBlock = (role: string) =>
    ctx.data.creator_type === "loan_out"
      ? sigBlock(`${role}${v("loanout_company_name")}`, [`Name: ${v("creator_legal_name")}`, `Title: ${v("loanout_signatory_title")}`])
      : sigBlock(`${role}${v("creator_legal_name")}`, []);
  if (ctx.data.document_type === "collab") {
    out.push(creatorBlock("Lead Creator: "));
    if (ctx.data.creator_is_minor === true) out.push(sigBlock(`Parent or guardian of the Lead Creator: ${v("guardian_name")}`, [`Relationship: ${v("guardian_relationship")}`]));
    out.push(sigBlock(`Collaborator: ${v("collaborator_legal_name")}`, []));
    if (ctx.data.collaborator_is_minor === true) out.push(sigBlock(`Parent or guardian of the Collaborator: ${v("collaborator_guardian_name")}`, []));
    return out.join("\n");
  }
  out.push(sigBlock(v("brand_legal_name"), [`Name: ${v("brand_signatory_name")}`, `Title: ${v("brand_signatory_title")}`]));
  out.push(ctx.data.creator_type === "loan_out" ? creatorBlock("") : creatorBlock("Creator: "));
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

const invoiceTable: Partial = (ctx) => {
  const inv = computeInvoice(ctx.data);
  const cur = String(ctx.data.currency ?? "");
  const m = (n: number) => formatMoney(n, cur);
  const lines = ["| Description | Amount |", "|---|---:|"];
  if (!inv.lines.length) lines.push("| [____ Invoice amount ____] | |");
  for (const l of inv.lines) lines.push(`| ${cell(l.description)} | ${m(l.amount)} |`);
  lines.push(`| **Subtotal** | **${m(inv.subtotal)}** |`);
  for (const t of inv.taxes) lines.push(`| ${cell(t.label)} | ${m(t.amount)} |`);
  lines.push(`| **Total due (${cell(cur)})** | **${m(inv.total)}** |`);
  if (inv.notes.length) lines.push("", ...inv.notes.map((n) => `- ${protect(n)}`));
  return lines.join("\n");
};

export const PARTIALS: Record<string, Partial> = {
  deliverables_table: deliverablesTable,
  fee_table: feeTable,
  signatures,
  usage_term: usageTerm,
  dispute_clause: disputeClause,
  invoice_table: invoiceTable,
};
