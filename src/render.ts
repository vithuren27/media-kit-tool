import type { Field, FormData, Schema } from "./schema";
import { evaluate, isEmpty, isIsoDate, prepare } from "./logic";
import { COUNTRY_NAMES, findRegion } from "./jurisdictions";

/**
 * Template syntax (see templates/README in docs/document-inventory.md):
 *   {{field_id}}                      formatted value, or a blank line labelled with the field name
 *   {{field_id|lower}}                same, first letter lower-cased for use mid-sentence
 *   {{#if name}} ... {{else}} ... {{/if}}
 *       name is a named condition from form-schema.json, a field id (truthy test),
 *       `field=value`, or any of these prefixed with `!` to negate.
 *   {{> partial}}                     generated block (deliverables_table, signatures, ...)
 *   {{> clauses/name}}                shared clause file templates/clauses/name.md (may nest)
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

/** Forced line break inside a paragraph or table cell (multi-line answers such as addresses). */
export const HARD_BREAK = "\uE002";

const MONEY_DERIVED = new Set(["_total_fee", "_deposit_amount", "_balance_amount", "_retainer_total"]);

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
  if ((f?.type === "date" || (id.startsWith("_") && isIsoDate(v))) && typeof v === "string") return formatDate(v);
  if ((f?.type === "money" || MONEY_DERIVED.has(id)) && typeof v !== "object") {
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
  if (f?.type === "textarea") return multiline(String(v));
  return String(v);
}

/**
 * Multi-line answers: bullet-style lines ("- x") stay as Markdown list lines; other
 * lines are joined with a hard break so an address keeps its shape in one paragraph.
 */
function multiline(v: string): string {
  const lines = v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.some((l) => /^[-*] /.test(l))) return `\n${lines.join("\n")}\n`;
  return lines.join(HARD_BREAK);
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
export type FileResolver = (name: string) => string;

/*
 * User text that a code partial embeds (deliverable notes, names) must never be read
 * as template syntax. Partials wrap such text in protect(); braces become private-use
 * characters until render() finishes, then are restored.
 */
const LB = "\uE000";
const RB = "\uE001";
export function protect(s: string): string {
  return s.replace(/\{/g, LB).replace(/\}/g, RB);
}
function unprotect(s: string): string {
  return s.replace(/\uE000/g, "{").replace(/\uE001/g, "}");
}

function expandPartials(ctx: RenderContext, tpl: string, partials: Record<string, Partial>, resolveFile: FileResolver | undefined, depth: number): string {
  if (depth > 8) throw new Error("Partials nested too deeply (circular include?)");
  return tpl.replace(/\{\{>\s*([\w/-]+)\s*\}\}/g, (_, name: string) => {
    let body: string;
    if (partials[name]) body = partials[name](ctx);
    else if (name.includes("/") && resolveFile) body = stripComments(resolveFile(name));
    else throw new Error(`Unknown partial: ${name}`);
    return expandPartials(ctx, body, partials, resolveFile, depth + 1);
  });
}

function stripComments(s: string): string {
  return s.replace(/<!--[\s\S]*?-->/g, "");
}

export function render(ctx: RenderContext, tpl: string, partials: Record<string, Partial>, resolveFile?: FileResolver): string {
  // Comments go first, so a "<!--" typed into a field can never hide template text.
  let out = expandPartials(ctx, stripComments(tpl), partials, resolveFile, 0);
  out = resolveIfs(ctx, out);
  out = out.replace(/\{\{\s*(\w+)(\|lower)?\s*\}\}/g, (_, id: string, lower?: string) => {
    const v = formatValue(ctx, id);
    return lower && !v.startsWith("[____") ? lowerFirst(v) : v;
  });
  return unprotect(numberClauses(tidy(out)));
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
