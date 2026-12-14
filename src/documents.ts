import type { FormData, Issue, Schema } from "./schema";
import { evaluate, hasBlockingErrors, validate } from "./logic";
import { applicableNotes, findRegion, type JurisdictionNote } from "./jurisdictions";
import { blanks, buildContext, render, type RenderContext } from "./render";
import { PARTIALS } from "./partials";
import schemaJson from "../templates/form-schema.json";

export const SCHEMA = schemaJson as unknown as Schema;

const TEMPLATES = import.meta.glob("../templates/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export function template(path: string): string {
  const t = TEMPLATES[`../templates/${path}`];
  if (t === undefined) throw new Error(`Template not found: ${path}`);
  return t;
}

/** Shared clause files (templates/clauses/*.md) are included with {{> clauses/name}}. */
const resolveFile = (name: string) => template(`${name}.md`);

const FR_TITLES: Record<string, string> = {
  brand_deal_agreement: "Entente de partenariat avec une marque",
  ambassador_agreement: "Entente d'ambassadeur",
  collab_agreement: "Entente de collaboration entre créateurs",
  gifting_release: "Entente relative aux produits offerts et au contenu",
  nda: "Entente de confidentialité",
  campaign_brief: "Annexe 1 : Brief de campagne",
  whitelisting_addendum: "Addenda : Utilisation payante et publicité par le compte du créateur",
  exclusivity_addendum: "Addenda : Exclusivité",
  minor_guardian: "Addenda : Consentement du parent ou du tuteur",
  loan_out: "Addenda : Lettre d'engagement du créateur (société de prêt de services)",
};

export interface RenderedDoc {
  id: string;
  title: string;
  lang: "en" | "fr";
  markdown: string;
  /** French text not yet supplied by counsel. */
  pendingTranslation: boolean;
}

export interface Assembly {
  docs: RenderedDoc[];
  issues: Issue[];
  blanks: string[];
  notes: JurisdictionNote[];
  /** Non-empty means the PDF is watermarked DRAFT. */
  draftReasons: string[];
}

function frenchTemplate(docId: string): { tpl: string; pending: boolean } {
  const specific = `fr/${docId}.fr.md`;
  try {
    return { tpl: template(specific), pending: false };
  } catch {
    return { tpl: template("fr/pending.fr.md"), pending: true };
  }
}

export function assemble(raw: FormData, schema: Schema = SCHEMA): Assembly {
  const issues = validate(schema, raw);
  const ctx = buildContext(schema, raw);
  const lang = String(ctx.data.language ?? "en");
  const selected = schema.documents.filter((d) => evaluate(d.show_if, ctx.data, schema));

  const english: RenderedDoc[] = selected.map((d) => ({
    id: d.id,
    title: d.title,
    lang: "en",
    markdown: render(ctx, template(d.template), PARTIALS, resolveFile),
    pendingTranslation: false,
  }));

  const french: RenderedDoc[] = selected.map((d) => {
    const { tpl, pending } = frenchTemplate(d.id);
    const frCtx = { ...ctx, data: { ...ctx.data, _doc_title_fr: FR_TITLES[d.id] ?? d.title } };
    return { id: d.id, title: FR_TITLES[d.id] ?? d.title, lang: "fr", markdown: render(frCtx, tpl, PARTIALS, resolveFile), pendingTranslation: pending };
  });

  // French first whenever French is requested (required for Quebec adhesion contracts).
  const docs = lang === "fr" ? french : lang === "fr_then_en" ? [...french, ...english] : english;

  const allBlanks = [...new Set(docs.flatMap((d) => blanks(d.markdown)))];
  const draftReasons: string[] = [];
  if (hasBlockingErrors(issues)) draftReasons.push("The form has errors.");
  if (allBlanks.length) draftReasons.push(`${allBlanks.length} field(s) are still blank.`);
  if (docs.some((d) => d.pendingTranslation)) draftReasons.push("French text is pending counsel.");

  const creatorRegion = findRegion(ctx.data.creator_country as string, ctx.data.creator_region as string);
  const brandRegion = findRegion(ctx.data.brand_country as string, ctx.data.brand_region as string);
  const govRegion = findRegion(ctx.data.governing_country as string, ctx.data.governing_region as string);
  const collaboratorRegion = findRegion(ctx.data.collaborator_country as string, ctx.data.collaborator_region as string);
  const notes = applicableNotes(
    [creatorRegion, brandRegion, govRegion, collaboratorRegion],
    ctx.data.creator_is_minor === true || ctx.data.collaborator_is_minor === true,
  );

  return { docs, issues, blanks: allBlanks, notes, draftReasons };
}

export interface InvoiceAssembly {
  docs: RenderedDoc[];
  issues: Issue[];
  blanks: string[];
  draftReasons: string[];
  /** False when the deal type has no invoice (gifting, NDA, collaboration). */
  available: boolean;
}

const AGREEMENT_TITLE: Record<string, string> = {
  brand_deal: "Brand Deal Agreement",
  ambassador: "Ambassador Agreement",
};

/** The bonus invoice: a separate PDF built from the same answers. */
export function assembleInvoice(raw: FormData, schema: Schema = SCHEMA): InvoiceAssembly {
  const base = buildContext(schema, raw);
  const available = evaluate({ ref: "is_paid_deal" }, base.data, schema);
  const ctx: RenderContext = { ...base, data: { ...base.data, _doc_title: AGREEMENT_TITLE[String(base.data.document_type)] ?? "Agreement" } };
  const issues = validate(schema, raw, "invoice");
  const markdown = render(ctx, template(schema.invoice.template), PARTIALS, resolveFile);
  const number = typeof ctx.data.invoice_number === "string" ? ` ${ctx.data.invoice_number}` : "";
  const docs: RenderedDoc[] = [{ id: "invoice", title: `${schema.invoice.title}${number}`, lang: "en", markdown, pendingTranslation: false }];
  const allBlanks = blanks(markdown);
  const draftReasons: string[] = [];
  if (hasBlockingErrors(issues)) draftReasons.push("The invoice section has errors.");
  if (allBlanks.length) draftReasons.push(`${allBlanks.length} field(s) used by the invoice are still blank.`);
  return { docs, issues, blanks: allBlanks, draftReasons, available };
}
