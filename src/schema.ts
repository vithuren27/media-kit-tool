export type Value = string | number | boolean | string[] | Record<string, unknown>[] | null | undefined;
export type FormData = Record<string, Value>;

export type Condition =
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  | { ref: string }
  | FieldCondition;

export interface FieldCondition {
  field: string;
  eq?: unknown;
  ne?: unknown;
  in?: unknown[];
  includes?: string;
  gt?: number;
  gte?: number;
  lt?: number;
  lte?: number;
  gt_field?: string;
  lt_field?: string;
  present?: boolean;
  empty?: boolean;
}

export interface Option {
  value: string;
  label: string;
}

export type FieldType =
  | "text" | "textarea" | "email" | "date" | "number" | "money"
  | "select" | "multiselect" | "boolean" | "repeater";

export interface Field {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  default?: unknown;
  help?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  options?: Option[];
  /** "countries" or "regions:<country field id>" */
  options_from?: string;
  show_if?: Condition;
  item_fields?: Field[];
}

export interface Section {
  id: string;
  title: string;
  /** Which output the section belongs to. Default "contract". */
  scope?: "contract" | "invoice";
  description?: string;
  show_if?: Condition;
  fields: Field[];
}

export type Severity = "error" | "warning" | "info";

export interface Rule {
  id: string;
  scope?: "contract" | "invoice";
  severity: Severity;
  fields: string[];
  when: Condition;
  message: string;
}

export interface Addon {
  id: string;
  label: string;
  pct_min: number;
  pct_max: number;
  pct_default: number;
  applies_if: Condition;
  note?: string;
}

export interface PricingRules {
  notice: string;
  source: string;
  addons: Addon[];
  duration_multipliers: Record<string, number | string>;
  rush_pct_default: number;
}

export interface DocumentDef {
  id: string;
  title: string;
  template: string;
  show_if: Condition;
}

export interface Schema {
  schema_version: string;
  notice: string;
  privacy: string;
  conditions: Record<string, Condition>;
  sections: Section[];
  rules: Rule[];
  pricing_rules: PricingRules;
  documents: DocumentDef[];
  /** The invoice is a separate output with its own template. */
  invoice: { title: string; template: string };
}

export interface Issue {
  ruleId: string;
  severity: Severity;
  message: string;
  fields: string[];
}
