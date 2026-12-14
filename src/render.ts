import type { Field, FormData, Schema } from "./schema";
import { evaluate, isEmpty, prepare } from "./logic";
import { COUNTRY_NAMES, findRegion } from "./jurisdictions";

/**
 * Template syntax (see templates/README in docs/document-inventory.md):
 *   {{field_id}}                      formatted value, or a blank line labelled with the field name
 *   {{field_id|lower}}                same, first letter lower-cased for use mid-sentence
 *   {{#if name}} ... {{else}} ... {{/if}}
 *       name is a named condition from form-schema.json, a field id (truthy test),
 *       `field=value`, or any of these prefixed with `!` to negate.
 *   {{> partial}}                     generated block (deliverables_table, signatures, ...)
 *   # Title / ## Clause / ### Sub     ## headings are numbered automatically in output order
 */

export interface RenderContext {
  schema: Schema;
  data: FormData;
  fieldIndex: Map<string, Field>;
}

export function buildContext(schema: Schema, raw: FormData): RenderContext {
  const fieldIndex = new Map<string, Field>();
  for (const s of schema.sections) for (const f of s.fields) fieldIndex.set(f.id, f);
  return { schema, data: prepare(schema, raw), fieldIndex };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export function formatMoney(n: number, currency: string): string {
  const s = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency} ${s}`;
}

function blank(label: string): string {
  return `[____ ${label} ____]`;
}

function optionLabel(f: Field | undefined, v: string): string {
  return f?.options?.find((o) => o.value === v)?.label ?? v;
}

export function formatValue(ctx: RenderContext, id: string): string {
  const { data, fieldIndex } = ctx;
  const v = data[id];
  const f = fieldIndex.get(id);
  if (isEmpty(v)) return blank(f?.label ?? id);
  if (f?.type === "date" && typeof v === "string") return formatDate(v);
  if ((f?.type === "money" || id.endsWith("_amount") || id === "_total_fee") && typeof v !== "object") {
    return formatMoney(Number(v), String(data.currency ?? ""));
  }
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (f?.options_from === "countries") return COUNTRY_NAMES[v as keyof typeof COUNTRY_NAMES] ?? String(v);
  if (f?.options_from?.startsWith("regions:")) {
    const countryField = f.options_from.slice("regions:".length);
    return findRegion(data[countryField] as string, v as string)?.name ?? String(v);
  }
  if (Array.isArray(v)) return joinList((v as string[]).map((x) => optionLabel(f, String(x)).replace(/\s*\(.*\)$/, "")));
  // Option labels can carry explanations in brackets ("W-9 (US person)"); contracts print the short form.
  if (f?.type === "select") return optionLabel(f, String(v)).replace(/\s*\(.*\)$/, "");
  return String(v);
}

/** Lower-case the first letter for use mid-sentence, leaving acronyms ("TV", "UGC") alone. */
export function lowerFirst(s: string): string {
  return /^[A-Z][A-Z0-9]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
}

function joinList(items: string[]): string {
  items = items.map((x, i) => (i === 0 ? x : lowerFirst(x)));
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function testCondition(ctx: RenderContext, expr: string): boolean {
  expr = expr.trim();
  if (expr.startsWith("!")) return !testCondition(ctx, expr.slice(1));
  const eq = expr.indexOf("=");
  if (eq > 0) {
    const field = expr.slice(0, eq).trim();
    const want = expr.slice(eq + 1).trim();
    return String(ctx.data[field] ?? "") === want;
  }
  if (ctx.schema.conditions[expr]) return evaluate({ ref: expr }, ctx.data, ctx.schema);
  const v = ctx.data[expr];
  return !isEmpty(v) && v !== false && v !== 0;
}

/** Resolve {{#if}} blocks, innermost first. */
function resolveIfs(ctx: RenderContext, tpl: string): string {
  const re = /\{\{#if ([^}]+)\}\}((?:(?!\{\{#if )[\s\S])*?)\{\{\/if\}\}/;
  let out = tpl;
  for (let guard = 0; guard < 10000; guard++) {
    const m = re.exec(out);
    if (!m) break;
    const [whole, cond, body] = m;
    const parts = splitElse(body);
    const chosen = testCondition(ctx, cond) ? parts[0] : parts[1] ?? "";
    out = out.slice(0, m.index) + chosen + out.slice(m.index + whole.length);
  }
  if (/\{\{#if |\{\{\/if\}\}/.test(out)) throw new Error("Unbalanced {{#if}} in template");
  return out;
}

function splitElse(body: string): [string, string?] {
  const i = body.indexOf("{{else}}");
  return i === -1 ? [body] : [body.slice(0, i), body.slice(i + "{{else}}".length)];
}

export type Partial = (ctx: RenderContext) => string;

export function render(ctx: RenderContext, tpl: string, partials: Record<string, Partial>): string {
  let out = resolveIfs(ctx, tpl);
  out = out.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, name: string) => {
    const p = partials[name];
    if (!p) throw new Error(`Unknown partial: ${name}`);
    return resolveIfs(ctx, p(ctx));
  });
  out = out.replace(/\{\{\s*(\w+)(\|lower)?\s*\}\}/g, (_, id: string, lower?: string) => {
    const v = formatValue(ctx, id);
    return lower && !v.startsWith("[____") ? lowerFirst(v) : v;
  });
  out = out.replace(/<!--[\s\S]*?-->/g, "");
  return numberClauses(tidy(out));
}

/** Collapse blank lines left behind by removed conditional blocks. */
function tidy(s: string): string {
  return s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** "## Title" -> "## 1. Title"; "### Title" -> "### 1.1 Title". */
function numberClauses(s: string): string {
  let h2 = 0;
  let h3 = 0;
  return s
    .split("\n")
    .map((line) => {
      if (line.startsWith("## ") && !line.startsWith("## Schedule") && !line.startsWith("## Signatures")) {
        h2++;
        h3 = 0;
        return `## ${h2}. ${line.slice(3)}`;
      }
      if (line.startsWith("### ") && h2 > 0) {
        h3++;
        return `### ${h2}.${h3} ${line.slice(4)}`;
      }
      return line;
    })
    .join("\n");
}

/** Placeholders that rendered as blanks, for the "still missing" list. */
export function blanks(rendered: string): string[] {
  return [...new Set([...rendered.matchAll(/\[____ (.+?) ____\]/g)].map((m) => m[1]))];
}
