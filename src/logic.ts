import type { Condition, Field, FieldCondition, FormData, Issue, Schema, Section, Value } from "./schema";
import { findRegion } from "./jurisdictions";

const USAGE_DAYS: Record<string, number> = {
  "30d": 30, "90d": 90, "6m": 182, "12m": 365, "24m": 730, perpetual: Number.POSITIVE_INFINITY,
};

export function isEmpty(v: unknown): boolean {
  return v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
}

function num(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) || v === Infinity ? v : undefined;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return undefined;
}

/** Compare numbers, or ISO dates (YYYY-MM-DD) as strings. */
function compare(a: unknown, b: unknown): number | undefined {
  const na = num(a);
  const nb = num(b);
  if (na !== undefined && nb !== undefined) return na - nb;
  if (typeof a === "string" && typeof b === "string" && a && b) return a < b ? -1 : a > b ? 1 : 0;
  return undefined;
}

export function evaluate(cond: Condition | undefined, data: FormData, schema: Pick<Schema, "conditions">, depth = 0): boolean {
  if (!cond) return true;
  if (depth > 50) throw new Error("Condition nesting too deep (circular ref?)");
  if ("all" in cond) return cond.all.every((c) => evaluate(c, data, schema, depth + 1));
  if ("any" in cond) return cond.any.some((c) => evaluate(c, data, schema, depth + 1));
  if ("not" in cond) return !evaluate(cond.not, data, schema, depth + 1);
  if ("ref" in cond) {
    const named = schema.conditions[cond.ref];
    if (!named) throw new Error(`Unknown condition ref: ${cond.ref}`);
    return evaluate(named, data, schema, depth + 1);
  }
  return evalField(cond, data);
}

function evalField(c: FieldCondition, data: FormData): boolean {
  const v = data[c.field];
  if (c.present !== undefined && isEmpty(v) === c.present) return false;
  if (c.empty !== undefined && isEmpty(v) !== c.empty) return false;
  if ("eq" in c && v !== c.eq) return false;
  if ("ne" in c && v === c.ne) return false;
  if (c.in && !c.in.includes(v)) return false;
  if (c.includes !== undefined && !(Array.isArray(v) && (v as unknown[]).includes(c.includes))) return false;
  const cmp = (other: unknown, ok: (d: number) => boolean) => {
    const d = compare(v, other);
    return d !== undefined && ok(d);
  };
  if (c.gt !== undefined && !cmp(c.gt, (d) => d > 0)) return false;
  if (c.gte !== undefined && !cmp(c.gte, (d) => d >= 0)) return false;
  if (c.lt !== undefined && !cmp(c.lt, (d) => d < 0)) return false;
  if (c.lte !== undefined && !cmp(c.lte, (d) => d <= 0)) return false;
  if (c.gt_field !== undefined && !cmp(data[c.gt_field], (d) => d > 0)) return false;
  if (c.lt_field !== undefined && !cmp(data[c.lt_field], (d) => d < 0)) return false;
  return true;
}

/** Fill schema defaults for any field the user has not touched. */
export function withDefaults(schema: Schema, data: FormData): FormData {
  const out: FormData = { ...data };
  for (const s of schema.sections) {
    for (const f of s.fields) {
      if (out[f.id] === undefined && f.default !== undefined) out[f.id] = f.default as Value;
      // Repeater rows saved by an older version may lack newer item fields.
      const subDefaults = (f.item_fields ?? []).filter((sub) => sub.default !== undefined);
      if (subDefaults.length && Array.isArray(out[f.id])) {
        out[f.id] = (out[f.id] as Record<string, unknown>[]).map((row) => {
          if (!row || typeof row !== "object") return row;
          const filled = { ...row };
          for (const sub of subDefaults) if (filled[sub.id] === undefined) filled[sub.id] = sub.default;
          return filled;
        }) as Value;
      }
    }
  }
  return out;
}

export function money(v: unknown): number {
  return num(v) ?? 0;
}

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** Calendar arithmetic in UTC, so a user's time zone can never shift a date. */
export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysInMonth(y: number, m0: number): number {
  return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
}

/** Last day of a term of `months` months starting on `start` (Mar 1 + 6 -> Aug 31; Jan 31 + 1 -> Feb 28). */
export function termEnd(start: string, months: number): string {
  const [y, m, d] = start.split("-").map(Number);
  const ty = y + Math.floor((m - 1 + months) / 12);
  const tm = (m - 1 + months) % 12;
  const last = daysInMonth(ty, tm);
  if (d > last) return `${ty}-${String(tm + 1).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
  return addDays(`${ty}-${String(tm + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, -1);
}

const AGREEMENT_NAMES: Record<string, string> = {
  brand_deal: "Brand Deal Agreement",
  ambassador: "Ambassador Agreement",
  collab: "Creator Collaboration Agreement",
  gifting_release: "Gifting and Content Release",
  nda: "Confidentiality Agreement",
};

/** Values computed from the form, prefixed with "_" so templates and rules can use them. */
export function derive(data: FormData): FormData {
  const docType = data.document_type;
  const usage = money(data.usage_fee);
  const excl = data.exclusivity === true ? money(data.exclusivity_fee) : 0;
  const months = Math.max(0, Math.floor(money(data.ambassador_term_months)));
  const retainerTotal = round2(money(data.ambassador_retainer_monthly) * months);
  let total: number;
  if (docType === "ambassador") total = retainerTotal + usage + excl;
  else if (docType === "collab") total = data.collab_money_model === "flat_fee" ? money(data.collab_fee) : 0;
  else total = money(data.base_fee) + usage + excl;
  total = round2(total);
  const ambassadorEnd = docType === "ambassador" && isIsoDate(data.campaign_start) && months > 0 ? termEnd(data.campaign_start, months) : undefined;
  const leadPct = num(data.collab_split_lead_pct);
  const deliverables = (Array.isArray(data.deliverables) ? data.deliverables : []) as Record<string, unknown>[];
  const end = typeof data.campaign_end === "string" ? data.campaign_end : "";
  const late = end ? deliverables.filter((d) => typeof d.due_date === "string" && d.due_date > end).length : 0;
  const creatorRegion = findRegion(data.creator_country as string, data.creator_region as string);
  const govRegion = findRegion(data.governing_country as string, data.governing_region as string);
  const depositPct = data.payment_structure === "deposit_balance" ? money(data.deposit_pct) : 0;
  return {
    ...data,
    _total_fee: total,
    _deposit_amount: round2((total * depositPct) / 100),
    _balance_amount: round2(total - (total * depositPct) / 100),
    _usage_days: USAGE_DAYS[data.usage_duration as string] ?? 0,
    _late_deliverables: late,
    _age_of_majority: creatorRegion?.ageOfMajority,
    _creator_region_name: creatorRegion?.name,
    _governing_law_phrase: govRegion?.lawPhrase,
    _governing_region_name: govRegion?.name,
    _deliverable_count: deliverables.reduce((n, d) => n + (num(d.quantity) ?? 0), 0),
    _retainer_total: retainerTotal,
    _term_end: ambassadorEnd,
    _payee_name: (data.creator_type === "loan_out" ? data.loanout_company_name : data.creator_legal_name) as Value,
    _collab_split_collab_pct: leadPct === undefined ? undefined : round2(100 - leadPct),
    _agreement_name: AGREEMENT_NAMES[String(docType)] ?? "Agreement",
    _counterparty: docType === "collab" ? "Collaborator" : "Brand",
    _counterparty_name: (docType === "collab" ? data.collaborator_legal_name : data.brand_legal_name) as Value,
    _invoice_due_date: isIsoDate(data.invoice_date) ? addDays(data.invoice_date, money(data.payment_terms_days)) : undefined,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function sectionVisible(section: Section, data: FormData, schema: Schema): boolean {
  return evaluate(section.show_if, data, schema);
}

export function fieldVisible(field: Field, data: FormData, schema: Schema): boolean {
  return evaluate(field.show_if, data, schema);
}

/**
 * Returns data with hidden fields removed, so stale answers never reach a document
 * or a rule. Repeats until stable, because hiding one field can hide another.
 */
export function visibleData(schema: Schema, data: FormData): FormData {
  let current = data;
  for (let i = 0; i < 10; i++) {
    const out: FormData = {};
    for (const s of schema.sections) {
      if (!sectionVisible(s, current, schema)) continue;
      for (const f of s.fields) {
        if (fieldVisible(f, current, schema) && data[f.id] !== undefined) out[f.id] = data[f.id];
      }
    }
    if (Object.keys(out).length === Object.keys(current).length) return out;
    current = out;
  }
  return current;
}

/** Defaults, then hidden fields removed, then derived values added. */
export function prepare(schema: Schema, raw: FormData): FormData {
  return derive(visibleData(schema, withDefaults(schema, raw)));
}

/**
 * Validates one output. "contract" ignores the invoice section, so a missing
 * invoice number never blocks a contract; "invoice" checks only invoice fields
 * and rules (missing deal details show up as blanks in the rendered invoice).
 */
export function validate(schema: Schema, rawData: FormData, scope: "contract" | "invoice" = "contract"): Issue[] {
  const data = prepare(schema, rawData);
  const issues: Issue[] = [];
  const inScope = (s?: string) => (s ?? "contract") === scope;
  for (const s of schema.sections) {
    if (!inScope(s.scope)) continue;
    if (!sectionVisible(s, data, schema)) continue;
    for (const f of s.fields) {
      if (!fieldVisible(f, data, schema)) continue;
      issues.push(...validateField(f, data[f.id], f.id));
      if (f.type === "repeater" && Array.isArray(data[f.id])) {
        (data[f.id] as Record<string, unknown>[]).forEach((row, i) => {
          for (const sub of f.item_fields ?? []) {
            if (!evaluate(sub.show_if, data, schema)) continue;
            issues.push(...validateField(sub, row[sub.id] as Value, `${f.id}[${i}].${sub.id}`, `${f.label} #${i + 1}: `));
          }
        });
      }
    }
  }
  for (const r of schema.rules) {
    if (!inScope(r.scope)) continue;
    if (evaluate(r.when, data, schema)) {
      issues.push({ ruleId: r.id, severity: r.severity, message: r.message, fields: r.fields });
    }
  }
  return issues;
}

function validateField(f: Field, v: Value, path: string, prefix = ""): Issue[] {
  const out: Issue[] = [];
  const err = (message: string) => out.push({ ruleId: `field:${path}`, severity: "error", message: prefix + message, fields: [path] });
  if (f.required && isEmpty(v)) {
    err(`${f.label} is required.`);
    return out;
  }
  if (isEmpty(v)) return out;
  if (f.type === "number" || f.type === "money") {
    const n = num(v);
    if (n === undefined) err(`${f.label} must be a number.`);
    else {
      if (f.min !== undefined && n < f.min) err(`${f.label} must be at least ${f.min}.`);
      if (f.max !== undefined && n > f.max) err(`${f.label} must be at most ${f.max}.`);
    }
  }
  if (f.type === "email" && typeof v === "string" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) err(`${f.label} is not a valid email.`);
  if (f.type === "date" && typeof v === "string" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) err(`${f.label} must be a date.`);
  if (f.type === "repeater" && Array.isArray(v) && f.min !== undefined && v.length < f.min) err(`Add at least ${f.min} ${f.label.toLowerCase()}.`);
  if (f.type === "select" && f.options && typeof v === "string" && !f.options.some((o) => o.value === v)) err(`${f.label} has an invalid choice.`);
  return out;
}

export function hasBlockingErrors(issues: Issue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
